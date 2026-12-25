import { create } from 'zustand'
import { configureHttp, request } from '@/services/http'
import type { AuthResponse, AuthUser } from '@/types/api'

const REFRESH_KEY = 'vm.refresh'

/**
 * Access token lives only in memory; the rotating refresh token is kept in localStorage so a reload can
 * restore the session. Every refresh rotates it server-side, and reuse of an old token revokes the family.
 */
interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  status: 'idle' | 'restoring' | 'authenticated' | 'anonymous'
  setSession: (res: AuthResponse) => void
  setUser: (user: AuthUser) => void
  restore: () => Promise<void>
  refresh: () => Promise<string | null>
  logout: () => Promise<void>
  clear: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  status: 'idle',

  setSession: (res) => {
    localStorage.setItem(REFRESH_KEY, res.refreshToken)
    set({ user: res.user, accessToken: res.accessToken, status: 'authenticated' })
  },

  setUser: (user) => set({ user }),

  restore: async () => {
    if (get().status !== 'idle') return
    if (!localStorage.getItem(REFRESH_KEY)) { set({ status: 'anonymous' }); return }
    set({ status: 'restoring' })
    const token = await get().refresh()
    if (!token) set({ status: 'anonymous' })
  },

  refresh: async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY)
    if (!refreshToken) return null
    try {
      const res = await request<AuthResponse>('/api/auth/refresh', { method: 'POST', body: { refreshToken }, anonymous: true })
      get().setSession(res)
      return res.accessToken
    } catch {
      get().clear()
      return null
    }
  },

  logout: async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY)
    get().clear()
    if (refreshToken) {
      try { await request('/api/auth/logout', { method: 'POST', body: { refreshToken }, anonymous: true }) } catch { /* best effort */ }
    }
  },

  clear: () => {
    localStorage.removeItem(REFRESH_KEY)
    set({ user: null, accessToken: null, status: 'anonymous' })
  },
}))

configureHttp({
  getAccessToken: () => useAuthStore.getState().accessToken,
  refresh: () => useAuthStore.getState().refresh(),
  onAuthFailure: () => useAuthStore.getState().clear(),
})

export const isAdmin = (u: AuthUser | null) => u?.role === 'PlatformAdmin'
export const isInstitutionAdmin = (u: AuthUser | null) => u?.role === 'InstitutionAdmin' || u?.role === 'PlatformAdmin'
