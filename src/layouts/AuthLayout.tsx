import { CheckCircle2 } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '@/components/brand/Logo'

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/" className="w-fit"><Logo /></Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm"><Outlet /></div>
        </div>
        <p className="text-center text-xs text-muted-foreground">Protected by encrypted connections. Your practice data stays private to you.</p>
      </div>
      <div className="bg-navy-gradient relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-center lg:px-14">
        <div className="max-w-md space-y-8 text-white">
          <h2 className="text-3xl font-bold leading-tight">Speak with a tutor who is always ready, patient and precise.</h2>
          <ul className="space-y-4 text-white/80">
            {[
              'Natural, interruptible voice conversations in real time',
              'IELTS speaking simulations with practice band estimates',
              'Mock interviews with STAR-structured feedback',
              'Evidence-based reports quoting what you actually said',
            ].map((t) => (
              <li key={t} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-violet-300" />{t}</li>
            ))}
          </ul>
          <figure className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
            <blockquote className="text-sm leading-relaxed text-white/85">
              “A more natural way to say that is: <span className="font-semibold text-white">I went to the market yesterday.</span> Now — what did you buy?”
            </blockquote>
            <figcaption className="mt-3 text-xs text-white/50">Example of a balanced, in-flow correction from the language tutor</figcaption>
          </figure>
        </div>
      </div>
    </div>
  )
}
