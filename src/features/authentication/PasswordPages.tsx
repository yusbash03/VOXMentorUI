import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, MailCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { Button, buttonVariants } from '@/components/ui/button'
import { Alert, Spinner } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { applyServerErrors } from '@/hooks/useServerErrors'
import { authApi } from '@/services/api'
import { errorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth-store'
import { passwordSchema } from './schemas'

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<{ email: string }>({ resolver: zodResolver(z.object({ email: z.string().trim().email('Enter a valid email address.') })) })
  const onSubmit = form.handleSubmit(async ({ email }) => {
    setError(null)
    try { await authApi.forgotPassword(email); setSent(true) } catch (err) { setError(errorMessage(err)) }
  })
  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <MailCheck className="mx-auto size-10 text-primary" />
        <h1 className="text-2xl font-bold">Check your inbox</h1>
        <p className="text-sm text-muted-foreground">If an account exists for that email, we've sent a link to reset your password. The link expires in 1 hour.</p>
        <Link to="/login" className={buttonVariants({ variant: 'outline', className: 'w-full' })}>Back to sign in</Link>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold">Reset your password</h1>
        <p className="text-sm text-muted-foreground">Enter your email and we'll send you a reset link.</p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email" error={form.formState.errors.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="email" {...form.register('email')} />}
        </Field>
        <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting}>Send reset link</Button>
      </form>
      <p className="text-center text-sm"><Link to="/login" className="font-semibold text-primary hover:underline">Back to sign in</Link></p>
    </div>
  )
}

const resetSchema = z.object({ newPassword: passwordSchema, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match.' })

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const email = params.get('email') ?? ''
  const token = params.get('token') ?? ''
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) })
  const onSubmit = form.handleSubmit(async ({ newPassword }) => {
    setError(null)
    try { await authApi.resetPassword({ email, token, newPassword }); setDone(true) } catch (err) { setError(applyServerErrors(err, form.setError, ['newPassword'])) }
  })
  if (!email || !token) return <Alert variant="danger" title="Invalid link">This reset link is incomplete. Request a new one from the sign-in page.</Alert>
  if (done) {
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h1 className="text-2xl font-bold">Password updated</h1>
        <p className="text-sm text-muted-foreground">For your security, you've been signed out on all devices.</p>
        <Link to="/login" className={buttonVariants({ className: 'w-full' })}>Sign in</Link>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold">Choose a new password</h1>
        <p className="text-sm text-muted-foreground">For {email}</p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="New password" error={form.formState.errors.newPassword?.message}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...form.register('newPassword')} />}
        </Field>
        <Field label="Confirm password" error={form.formState.errors.confirm?.message}>
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...form.register('confirm')} />}
        </Field>
        <Button type="submit" className="w-full" size="lg" loading={form.formState.isSubmitting}>Update password</Button>
      </form>
    </div>
  )
}

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const [state, setState] = useState<'verifying' | 'done' | 'error'>('verifying')
  const [error, setError] = useState('')
  const { user, setUser } = useAuthStore()
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return
    ran.current = true
    const email = params.get('email'); const token = params.get('token')
    if (!email || !token) { setState('error'); setError('This verification link is incomplete.'); return }
    authApi.verifyEmail({ email, token })
      .then(() => { setState('done'); if (user) setUser({ ...user, emailVerified: true }) })
      .catch((err) => { setState('error'); setError(errorMessage(err)) })
  }, [params, user, setUser])

  return (
    <div className="space-y-4 text-center">
      {state === 'verifying' && (<><Spinner className="mx-auto size-8" /><p className="text-sm text-muted-foreground">Verifying your email…</p></>)}
      {state === 'done' && (
        <>
          <CheckCircle2 className="mx-auto size-10 text-success" />
          <h1 className="text-2xl font-bold">Email verified</h1>
          <Link to={user ? '/dashboard' : '/login'} className={buttonVariants({ className: 'w-full' })}>Continue</Link>
        </>
      )}
      {state === 'error' && (
        <>
          <Alert variant="danger" title="Verification failed">{error}</Alert>
          <Link to={user ? '/settings' : '/login'} className={buttonVariants({ variant: 'outline', className: 'w-full' })}>{user ? 'Resend from settings' : 'Sign in'}</Link>
        </>
      )}
    </div>
  )
}
