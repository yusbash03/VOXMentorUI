import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { create } from 'zustand'
import { cn } from '@/utils/cn'

type ToastKind = 'success' | 'error' | 'info'
interface ToastItem { id: number; kind: ToastKind; title: string; description?: string }

const useToastStore = create<{ items: ToastItem[]; push: (t: Omit<ToastItem, 'id'>) => void; dismiss: (id: number) => void }>((set, get) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random()
    set({ items: [...get().items.slice(-3), { ...t, id }] })
    setTimeout(() => get().dismiss(id), t.kind === 'error' ? 7000 : 4500)
  },
  dismiss: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
}))

export const toast = {
  success: (title: string, description?: string) => useToastStore.getState().push({ kind: 'success', title, description }),
  error: (title: string, description?: string) => useToastStore.getState().push({ kind: 'error', title, description }),
  info: (title: string, description?: string) => useToastStore.getState().push({ kind: 'info', title, description }),
}

const icons = { success: CheckCircle2, error: AlertCircle, info: Info }
const tones = { success: 'text-success', error: 'text-danger', info: 'text-primary' }

export function Toaster() {
  const { items, dismiss } = useToastStore()
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {items.map((t) => {
        const Icon = icons[t.kind]
        return (
          <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className="pointer-events-auto flex gap-3 rounded-xl border bg-card p-3.5 shadow-[var(--shadow-lift)] animate-in slide-in-from-bottom-2 fade-in">
            <Icon className={cn('mt-0.5 size-4 shrink-0', tones[t.kind])} />
            <div className="flex-1 text-sm">
              <p className="font-semibold">{t.title}</p>
              {t.description && <p className="mt-0.5 text-muted-foreground">{t.description}</p>}
            </div>
            <button onClick={() => dismiss(t.id)} className="cursor-pointer text-muted-foreground hover:text-foreground" aria-label="Dismiss"><X className="size-4" /></button>
          </div>
        )
      })}
    </div>
  )
}
