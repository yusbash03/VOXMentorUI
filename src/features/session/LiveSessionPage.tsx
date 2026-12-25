import { useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle, Captions, CaptionsOff, Check, Hand, Loader2, Mic, MicOff, PhoneOff, RefreshCw, ShieldCheck, Video, VideoOff, Wifi, WifiOff,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { LogoMark } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/feedback'
import { cn } from '@/utils/cn'
import { formatClock } from '@/utils/format'
import { modeLabels } from '@/utils/labels'
import { AgentOrb, MicMeter } from './AgentOrb'
import { LiveTips } from './LiveTips'
import { TranscriptPanel } from './TranscriptPanel'
import { useVoiceSession } from './useVoiceSession'
import type { Phase, Snapshot } from './voice-session'

function agentName(s: Snapshot) {
  const mode = s.session?.mode
  return mode === 'Ielts' ? 'IELTS examiner' : mode === 'Interview' ? 'Interviewer' : 'Language tutor'
}

const steps: { phase: Phase[]; label: string }[] = [
  { phase: ['loading'], label: 'Preparing your session' },
  { phase: ['permission'], label: 'Microphone access' },
  { phase: ['connecting'], label: 'Joining the voice room' },
  { phase: ['waiting-agent'], label: 'Waiting for your AI partner' },
]
const order: Phase[] = ['loading', 'permission', 'connecting', 'waiting-agent', 'live']

function ConnectingSteps({ phase }: { phase: Phase }) {
  const current = order.indexOf(phase)
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const done = current > i
        const active = current === i
        return (
          <li key={s.label} className={cn('flex items-center gap-3 text-sm', done ? 'text-white' : active ? 'text-white' : 'text-white/40')}>
            <span className={cn('flex size-6 items-center justify-center rounded-full border', done ? 'border-emerald-400 bg-emerald-400/20' : active ? 'border-violet-300' : 'border-white/20')}>
              {done ? <Check className="size-3.5 text-emerald-300" /> : active ? <Loader2 className="size-3.5 animate-spin text-violet-200" /> : null}
            </span>
            {s.label}
          </li>
        )
      })}
    </ol>
  )
}

function LocalVideo({ track }: { track: { play: (el: HTMLElement) => void; stop: () => void } | null }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!track || !ref.current) return
    track.play(ref.current)
    return () => track.stop()
  }, [track])
  if (!track) return null
  return <div ref={ref} className="aspect-video w-40 overflow-hidden rounded-xl border border-white/10 bg-black shadow-lg sm:w-52 [&_video]:!object-cover" aria-label="Your camera preview" />
}

