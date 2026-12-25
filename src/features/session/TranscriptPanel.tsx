import { MessageSquareText } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/utils/cn'

export interface TranscriptLineView {
  key: string
  speaker: 'User' | 'Agent'
  text: string
  final: boolean
  interrupted: boolean
}

/**
 * Conversation transcript. Auto-scrolls while the user is at the bottom; stops when they scroll up to read.
 * In-progress turns are visually marked so learners know the text may still change.
 */
export function TranscriptPanel({ lines, agentName, emptyHint, dark = false, className }: {
  lines: TranscriptLineView[]; agentName: string; emptyHint?: string; dark?: boolean; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [pinned, setPinned] = useState(true)
  useEffect(() => {
    if (pinned && ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [lines, pinned])

  return (
    <div ref={ref} onScroll={(e) => {
      const el = e.currentTarget
      setPinned(el.scrollHeight - el.scrollTop - el.clientHeight < 40)
    }}
      className={cn('flex flex-col gap-3 overflow-y-auto scrollbar-thin', className)} role="log" aria-live="polite" aria-label="Conversation transcript">
      {lines.length === 0 ? (
        <div className={cn('m-auto flex max-w-xs flex-col items-center gap-2 py-10 text-center text-sm', dark ? 'text-white/50' : 'text-muted-foreground')}>
          <MessageSquareText className="size-6" />
          {emptyHint ?? 'The transcript will appear here as you talk.'}
        </div>
      ) : lines.map((l) => (
        <div key={l.key} className={cn('flex flex-col gap-1', l.speaker === 'User' ? 'items-end' : 'items-start')}>
          <span className={cn('px-1 text-[11px] font-semibold uppercase tracking-wide', dark ? 'text-white/40' : 'text-muted-foreground')}>
            {l.speaker === 'User' ? 'You' : agentName}
          </span>
          <p className={cn('max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
            l.speaker === 'User'
              ? 'rounded-br-md bg-primary text-primary-foreground'
              : dark ? 'rounded-bl-md bg-white/10 text-white' : 'rounded-bl-md bg-muted text-foreground',
            !l.final && 'opacity-75')}>
            {l.text}
            {!l.final && <span className="ml-1 inline-block animate-pulse" aria-label="still speaking">…</span>}
            {l.interrupted && <span className={cn('ml-1.5 text-[11px] italic', dark ? 'text-white/50' : 'text-muted-foreground')}>(interrupted)</span>}
          </p>
        </div>
      ))}
    </div>
  )
}
