import AgoraRTC, {
  type ConnectionDisconnectedReason, type ConnectionState, type IAgoraRTCClient, type IAgoraRTCRemoteUser,
  type ICameraVideoTrack, type IMicrophoneAudioTrack, type IRemoteAudioTrack,
} from 'agora-rtc-sdk-ng'
import AgoraRTM from 'agora-rtm'
import {
  AgoraVoiceAI, AgoraVoiceAIEvents, AgentState, TranscriptHelperMode, TurnStatus,
  type TranscriptHelperItem,
} from 'agora-agent-client-toolkit'
import { sessionsApi } from '@/services/api'
import { ApiError, errorMessage } from '@/services/http'
import type { RtcCredentials, Session, TranscriptItemRequest } from '@/types/api'

/**
 * Owns one live practice session: microphone, Agora RTC (audio), Agora RTM (agent state + transcripts via the
 * Conversational AI toolkit), transcript persistence and token renewal. React subscribes to its snapshot.
 *
 * Honesty rules: the UI only shows the agent as live when its audio track is actually published in the channel,
 * and transcript lines come exclusively from the agent's own transcription stream — nothing is simulated.
 */

export type Phase =
  | 'loading' // fetching session + credentials
  | 'permission' // asking for the microphone
  | 'connecting' // joining RTM + RTC
  | 'waiting-agent' // joined; waiting for the AI partner's audio
  | 'live'
  | 'ending'
  | 'ended'
  | 'error'

export type AgentActivity = 'idle' | 'listening' | 'thinking' | 'speaking' | 'silent'
export type ConnectionQuality = 'good' | 'reconnecting' | 'disconnected'

export interface LiveLine {
  key: string
  speaker: 'User' | 'Agent'
  text: string
  turnId: number
  final: boolean
  interrupted: boolean
  at: number
}

export interface SessionError {
  kind: 'permission' | 'device' | 'session' | 'agent' | 'network' | 'token' | 'unknown'
  title: string
  message: string
  recoverable: boolean
}

export interface Snapshot {
  phase: Phase
  session: Session | null
  error: SessionError | null
  connection: ConnectionQuality
  agentJoined: boolean
  agentActivity: AgentActivity
  muted: boolean
  cameraOn: boolean
  lines: LiveLine[]
  startedAt: number | null
  plannedSeconds: number
  micLevel: number
  agentLevel: number
  transcriptSyncError: boolean
  /** Agent-side module errors (ASR/LLM/TTS) reported over RTM. Surfaced, never hidden. */
  agentWarning: string | null
}

const AGENT_JOIN_TIMEOUT_MS = 30_000
const FLUSH_INTERVAL_MS = 4_000

const initial: Snapshot = {
  phase: 'loading', session: null, error: null, connection: 'good', agentJoined: false, agentActivity: 'idle',
  muted: false, cameraOn: false, lines: [], startedAt: null, plannedSeconds: 600, micLevel: 0, agentLevel: 0,
  transcriptSyncError: false, agentWarning: null,
}

export class VoiceSessionController {
  private snapshot: Snapshot = initial
  private listeners = new Set<() => void>()
  private disposed = false

  private client: IAgoraRTCClient | null = null
  private rtm: InstanceType<typeof AgoraRTM.RTM> | null = null
  private ai: AgoraVoiceAI | null = null
  private mic: IMicrophoneAudioTrack | null = null
  private camera: ICameraVideoTrack | null = null
  private agentAudio: IRemoteAudioTrack | null = null

  private creds: RtcCredentials | null = null
  private agentUid: number | null = null
  private sent = new Map<string, string>()
  private pending = new Map<string, TranscriptItemRequest>()
  private firstSeen = new Map<string, number>()
  private flushTimer: ReturnType<typeof setInterval> | null = null
  private levelTimer: ReturnType<typeof setInterval> | null = null
  private agentTimer: ReturnType<typeof setTimeout> | null = null
  private flushing: Promise<void> | null = null

  /** Created once per mounted live room. `initialJoin` comes from the configuration page when available. */
  readonly sessionId: string
  private readonly initialJoin?: { creds: RtcCredentials; agentUid: number; session: Session }

  constructor(sessionId: string, initialJoin?: { creds: RtcCredentials; agentUid: number; session: Session }) {
    this.sessionId = sessionId
    this.initialJoin = initialJoin
  }

