import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Alert, Progress } from '@/components/ui/feedback'
import { Checkbox, Field, Input } from '@/components/ui/input'
import { applyServerErrors } from '@/hooks/useServerErrors'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/utils/cn'
import { passwordStrength, registerSchema, type RegisterValues } from './schemas'

export function RegisterPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', acceptTerms: false },
  })
  const password = form.watch('password')
  const strength = passwordStrength(password)

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null)
    try {
      const res = await authApi.register(values)
      setSession(res)
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setError(applyServerErrors(err, form.setError, ['fullName', 'email', 'password', 'acceptTerms']))
    }
  })

  const { errors, isSubmitting } = form.formState
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-sm text-muted-foreground">Free plan includes 3 voice sessions every week. No card required.</p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.fullName?.message}>
          {(p) => <Input {...p} autoComplete="name" placeholder="Ada Okafor" {...form.register('fullName')} />}
        </Field>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input {...p} type="email" autoComplete="email" placeholder="you@example.com" {...form.register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message} hint="At least 10 characters with upper and lower case letters and a number.">
          {(p) => <Input {...p} type="password" autoComplete="new-password" {...form.register('password')} />}
        </Field>
        {password && (
          <div className="flex items-center gap-3" aria-live="polite">
            <Progress value={strength.score} max={5} label="Password strength"
              indicatorClassName={cn(strength.score <= 2 ? 'bg-danger' : strength.score === 3 ? 'bg-warning' : 'bg-success')} />
            <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">{strength.label}</span>
          </div>
        )}
        <div>
          <Checkbox {...form.register('acceptTerms')} label={<>I agree to the terms and the <Link to="/privacy" target="_blank" className="font-medium text-primary hover:underline">privacy policy</Link>.</>} />
          {errors.acceptTerms && <p className="mt-1 text-xs font-medium text-danger" role="alert">{errors.acceptTerms.message}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>Create account</Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account? <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
