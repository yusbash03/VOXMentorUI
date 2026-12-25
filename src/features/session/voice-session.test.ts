import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('agora-rtc-sdk-ng', () => ({ default: {} }))
vi.mock('agora-rtm', () => ({ default: {} }))
vi.mock('agora-agent-client-toolkit', () => ({
  AgoraVoiceAI: {}, AgoraVoiceAIEvents: {}, TranscriptHelperMode: { TEXT: 'text' },
  AgentState: { IDLE: 'idle', LISTENING: 'listening', THINKING: 'thinking', SPEAKING: 'speaking', SILENT: 'silent' },
  TurnStatus: { IN_PROGRESS: 0, END: 1, INTERRUPTED: 2 },
}))
const postTranscripts = vi.fn()
vi.mock('@/services/api', () => ({ sessionsApi: { postTranscripts: (...a: unknown[]) => postTranscripts(...a) } }))

import { VoiceSessionController, type Snapshot } from './voice-session'

type Item = { uid: string; turn_id: number; text: string; status: number; metadata: { object: string; final?: boolean } | null; stream_id: number; _time: number }
const user = (turn: number, text: string, final: boolean): Item => ({ uid: '123', turn_id: turn, text, status: final ? 1 : 0, metadata: { object: 'user.transcription', final }, stream_id: 0, _time: 0 })
const agent = (turn: number, text: string, status: number): Item => ({ uid: '900001', turn_id: turn, text, status, metadata: { object: 'assistant.transcription' }, stream_id: 0, _time: 0 })

function controller() {
  const c = new VoiceSessionController('s1', {
    creds: { appId: 'app', channel: 'vm_s1', uid: 123, token: 't', expiresAtUtc: '' }, agentUid: 900001,
    session: { id: 's1', plannedDurationMinutes: 10, videoEnabled: false } as never,
  })
  // Load credentials synchronously for the test (start() would also open devices and connect).
  ;(c as unknown as { creds: unknown }).creds = { appId: 'app', channel: 'vm_s1', uid: 123, token: 't', expiresAtUtc: '' }
  return c as unknown as { onTranscript: (items: Item[]) => void; flush: () => Promise<void>; getSnapshot: () => Snapshot }
}

describe('VoiceSessionController transcripts', () => {
  beforeEach(() => { postTranscripts.mockReset(); postTranscripts.mockResolvedValue([]) })

  it('shows partial turns live but only persists finalised turns', async () => {
    const c = controller()
    c.onTranscript([agent(1, 'Hello! How was your weekend?', 1), user(1, 'It was', false)])
    expect(c.getSnapshot().lines.map((l) => [l.speaker, l.text, l.final])).toEqual([
      ['Agent', 'Hello! How was your weekend?', true],
      ['User', 'It was', false],
    ])
    await c.flush()
    expect(postTranscripts).toHaveBeenCalledTimes(1)
    expect(postTranscripts.mock.calls[0]![1]).toEqual([
      expect.objectContaining({ speaker: 'Agent', text: 'Hello! How was your weekend?', turnId: 1, interrupted: false }),
    ])
  })

  it('does not resend unchanged turns, but sends an updated final text', async () => {
    const c = controller()
    c.onTranscript([user(2, 'I went to the market', true)])
    await c.flush()
    c.onTranscript([user(2, 'I went to the market', true)])
    await c.flush()
    expect(postTranscripts).toHaveBeenCalledTimes(1)
    c.onTranscript([user(2, 'I went to the market with my sister', true)])
    await c.flush()
    expect(postTranscripts).toHaveBeenCalledTimes(2)
    expect(postTranscripts.mock.calls[1]![1][0].text).toBe('I went to the market with my sister')
  })

  it('marks agent turns cut off by the learner as interrupted', async () => {
    const c = controller()
    c.onTranscript([agent(3, 'Let me explain the past simple tense in', 2)])
    expect(c.getSnapshot().lines[0]!.interrupted).toBe(true)
    await c.flush()
    expect(postTranscripts.mock.calls[0]![1][0]).toMatchObject({ speaker: 'Agent', interrupted: true })
  })

  it('keeps unsent turns after a failed sync and retries them', async () => {
    const c = controller()
    postTranscripts.mockRejectedValueOnce(new Error('offline'))
    c.onTranscript([user(4, 'Retry me please', true)])
    await c.flush()
    expect(c.getSnapshot().transcriptSyncError).toBe(true)
    await c.flush()
    expect(postTranscripts).toHaveBeenCalledTimes(2)
    expect(c.getSnapshot().transcriptSyncError).toBe(false)
  })

  it('batches at most 50 items per request', async () => {
    const c = controller()
    c.onTranscript(Array.from({ length: 60 }, (_, i) => user(i + 10, `line ${i}`, true)))
    await c.flush()
    expect(postTranscripts.mock.calls.map((call) => call[1].length)).toEqual([50, 10])
  })
})