  // ---------- store plumbing (useSyncExternalStore)
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn) } }
  getSnapshot = () => this.snapshot
  private set(patch: Partial<Snapshot>) {
    if (this.disposed) return
    this.snapshot = { ...this.snapshot, ...patch }
    this.listeners.forEach((l) => l())
  }

  get localVideoTrack() { return this.camera }

  // ---------- lifecycle
  async start() {
    try {
      await this.loadCredentials()
      if (this.disposed) return
      await this.acquireDevices()
      if (this.disposed) return
      await this.connect()
    } catch (err) {
      if (!this.disposed) this.fail(this.toError(err))
    }
  }

  private async loadCredentials() {
    if (this.initialJoin) {
      this.creds = this.initialJoin.creds
      this.agentUid = this.initialJoin.agentUid
      this.set({ session: this.initialJoin.session, plannedSeconds: this.initialJoin.session.plannedDurationMinutes * 60, cameraOn: this.initialJoin.session.videoEnabled })
      return
    }
    // Page reload / direct navigation: the session must still be live to rejoin.
    const session = await sessionsApi.get(this.sessionId)
    this.set({ session, plannedSeconds: session.plannedDurationMinutes * 60, cameraOn: session.videoEnabled })
    if (session.status !== 'Starting' && session.status !== 'Active') {
      this.set({ phase: 'ended' })
      throw Object.assign(new Error('This session has already finished.'), { ended: true })
    }
    this.creds = await sessionsApi.renewToken(this.sessionId)
    if (session.startedAtUtc) this.set({ startedAt: new Date(session.startedAtUtc).getTime() })
  }

  private async acquireDevices() {
    this.set({ phase: 'permission' })
    // Echo cancellation and noise suppression matter a lot for barge-in: without AEC the agent hears itself.
    this.mic = await AgoraRTC.createMicrophoneAudioTrack({ AEC: true, ANS: true, AGC: true, encoderConfig: 'speech_standard' })
    if (this.snapshot.cameraOn) {
      try {
        this.camera = await AgoraRTC.createCameraVideoTrack({ encoderConfig: '480p_1' })
      } catch {
        // Camera is optional and only shown locally; continue with voice.
        this.set({ cameraOn: false })
      }
    }
  }

  private async connect() {
    const creds = this.creds!
    this.set({ phase: 'connecting' })

    // 1) RTM first: the toolkit must be listening before the agent's greeting turn arrives.
    const rtm = new AgoraRTM.RTM(creds.appId, String(creds.uid))
    this.rtm = rtm
    rtm.addEventListener('linkState', (e: { currentState: string; reasonCode?: string }) => {
      if (e.currentState === 'FAILED' && e.reasonCode === 'SAME_UID_LOGIN') {
        this.fail({ kind: 'session', title: 'Opened in another tab', message: 'This session was opened somewhere else. Close the other tab to continue here.', recoverable: false })
      }
    })
    rtm.addEventListener('tokenPrivilegeWillExpire', () => { void this.renewTokens() })
    await rtm.login({ token: creds.token })
    await rtm.subscribe(creds.channel, { withMessage: true, withPresence: true })
    if (this.disposed) return

    // 2) RTC client and the toolkit bound to both engines.
    const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' })
    this.client = client
    this.bindRtcEvents(client)

    const ai = await AgoraVoiceAI.init({ rtcEngine: client, rtmEngine: rtm, renderMode: TranscriptHelperMode.TEXT })
    this.ai = ai
    ai.on(AgoraVoiceAIEvents.TRANSCRIPT_UPDATED, (items) => this.onTranscript(items))
    ai.on(AgoraVoiceAIEvents.AGENT_STATE_CHANGED, (_uid, e) => this.set({ agentActivity: mapState(e.state) }))
    ai.on(AgoraVoiceAIEvents.AGENT_ERROR, (_uid, err) => {
      this.set({ agentWarning: `The AI partner reported a ${String(err.type ?? 'service').toUpperCase()} problem${err.message ? `: ${err.message}` : ''}.` })
    })
    ai.subscribeMessage(creds.channel)
    if (this.disposed) return

    // 3) Join and publish the microphone. Video stays local (preview only).
    await client.join(creds.appId, creds.channel, creds.token, creds.uid)
    if (this.disposed) return
    await client.publish([this.mic!])
    this.set({ phase: this.snapshot.agentJoined ? 'live' : 'waiting-agent' })

    this.flushTimer = setInterval(() => { void this.flush() }, FLUSH_INTERVAL_MS)
    this.levelTimer = setInterval(() => this.set({
      micLevel: this.snapshot.muted ? 0 : this.mic?.getVolumeLevel() ?? 0,
      agentLevel: this.agentAudio?.getVolumeLevel() ?? 0,
    }), 120)
    this.agentTimer = setTimeout(() => { void this.checkAgentArrival() }, AGENT_JOIN_TIMEOUT_MS)

    // Starts the billable clock server-side (idempotent).
    try {
      const s = await sessionsApi.activate(this.sessionId)
      this.set({ session: s, startedAt: this.snapshot.startedAt ?? (s.startedAtUtc ? new Date(s.startedAtUtc).getTime() : Date.now()) })
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) throw err
    }
  }

  private bindRtcEvents(client: IAgoraRTCClient) {
    client.on('user-published', async (user: IAgoraRTCRemoteUser, mediaType: 'audio' | 'video' | 'datachannel') => {
      if (mediaType !== 'audio') return
      if (this.agentUid !== null && user.uid !== this.agentUid) return
      await client.subscribe(user, 'audio')
      this.agentUid = Number(user.uid)
      this.agentAudio = user.audioTrack ?? null
      this.agentAudio?.play()
      if (this.agentTimer) { clearTimeout(this.agentTimer); this.agentTimer = null }
      this.set({ agentJoined: true, phase: this.snapshot.phase === 'waiting-agent' || this.snapshot.phase === 'connecting' ? 'live' : this.snapshot.phase, error: null })
    })
    client.on('user-left', (user: IAgoraRTCRemoteUser) => {
      if (this.agentUid === null || user.uid !== this.agentUid) return
      this.agentAudio = null
      if (this.snapshot.phase === 'live' || this.snapshot.phase === 'waiting-agent') {
        this.set({ agentJoined: false, agentActivity: 'idle' })
        void this.diagnoseAgentLoss()
      }
    })
    client.on('connection-state-change', (cur: ConnectionState, _prev: ConnectionState, reason?: ConnectionDisconnectedReason) => {
      if (cur === 'RECONNECTING') this.set({ connection: 'reconnecting' })
      else if (cur === 'CONNECTED') this.set({ connection: 'good' })
      else if (cur === 'DISCONNECTED' && reason !== 'LEAVE' && !this.disposed && this.snapshot.phase !== 'ending' && this.snapshot.phase !== 'ended') {
        this.set({ connection: 'disconnected' })
        this.fail({
          kind: reason === 'UID_BANNED' || reason === 'CHANNEL_BANNED' ? 'session' : 'network',
          title: 'Connection lost',
          message: 'We lost the connection to the voice room. Check your network and reconnect — your transcript so far is saved.',
          recoverable: true,
        })
      }
    })
    client.on('token-privilege-will-expire', () => { void this.renewTokens() })
    client.on('token-privilege-did-expire', () => { void this.renewTokens() })
  }

  // ---------- agent health
  private async checkAgentArrival() {
    if (this.snapshot.agentJoined || this.disposed) return
    const status = await sessionsApi.status(this.sessionId).catch(() => null)
    this.fail({
      kind: 'agent',
      title: 'Your AI partner did not join',
      message: status?.agentStatus === 'Failed'
        ? 'The AI conversation service reported a failure while starting. You can end this session (it will not count as a full session) and try again.'
        : 'The AI partner has not joined the room yet. This usually means the voice service is busy or misconfigured. End the session and try again in a moment.',
      recoverable: false,
    })
  }

  private async diagnoseAgentLoss() {
    // Ask the server what Agora reports rather than guessing.
    const status = await sessionsApi.status(this.sessionId).catch(() => null)
    if (this.disposed || this.snapshot.phase === 'ending' || this.snapshot.phase === 'ended') return
    this.fail({
      kind: 'agent',
      title: 'Your AI partner disconnected',
      message: status?.agentStatus === 'Stopped'
        ? 'The AI partner left the conversation (it stops after a period of silence). End the session to get your feedback on what you said so far.'
        : 'The AI partner left unexpectedly. End the session to save your progress and get feedback on what you said so far.',
      recoverable: false,
    })
  }

  private async renewTokens() {
    try {
      const fresh = await sessionsApi.renewToken(this.sessionId)
      this.creds = fresh
      await Promise.all([this.client?.renewToken(fresh.token), this.rtm?.renewToken(fresh.token)])
    } catch (err) {
      if (err instanceof ApiError && err.code === 'session_not_live') return
      this.set({ agentWarning: `Could not renew the connection token: ${errorMessage(err)}` })
    }
  }

  // ---------- transcripts
  private onTranscript(items: TranscriptHelperItem<Partial<{ object: string; final: boolean; turn_status: number }>>[]) {
    const now = Date.now()
    const lines: LiveLine[] = []
    for (const item of items) {
      const text = (item.text ?? '').trim()
      if (!text) continue
      const speaker = this.speakerOf(item)
      const key = `${speaker}:${item.turn_id}`
      if (!this.firstSeen.has(key)) this.firstSeen.set(key, now)
      const final = item.status === TurnStatus.END || item.status === TurnStatus.INTERRUPTED || item.metadata?.final === true
      const interrupted = item.status === TurnStatus.INTERRUPTED
      lines.push({ key, speaker, text, turnId: item.turn_id, final, interrupted, at: this.firstSeen.get(key)! })

      // Only finalised turns are persisted; partial transcripts are never sent to the server or the LLM.
      if (final && this.sent.get(key) !== text) {
        const startedAt = this.snapshot.startedAt
        this.pending.set(key, {
          speaker, text: text.slice(0, 4000), turnId: Math.max(0, item.turn_id),
          offsetMs: startedAt ? Math.max(0, this.firstSeen.get(key)! - startedAt) : null, interrupted,
        })
      }
    }
    this.set({ lines })
  }

  private speakerOf(item: TranscriptHelperItem<Partial<{ object: string }>>): 'User' | 'Agent' {
    if (item.metadata?.object === 'user.transcription') return 'User'
    if (item.metadata?.object === 'assistant.transcription') return 'Agent'
    if (this.creds && String(item.uid) === String(this.creds.uid)) return 'User'
    return 'Agent'
  }

  /** Sends finalised turns in batches of up to 50. Safe to call concurrently. */
  flush(keepalive = false): Promise<void> {
    if (this.flushing) return this.flushing
    if (this.pending.size === 0) return Promise.resolve()
    const batch = [...this.pending.entries()].slice(0, 50)
    this.flushing = (async () => {
      try {
        await sessionsApi.postTranscripts(this.sessionId, batch.map(([, v]) => v), keepalive)
        for (const [key, v] of batch) {
          this.sent.set(key, v.text)
          if (this.pending.get(key)?.text === v.text) this.pending.delete(key)
        }
        if (this.snapshot.transcriptSyncError) this.set({ transcriptSyncError: false })
      } catch {
        this.set({ transcriptSyncError: true })
      } finally {
        this.flushing = null
      }
      if (this.pending.size > 0 && batch.length === 50) await this.flush(keepalive)
    })()
    return this.flushing
  }

  // ---------- controls
  async toggleMute() {
    if (!this.mic) return
    const muted = !this.snapshot.muted
    await this.mic.setMuted(muted)
    this.set({ muted })
  }

  async toggleCamera() {
    if (this.camera) {
      this.camera.close()
      this.camera = null
      this.set({ cameraOn: false })
      return
    }
    try {
      this.camera = await AgoraRTC.createCameraVideoTrack({ encoderConfig: '480p_1' })
      this.set({ cameraOn: true })
    } catch (err) {
      this.set({ agentWarning: `Camera unavailable: ${describeDeviceError(err).message}` })
    }
  }

  /** Stops the agent mid-sentence. RTM signalling is instant; the REST endpoint is the fallback. */
  async interrupt() {
    if (this.agentUid !== null && this.ai) {
      try { await this.ai.interrupt(String(this.agentUid)); return } catch { /* fall back */ }
    }
    await sessionsApi.interrupt(this.sessionId)
  }

  /** Persists remaining transcript, ends the session server-side (stops the agent, queues the assessment). */
  async end(reason: string): Promise<Session | null> {
    if (this.snapshot.phase === 'ending') return null
    this.set({ phase: 'ending' })
    await this.flush().catch(() => {})
    if (this.pending.size > 0) await this.flush().catch(() => {})
    let session: Session | null = null
    try {
      session = await sessionsApi.end(this.sessionId, reason)
    } catch (err) {
      // Ending is idempotent; if it fails the server's timeout sweeper still finalises the session.
      this.set({ agentWarning: `We could not confirm the session ended: ${errorMessage(err)}` })
    }
    await this.teardown()
    this.set({ phase: 'ended', session: session ?? this.snapshot.session })
    return session
  }

  /** Leave/rejoin after a network drop, with a fresh token. */
  async reconnect() {
    await this.teardown()
    this.disposed = false
    this.set({ ...initial, session: this.snapshot.session, lines: this.snapshot.lines, startedAt: this.snapshot.startedAt, plannedSeconds: this.snapshot.plannedSeconds, cameraOn: this.snapshot.cameraOn })
    try {
      this.creds = await sessionsApi.renewToken(this.sessionId)
      await this.acquireDevices()
      await this.connect()
    } catch (err) {
      this.fail(this.toError(err))
    }
  }

  /** Best-effort transcript save when the tab closes. The session itself is ended by the server's timeout. */
  flushOnUnload() { void this.flush(true) }

  async dispose() {
    await this.flush().catch(() => {})
    await this.teardown()
    this.disposed = true
    this.listeners.clear()
  }

  private async teardown() {
    if (this.flushTimer) clearInterval(this.flushTimer)
    if (this.levelTimer) clearInterval(this.levelTimer)
    if (this.agentTimer) clearTimeout(this.agentTimer)
    this.flushTimer = this.levelTimer = null
    this.agentTimer = null
    try { this.ai?.unsubscribe(); this.ai?.destroy() } catch { /* ignore */ }
    this.ai = null
    this.mic?.close(); this.camera?.close()
    this.mic = null; this.camera = null; this.agentAudio = null
    const client = this.client, rtm = this.rtm, channel = this.creds?.channel
    this.client = null; this.rtm = null
    await Promise.allSettled([
      client?.leave(),
      (async () => { if (rtm) { if (channel) await rtm.unsubscribe(channel).catch(() => {}); await rtm.logout().catch(() => {}) } })(),
    ])
  }

  private fail(error: SessionError) {
    if (this.snapshot.phase === 'ended' && error.kind !== 'session') return
    this.set({ phase: 'error', error })
  }

  private toError(err: unknown): SessionError {
    if ((err as { ended?: boolean })?.ended) return { kind: 'session', title: 'Session finished', message: 'This session has already ended.', recoverable: false }
    const name = (err as { name?: string; code?: string })?.name ?? ''
    const code = (err as { code?: string })?.code ?? ''
    if (name === 'NotAllowedError' || code === 'PERMISSION_DENIED' || name === 'NotFoundError' || code === 'DEVICE_NOT_FOUND' || code === 'NOT_READABLE' || name === 'NotReadableError') {
      return describeDeviceError(err)
    }
    if (err instanceof ApiError) {
      if (err.isNetwork) return { kind: 'network', title: 'You appear to be offline', message: err.message, recoverable: true }
      if (err.status === 404) return { kind: 'session', title: 'Session not found', message: 'This session does not exist or belongs to another account.', recoverable: false }
      if (err.code === 'session_not_live') return { kind: 'session', title: 'Session finished', message: 'This session is no longer live.', recoverable: false }
      return { kind: 'session', title: 'Could not join the session', message: err.message, recoverable: true }
    }
    return { kind: 'unknown', title: 'Could not connect to the voice room', message: errorMessage(err, 'An unexpected error occurred while connecting.'), recoverable: true }
  }
}

