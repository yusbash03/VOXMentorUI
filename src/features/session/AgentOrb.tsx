import { cn } from '@/utils/cn'
import type { AgentActivity } from './voice-session'

const labels: Record<AgentActivity, string> = {
  idle: 'Ready',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  silent: 'Waiting for you',
}

/** Audio-reactive agent visual. Scale follows the agent's real output level; state comes from the agent over RTM. */
export function AgentOrb({ level, activity, connected, name }: { level: number; activity: AgentActivity; connected: boolean; name: string }) {
  const scale = 1 + Math.min(level, 1) * 0.35
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex size-56 items-center justify-center sm:size-64">
        {connected && activity === 'speaking' && (
          <>
            <span className="absolute inset-6 rounded-full bg-violet-500/30 animate-pulse-ring" />
            <span className="absolute inset-6 rounded-full bg-indigo-500/20 animate-pulse-ring [animation-delay:0.6s]" />
          </>
        )}
        {connected && activity === 'listening' && <span className="absolute inset-10 rounded-full border-2 border-white/20 animate-pulse" />}
        <div
          className={cn('relative size-36 rounded-full transition-transform duration-100 ease-out sm:size-40',
            connected ? 'bg-[radial-gradient(circle_at_30%_25%,#c4b5fd,#6366f1_45%,#312e81_100%)] shadow-[0_0_80px_-10px_rgba(139,92,246,0.8)]' : 'bg-white/10')}
          style={{ transform: `scale(${connected ? scale : 1})` }}
        >
          {connected && activity === 'thinking' && (
            <div className="absolute inset-0 flex items-center justify-center gap-1.5">
              {[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-white/90 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
            </div>
          )}
        </div>
      </div>
      <div className="text-center" aria-live="polite">
        <p className="font-display text-lg font-semibold text-white">{name}</p>
        <p className="text-sm text-white/60">{connected ? labels[activity] : 'Not connected'}</p>
      </div>
    </div>
  )
}

/** Small live meter for the learner's microphone. */
export function MicMeter({ level, muted }: { level: number; muted: boolean }) {
  const bars = 5
  return (
    <div className="flex h-5 items-end gap-0.5" aria-hidden>
      {Array.from({ length: bars }).map((_, i) => {
        const active = !muted && level * bars * 1.6 > i
        return <span key={i} className={cn('w-1 rounded-full transition-all duration-100', active ? 'bg-emerald-400' : 'bg-white/20')} style={{ height: `${30 + i * 15}%` }} />
      })}
    </div>
  )
}
