import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useLiveSessionStore } from '@/stores/live-session-store'
import { VoiceSessionController } from './voice-session'

/**
 * One controller per session id. Disposal is deferred briefly so React StrictMode's mount → unmount → mount
 * in development reuses the same connection instead of joining the channel twice.
 */
const controllers = new Map<string, { controller: VoiceSessionController; disposeTimer: ReturnType<typeof setTimeout> | null }>()

function acquire(id: string): VoiceSessionController {
  const existing = controllers.get(id)
  if (existing) {
    if (existing.disposeTimer) { clearTimeout(existing.disposeTimer); existing.disposeTimer = null }
    return existing.controller
  }
  const join = useLiveSessionStore.getState().take(id)
  const controller = new VoiceSessionController(id, join ? { creds: join.rtc, agentUid: join.agentUid, session: join.session } : undefined)
  controllers.set(id, { controller, disposeTimer: null })
  void controller.start()
  return controller
}

function release(id: string) {
  const entry = controllers.get(id)
  if (!entry) return
  entry.disposeTimer = setTimeout(() => {
    controllers.delete(id)
    void entry.controller.dispose()
  }, 250)
}

export function useVoiceSession(id: string) {
  const controller = useMemo(() => acquire(id), [id])
  useEffect(() => {
    acquire(id)
    return () => release(id)
  }, [id])
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  return { controller, snapshot }
}