export function describeDeviceError(err: unknown): SessionError {
  const name = (err as { name?: string })?.name ?? ''
  const code = (err as { code?: string })?.code ?? ''
  const msg = String((err as { message?: string })?.message ?? '')
  if (name === 'NotAllowedError' || code === 'PERMISSION_DENIED' || /permission/i.test(msg)) {
    return { kind: 'permission', title: 'Microphone access is blocked', message: 'Allow microphone access in your browser’s address bar (the camera/lock icon), then try again.', recoverable: true }
  }
  if (name === 'NotFoundError' || code === 'DEVICE_NOT_FOUND') {
    return { kind: 'device', title: 'No microphone found', message: 'Connect a microphone or headset and try again.', recoverable: true }
  }
  if (name === 'NotReadableError' || code === 'NOT_READABLE') {
    return { kind: 'device', title: 'Microphone is busy', message: 'Another app may be using your microphone. Close it and try again.', recoverable: true }
  }
  return { kind: 'device', title: 'Could not access your microphone', message: msg || 'Check your audio device and browser permissions.', recoverable: true }
}

function mapState(state: AgentState | string): AgentActivity {
  switch (state) {
    case AgentState.LISTENING: return 'listening'
    case AgentState.THINKING: return 'thinking'
    case AgentState.SPEAKING: return 'speaking'
    case AgentState.SILENT: return 'silent'
    default: return 'idle'
  }
}
