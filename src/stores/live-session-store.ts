import { create } from 'zustand'
import type { SessionJoin } from '@/types/api'

/** Hands the join payload from the configuration page to the live room without another round trip. */
export const useLiveSessionStore = create<{ joins: Record<string, SessionJoin>; put: (j: SessionJoin) => void; take: (id: string) => SessionJoin | undefined }>((set, get) => ({
  joins: {},
  put: (j) => set({ joins: { ...get().joins, [j.session.id]: j } }),
  take: (id) => {
    const j = get().joins[id]
    if (j) { const { [id]: _, ...rest } = get().joins; set({ joins: rest }) }
    return j
  },
}))
