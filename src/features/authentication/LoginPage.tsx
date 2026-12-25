import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/ui/feedback'
import { Field, Input } from '@/components/ui/input'
import { applyServerErrors } from '@/hooks/useServerErrors'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth-store'
import { safeNext } from '@/utils/navigation'
import { loginSchema, type LoginValues } from './schemas'

export function LoginPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const [error, setError] = useState<string | null>(null)
  const [show, setShow] = useState(false)
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null)
    try {
      const res = await authApi.login(values)
      setSession(res)
      const fallback = res.user.onboardingCompleted || res.user.role !== 'Learner' ? '/dashboard' : '/onboarding'
      navigate(safeNext(params.get('next'), fallback), { replace: true })
    } catch (err) {
      setError(applyServerErrors(err, form.setError, ['email', 'password']))
    }
  })

  const { errors, isSubmitting } = form.formState
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Sign in to continue your practice.</p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@example.com" {...form.register('email')} />}
        </Field>
        <Field label={<span className="flex w-full items-center justify-between">Password<Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">Forgot password?</Link></span>} error={errors.password?.message}>
          {(p) => (
            <div className="relative">
              <Input {...p} type={show ? 'text' : 'password'} autoComplete="current-password" className="pr-10" {...form.register('password')} />
              <button type="button" onClick={() => setShow(!show)} className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          )}
        </Field>
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Sign in</Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        New to VoxMentor? <Link to="/register" className="font-semibold text-primary hover:underline">Create a free account</Link>
      </p>
    </div>
  )
}
