import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '@/stores/auth-store'
import { jsonResponse, renderWithProviders } from '@/test/utils'
import { safeNext } from '@/utils/navigation'
import { LoginPage } from './LoginPage'
import { RegisterPage } from './RegisterPage'

const authResponse = (onboardingCompleted: boolean) => ({
  accessToken: 'access', accessTokenExpiresAtUtc: new Date().toISOString(),
  refreshToken: 'refresh', refreshTokenExpiresAtUtc: new Date().toISOString(),
  user: { id: 'u1', email: 'ada@example.com', fullName: 'Ada L', role: 'Learner', emailVerified: false, onboardingCompleted, transcriptConsent: false, planCode: 'free', planTier: 'Free', organizationId: null },
})

describe('authentication', () => {
  beforeEach(() => { localStorage.clear(); useAuthStore.getState().clear() })
  afterEach(() => vi.unstubAllGlobals())

  it('validates the login form before calling the API', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' })
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText(/valid email/i)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('signs in, stores the session and navigates', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(authResponse(true))))
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' })
    await userEvent.type(screen.getByLabelText(/email/i), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Str0ngPassword!')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(screen.getByTestId('navigated')).toBeInTheDocument())
    expect(useAuthStore.getState().user?.email).toBe('ada@example.com')
    expect(useAuthStore.getState().accessToken).toBe('access')
    expect(localStorage.getItem('vm.refresh')).toBe('refresh')
  })

  it('shows the server error for wrong credentials', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ title: 'Unauthorized', status: 401, detail: 'Invalid email or password.', code: 'unauthorized' }, 401)))
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' })
    await userEvent.type(screen.getByLabelText(/email/i), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument()
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('enforces the password policy and terms on registration', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    await userEvent.type(screen.getByLabelText(/full name/i), 'Ada Learner')
    await userEvent.type(screen.getByLabelText(/^email/i), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'short')
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/at least 10 characters/i)).toBeInTheDocument()
    expect(screen.getByText(/must accept the terms/i)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('maps server field errors onto the registration form', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ status: 409, title: 'Conflict', detail: 'An account with this email already exists.', code: 'email_taken' }, 409)))
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register' })
    await userEvent.type(screen.getByLabelText(/full name/i), 'Ada Learner')
    await userEvent.type(screen.getByLabelText(/^email/i), 'ada@example.com')
    await userEvent.type(screen.getByLabelText(/^password/i), 'Str0ngPassword!')
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: /create account/i }))
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument()
  })

  it('only allows same-origin redirect targets', () => {
    expect(safeNext('/practice', '/dashboard')).toBe('/practice')
    expect(safeNext('//evil.example', '/dashboard')).toBe('/dashboard')
    expect(safeNext('https://evil.example', '/dashboard')).toBe('/dashboard')
    expect(safeNext(null, '/dashboard')).toBe('/dashboard')
  })
})
