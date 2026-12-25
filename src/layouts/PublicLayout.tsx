import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/utils/cn'

const links = [
  { href: '/#modes', label: 'Practice modes' },
  { href: '/#how', label: 'How it works' },
  { href: '/#pricing', label: 'Pricing' },
  { href: '/#faq', label: 'FAQ' },
]

export function PublicLayout() {
  const user = useAuthStore((s) => s.user)
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label="VoxMentor AI home"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex" aria-label="Primary">
            {links.map((l) => <a key={l.href} href={l.href} className="transition-colors hover:text-foreground">{l.label}</a>)}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to="/dashboard" className={buttonVariants()}>Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className={buttonVariants({ variant: 'ghost' })}>Sign in</Link>
                <Link to="/register" className={buttonVariants()}>Start free</Link>
              </>
            )}
          </div>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        {open && (
          <div className="border-t bg-background px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium">
              {links.map((l) => <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>)}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className={buttonVariants({ variant: 'outline' })}>Sign in</Link>
                <Link to="/register" className={buttonVariants()}>Start free</Link>
              </div>
            </nav>
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-2">
            <Logo />
            <p className="max-w-sm text-sm text-muted-foreground">Real-time AI conversation practice for languages, IELTS speaking and job interviews.</p>
          </div>
          <div className={cn('flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground')}>
            <a href="/#modes" className="hover:text-foreground">Modes</a>
            <a href="/#pricing" className="hover:text-foreground">Pricing</a>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <span>© {new Date().getFullYear()} VoxMentor AI</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