export function LiveSessionPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { controller, snapshot: s } = useVoiceSession(id)
  const [now, setNow] = useState(Date.now())
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [showTranscript, setShowTranscript] = useState(true)
  const [busy, setBusy] = useState<'end' | 'interrupt' | 'reconnect' | null>(null)
  const warned = useRef(false)
  const autoEnded = useRef(false)

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])

  const elapsed = s.startedAt ? Math.max(0, (now - s.startedAt) / 1000) : 0
  const remaining = Math.max(0, s.plannedSeconds - elapsed)
  const live = s.phase === 'live'

  const finish = async (reason: string) => {
    setBusy('end')
    await controller.end(reason)
    void queryClient.invalidateQueries()
    navigate(`/sessions/${id}/complete`, { replace: true })
  }

  // Time limit: warn at one minute, end automatically at zero (the server also enforces it).
  useEffect(() => {
    if (!live || !s.startedAt) return
    if (remaining <= 60 && !warned.current) warned.current = true
    if (remaining <= 0 && !autoEnded.current) { autoEnded.current = true; void finish('time_limit') }
  }) // eslint-disable-line react-hooks/exhaustive-deps

  // Save transcript if the tab closes; ask the browser to confirm leaving mid-session.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      controller.flushOnUnload()
      if (s.phase === 'live' || s.phase === 'waiting-agent') { e.preventDefault(); e.returnValue = '' }
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [controller, s.phase])

  useEffect(() => {
    if (s.phase === 'ended' && busy !== 'end') navigate(`/sessions/${id}/complete`, { replace: true })
  }, [s.phase, busy, id, navigate])

  const name = agentName(s)
  const connecting = order.indexOf(s.phase) >= 0 && s.phase !== 'live'

  return (
    <div className="bg-navy-gradient flex h-dvh flex-col text-white">
      {/* Top bar */}
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <LogoMark className="size-7" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{s.session?.title ?? 'Practice session'}</p>
          <p className="text-xs text-white/50">{s.session ? modeLabels[s.session.mode] : 'Connecting…'}</p>
        </div>
        <div className={cn('hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:flex',
          s.connection === 'good' ? 'bg-emerald-400/10 text-emerald-300' : s.connection === 'reconnecting' ? 'bg-amber-400/10 text-amber-300' : 'bg-red-400/10 text-red-300')}>
          {s.connection === 'disconnected' ? <WifiOff className="size-3.5" /> : <Wifi className="size-3.5" />}
          {s.connection === 'good' ? 'Connected' : s.connection === 'reconnecting' ? 'Reconnecting…' : 'Offline'}
        </div>
        {s.startedAt && (
          <div className={cn('rounded-full px-3 py-1 font-mono text-sm tabular-nums', remaining <= 60 ? 'bg-amber-400/15 text-amber-200' : 'bg-white/10')}
            aria-label={`Time remaining ${formatClock(remaining)}`}>
            {formatClock(remaining)}
          </div>
        )}
        <Button variant="danger" size="sm" onClick={() => setConfirmEnd(true)} disabled={s.phase === 'ending' || s.phase === 'loading'}>
          <PhoneOff />End
        </Button>
      </header>

      {/* Banners */}
      <div className="space-y-2 px-4 pt-3 sm:px-6 empty:hidden">
        {s.connection === 'reconnecting' && (
          <div role="status" className="flex items-center gap-2 rounded-lg bg-amber-400/10 px-3 py-2 text-sm text-amber-100"><Loader2 className="size-4 animate-spin" />Connection unstable — reconnecting. Keep talking once it recovers.</div>
        )}
        {live && remaining <= 60 && remaining > 0 && (
          <div role="status" className="rounded-lg bg-white/10 px-3 py-2 text-sm">Less than a minute left. The session will end automatically.</div>
        )}
        {s.agentWarning && (
          <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-400/10 px-3 py-2 text-sm text-red-100"><AlertTriangle className="size-4 shrink-0" />{s.agentWarning}</div>
        )}
        {s.transcriptSyncError && (
          <div role="status" className="rounded-lg bg-amber-400/10 px-3 py-2 text-sm text-amber-100">Transcript sync is retrying — nothing is lost yet.</div>
        )}
      </div>

      {/* Main stage */}
      <main className={cn('grid min-h-0 flex-1 gap-4 p-4 sm:p-6', showTranscript && 'lg:grid-cols-[1fr_26rem]')}>
        <section className="relative flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
          {s.phase === 'error' && s.error ? (
            <div className="max-w-md space-y-5 p-6 text-center" role="alert">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-400/15"><AlertTriangle className="size-6 text-red-300" /></div>
              <div className="space-y-2">
                <h1 className="text-xl font-semibold">{s.error.title}</h1>
                <p className="text-sm text-white/70">{s.error.message}</p>
              </div>
              <div className="flex flex-col justify-center gap-2 sm:flex-row">
                {s.error.recoverable && (
                  <Button variant="white" loading={busy === 'reconnect'} onClick={async () => { setBusy('reconnect'); await controller.reconnect(); setBusy(null) }}>
                    <RefreshCw />Try again
                  </Button>
                )}
                {s.error.kind !== 'session' || s.session?.status === 'Active' || s.session?.status === 'Starting' ? (
                  <Button variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10" loading={busy === 'end'} onClick={() => finish(`client_error:${s.error!.kind}`)}>
                    End session safely
                  </Button>
                ) : (
                  <Button variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10" onClick={() => navigate(`/sessions/${id}`)}>View session</Button>
                )}
              </div>
            </div>
          ) : connecting ? (
            <div className="w-full max-w-sm space-y-6 p-6">
              <div className="space-y-1 text-center">
                <h1 className="text-xl font-semibold">Getting your room ready</h1>
                <p className="text-sm text-white/60">This usually takes a few seconds.</p>
              </div>
              <ConnectingSteps phase={s.phase} />
              {s.phase === 'permission' && <p className="rounded-lg bg-white/5 p-3 text-xs text-white/60">Your browser will ask to use the microphone. Choose <strong>Allow</strong>.</p>}
              <p className="flex items-center justify-center gap-1.5 text-xs text-white/40"><ShieldCheck className="size-3.5" />Audio is not recorded. Only transcripts are saved.</p>
            </div>
          ) : s.phase === 'ending' || s.phase === 'ended' ? (
            <div className="space-y-3 text-center"><Loader2 className="mx-auto size-8 animate-spin text-violet-200" /><p className="text-sm text-white/70">Saving your conversation and preparing feedback…</p></div>
          ) : (
            <AgentOrb level={s.agentLevel} activity={s.agentActivity} connected={s.agentJoined} name={name} />
          )}

          {live && (
            <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 text-xs backdrop-blur">
              {s.muted ? <MicOff className="size-3.5 text-red-300" /> : <Mic className="size-3.5" />}
              <MicMeter level={s.micLevel} muted={s.muted} />
              <span className="text-white/70">{s.muted ? 'Muted' : 'You'}</span>
            </div>
          )}
          {s.cameraOn && <div className="absolute right-4 top-4"><LocalVideo track={controller.localVideoTrack} /></div>}
        </section>

        {showTranscript && (
          <aside className="flex min-h-0 flex-col rounded-2xl border border-white/10 bg-white/[0.03]" aria-label="Live transcript">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <h2 className="text-sm font-semibold">Live transcript</h2>
              <span className="text-xs text-white/40">Saved automatically</span>
            </div>
            <TranscriptPanel dark lines={s.lines} agentName={name} className="min-h-40 flex-1 p-4"
              emptyHint={live ? `${name} will greet you. Speak naturally — you can interrupt at any time.` : 'The transcript will appear once the conversation starts.'} />
            <LiveTips sessionId={id} live={live} />
          </aside>
        )}
      </main>

      {/* Controls */}
      <footer className="flex items-center justify-center gap-3 border-t border-white/10 px-4 py-4">
        <Button size="icon-lg" variant="ghost" onClick={() => controller.toggleMute()} disabled={!live}
          className={cn('text-white hover:bg-white/15', s.muted ? 'bg-red-500/80 hover:bg-red-500' : 'bg-white/10')}
          aria-label={s.muted ? 'Unmute microphone' : 'Mute microphone'} aria-pressed={s.muted} title={s.muted ? 'Unmute' : 'Mute'}>
          {s.muted ? <MicOff /> : <Mic />}
        </Button>
        <Button size="icon-lg" variant="ghost" onClick={() => controller.toggleCamera()} disabled={!live}
          className="bg-white/10 text-white hover:bg-white/15" aria-label={s.cameraOn ? 'Turn camera off' : 'Turn camera on'} aria-pressed={s.cameraOn}>
          {s.cameraOn ? <Video /> : <VideoOff />}
        </Button>
        <Button size="lg" variant="ghost" disabled={!live || s.agentActivity !== 'speaking' || busy === 'interrupt'}
          onClick={async () => { setBusy('interrupt'); try { await controller.interrupt() } finally { setBusy(null) } }}
          className="h-14 rounded-full bg-white/10 px-5 text-white hover:bg-white/15" title="Stop the AI from speaking so you can talk">
          <Hand />Interrupt
        </Button>
        <Button size="icon-lg" variant="ghost" onClick={() => setShowTranscript(!showTranscript)}
          className="bg-white/10 text-white hover:bg-white/15" aria-label={showTranscript ? 'Hide transcript' : 'Show transcript'} aria-pressed={showTranscript}>
          {showTranscript ? <Captions /> : <CaptionsOff />}
        </Button>
        <Button size="icon-lg" variant="danger" onClick={() => setConfirmEnd(true)} disabled={s.phase === 'ending'} aria-label="End session"><PhoneOff /></Button>
      </footer>

      <Dialog open={confirmEnd} onClose={() => setConfirmEnd(false)} title="End this session?" size="sm"
        description={elapsed < 60 ? 'Very short sessions may be too brief to score, but your transcript is still saved.' : 'We will save your conversation and generate your feedback report.'}
        footer={<>
          <Button variant="outline" onClick={() => setConfirmEnd(false)}>Keep talking</Button>
          <Button variant="danger" loading={busy === 'end'} onClick={() => { setConfirmEnd(false); void finish('user_ended') }}>End session</Button>
        </>} />
    </div>
  )
}
