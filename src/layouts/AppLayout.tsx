import {
  BarChart3, Building2, CreditCard, History, LayoutDashboard, LogOut, Menu, Mic, Moon, Settings, ShieldCheck, Sun, X, type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { isAdmin, isInstitutionAdmin, useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'
import { cn } from '@/utils/cn'
import { initials } from '@/utils/format'

interface NavItem { to: string; label: string; icon: LucideIcon }

const learnerNav: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/practice', label: 'Practice', icon: Mic },
  { to: '/history', label: 'Session history', icon: History },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/subscription', label: 'Plan & billing', icon: CreditCard },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <ul className="space-y-0.5">
      {items.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink to={to} onClick={onNavigate}
            className={({ isActive }) => cn('group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white')}>
            <Icon className="size-4.5 shrink-0" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  return (
    <div className="bg-navy-gradient flex h-full flex-col gap-6 p-4 text-white">
      <div className="px-2 pt-1"><Logo inverted /></div>
      <Button onClick={() => { onNavigate?.(); navigate('/practice') }} className="w-full" size="lg">
        <Mic /> Start practising
      </Button>
      <nav className="flex-1 space-y-6 overflow-y-auto" aria-label="Main">
        <NavList items={learnerNav} onNavigate={onNavigate} />
        {(isInstitutionAdmin(user) || isAdmin(user)) && (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">Manage</p>
            <NavList onNavigate={onNavigate} items={[
              ...(isInstitutionAdmin(user) ? [{ to: '/institution', label: 'Institution', icon: Building2 }] : []),
              ...(isAdmin(user) ? [{ to: '/admin', label: 'Administration', icon: ShieldCheck }] : []),
            ]} />
          </div>
        )}
      </nav>
      {user && (
        <div className="rounded-xl bg-white/5 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-white/60">Current plan</span>
            <Badge className="bg-white/15 text-white">{user.planTier}</Badge>
          </div>
          {user.planTier === 'Free' && (
            <NavLink to="/subscription" onClick={onNavigate} className="mt-2 block font-semibold text-violet-200 hover:text-white">Upgrade for IELTS & unlimited practice →</NavLink>
          )}
        </div>
      )}
    </div>
  )
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useUiStore()
  const navigate = useNavigate()
  const location = useLocation()
  useEffect(() => setMobileOpen(false), [location.pathname])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block"><Sidebar /></aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setMobileOpen(false)} aria-hidden />
          <div className="absolute inset-y-0 left-0 w-72 animate-in slide-in-from-left">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <Button variant="ghost" size="icon-sm" className="absolute right-3 top-4 text-white hover:bg-white/10" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X /></Button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></Button>
          <div className="flex-1" />
          <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}>
            {theme === 'light' ? <Moon /> : <Sun />}
          </Button>
          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold leading-tight">{user.fullName}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <div className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-chart-2 text-sm font-semibold text-white" aria-hidden>
                {initials(user.fullName)}
              </div>
              <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={async () => { await logout(); navigate('/login') }}><LogOut /></Button>
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
