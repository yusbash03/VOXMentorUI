import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider, useRouteError } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { PageLoader } from '@/components/ui/feedback'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { GuestOnly, RequireAuth, RequireRole } from '@/layouts/guards'
import { PublicLayout } from '@/layouts/PublicLayout'

const page = (load: () => Promise<Record<string, unknown>>, name: string) =>
  lazy(async () => ({ default: (await load())[name] as ComponentType }))

const LandingPage = page(() => import('@/features/landing/LandingPage'), 'LandingPage')
const PrivacyPage = page(() => import('@/features/landing/PrivacyPage'), 'PrivacyPage')
const LoginPage = page(() => import('@/features/authentication/LoginPage'), 'LoginPage')
const RegisterPage = page(() => import('@/features/authentication/RegisterPage'), 'RegisterPage')
const ForgotPasswordPage = page(() => import('@/features/authentication/PasswordPages'), 'ForgotPasswordPage')
const ResetPasswordPage = page(() => import('@/features/authentication/PasswordPages'), 'ResetPasswordPage')
const VerifyEmailPage = page(() => import('@/features/authentication/PasswordPages'), 'VerifyEmailPage')
const OnboardingPage = page(() => import('@/features/onboarding/OnboardingPage'), 'OnboardingPage')
const DashboardPage = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage')
const ModeSelectionPage = page(() => import('@/features/practice/ModeSelectionPage'), 'ModeSelectionPage')
const PracticeConfigPage = page(() => import('@/features/practice/PracticeConfigPage'), 'PracticeConfigPage')
const LiveSessionPage = page(() => import('@/features/session/LiveSessionPage'), 'LiveSessionPage')
const SessionCompletePage = page(() => import('@/features/assessments/SessionCompletePage'), 'SessionCompletePage')
const AssessmentReportPage = page(() => import('@/features/assessments/AssessmentReportPage'), 'AssessmentReportPage')
const SessionHistoryPage = page(() => import('@/features/analytics/SessionHistoryPage'), 'SessionHistoryPage')
const ProgressPage = page(() => import('@/features/analytics/ProgressPage'), 'ProgressPage')
const SubscriptionPage = page(() => import('@/features/subscriptions/SubscriptionPage'), 'SubscriptionPage')
const SettingsPage = page(() => import('@/features/settings/SettingsPage'), 'SettingsPage')
const InstitutionPage = page(() => import('@/features/institutions/InstitutionPage'), 'InstitutionPage')
const AdminPage = page(() => import('@/features/administration/AdminPage'), 'AdminPage')

const S = ({ children }: { children: ReactNode }) => <Suspense fallback={<PageLoader />}>{children}</Suspense>

function RouteError() {
  const error = useRouteError() as Error | undefined
  const chunkFailed = error?.message?.includes('dynamically imported module')
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">{chunkFailed ? 'A new version is available' : 'Something went wrong'}</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        {chunkFailed ? 'Reload the page to get the latest version of VoxMentor.' : 'An unexpected error occurred. Your data is safe — try reloading the page.'}
      </p>
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </div>
  )
}

function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <p className="font-display text-6xl font-extrabold text-gradient">404</p>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <a href="/" className="text-sm font-semibold text-primary hover:underline">Back to home</a>
    </div>
  )
}

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <S><LandingPage /></S> },
          { path: 'privacy', element: <S><PrivacyPage /></S> },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <GuestOnly><S><LoginPage /></S></GuestOnly> },
          { path: 'register', element: <GuestOnly><S><RegisterPage /></S></GuestOnly> },
          { path: 'forgot-password', element: <S><ForgotPasswordPage /></S> },
          { path: 'reset-password', element: <S><ResetPasswordPage /></S> },
          { path: 'verify-email', element: <S><VerifyEmailPage /></S> },
        ],
      },
      { path: 'onboarding', element: <RequireAuth allowIncompleteOnboarding><S><OnboardingPage /></S></RequireAuth> },
      { path: 'session/:id', element: <RequireAuth><S><LiveSessionPage /></S></RequireAuth> },
      {
        element: <RequireAuth><AppLayout /></RequireAuth>,
        children: [
          { path: 'dashboard', element: <S><DashboardPage /></S> },
          { path: 'practice', element: <S><ModeSelectionPage /></S> },
          { path: 'practice/:mode', element: <S><PracticeConfigPage /></S> },
          { path: 'sessions/:id/complete', element: <S><SessionCompletePage /></S> },
          { path: 'sessions/:id', element: <S><AssessmentReportPage /></S> },
          { path: 'history', element: <S><SessionHistoryPage /></S> },
          { path: 'progress', element: <S><ProgressPage /></S> },
          { path: 'subscription', element: <S><SubscriptionPage /></S> },
          { path: 'settings', element: <S><SettingsPage /></S> },
          { path: 'institution', element: <RequireRole roles={['InstitutionAdmin', 'PlatformAdmin']}><S><InstitutionPage /></S></RequireRole> },
          { path: 'admin', element: <RequireRole roles={['PlatformAdmin']}><S><AdminPage /></S></RequireRole> },
          { path: 'app', element: <Navigate to="/dashboard" replace /> },
        ],
      },
      { element: <PublicLayout />, children: [{ path: '*', element: <NotFound /> }] },
    ],
  },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
