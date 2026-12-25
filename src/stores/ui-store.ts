import { create } from 'zustand'

type Theme = 'light' | 'dark'
const KEY = 'vm.theme'

function apply(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const useUiStore = create<{ theme: Theme; toggleTheme: () => void; init: () => void }>((set, get) => ({
  theme: 'light',
  init: () => {
    const saved = (localStorage.getItem(KEY) as Theme | null) ?? 'light'
    apply(saved)
    set({ theme: saved })
  },
  toggleTheme: () => {
    const next: Theme = get().theme === 'light' ? 'dark' : 'light'
    localStorage.setItem(KEY, next)
    apply(next)
    set({ theme: next })
  },
}))
