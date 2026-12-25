import { http } from '@/services/http'
import type {
  AdminSession, AdminUser, AiUsage, Assessment, AuthResponse, AuthUser, BillingRecord, Category, CheckoutResponse,
  CreateSessionRequest, Dashboard, Goal, GoalStatus, InstitutionOverview, Meta, OnboardingRequest, Organization,
  OrganizationRole, Paged, PlatformUsage, Plan, Preferences, PracticeMode, Profile, Progress, Recommendation,
  RtcCredentials, ServiceHealth, Session, SessionJoin, SessionListItem, SessionStatus, Student, SubscriptionStatus,
  Transcript, TranscriptItemRequest, UserRole,
} from '@/types/api'

export const authApi = {
  register: (body: { fullName: string; email: string; password: string; acceptTerms: boolean }) =>
    http.post<AuthResponse>('/api/auth/register', body, { anonymous: true }),
  login: (body: { email: string; password: string }) => http.post<AuthResponse>('/api/auth/login', body, { anonymous: true }),
  forgotPassword: (email: string) => http.post<void>('/api/auth/forgot-password', { email }, { anonymous: true }),
  resetPassword: (body: { email: string; token: string; newPassword: string }) =>
    http.post<void>('/api/auth/reset-password', body, { anonymous: true }),
  verifyEmail: (body: { email: string; token: string }) => http.post<void>('/api/auth/verify-email', body, { anonymous: true }),
  resendVerification: () => http.post<void>('/api/auth/resend-verification'),
  changePassword: (body: { currentPassword: string; newPassword: string }) => http.post<void>('/api/auth/change-password', body),
  me: () => http.get<AuthUser>('/api/auth/me'),
}

export const profileApi = {
  get: () => http.get<Profile>('/api/profile'),
  update: (body: { fullName: string; country?: string | null; timeZone?: string | null; headline?: string | null }) =>
    http.put<Profile>('/api/profile', body),
  onboarding: (body: OnboardingRequest) => http.post<Profile>('/api/profile/onboarding', body),
  preferences: (body: Preferences) => http.put<Profile>('/api/profile/preferences', body),
  consent: (transcriptConsent: boolean) => http.put<Profile>('/api/profile/consent', { transcriptConsent }),
  deleteData: (body: { deleteAccount: boolean; password?: string }) => http.post<void>('/api/profile/delete-data', body),
}

export const metaApi = { get: () => http.get<Meta>('/api/meta') }

export const sessionsApi = {
  create: (body: CreateSessionRequest) => http.post<SessionJoin>('/api/sessions', body),
  list: (q: { page?: number; pageSize?: number; mode?: PracticeMode }) => http.get<Paged<SessionListItem>>('/api/sessions', q),
  get: (id: string) => http.get<Session>(`/api/sessions/${id}`),
  status: (id: string) => http.get<Session>(`/api/sessions/${id}/status`),
  activate: (id: string) => http.post<Session>(`/api/sessions/${id}/activate`),
  renewToken: (id: string) => http.post<RtcCredentials>(`/api/sessions/${id}/token`),
  interrupt: (id: string) => http.post<void>(`/api/sessions/${id}/interrupt`),
  end: (id: string, reason: string, keepalive = false) =>
    http.post<Session>(`/api/sessions/${id}/end`, { reason }, { keepalive }),
  postTranscripts: (id: string, items: TranscriptItemRequest[], keepalive = false) =>
    http.post<Transcript[]>(`/api/sessions/${id}/transcripts`, { items }, { keepalive }),
  transcripts: (id: string) => http.get<Transcript[]>(`/api/sessions/${id}/transcripts`),
  assessment: (id: string) => http.get<Assessment>(`/api/sessions/${id}/assessment`),
  retryAssessment: (id: string) => http.post<Assessment>(`/api/sessions/${id}/assessment/retry`),
  remove: (id: string) => http.del<void>(`/api/sessions/${id}`),
}

export const analyticsApi = {
  dashboard: () => http.get<Dashboard>('/api/dashboard'),
  progress: (weeks?: number) => http.get<Progress>('/api/progress', { weeks }),
}

export const learningApi = {
  recommendations: () => http.get<Recommendation[]>('/api/learning/recommendations'),
  dismiss: (id: string) => http.post<void>(`/api/learning/recommendations/${id}/dismiss`),
  goals: () => http.get<Goal[]>('/api/learning/goals'),
  createGoal: (body: { title: string; description?: string | null; skill?: string | null; targetScore?: number | null; targetDate?: string | null }) =>
    http.post<Goal>('/api/learning/goals', body),
  updateGoal: (id: string, body: { title: string; description?: string | null; skill?: string | null; targetScore?: number | null; targetDate?: string | null; status: GoalStatus }) =>
    http.put<Goal>(`/api/learning/goals/${id}`, body),
  deleteGoal: (id: string) => http.del<void>(`/api/learning/goals/${id}`),
}

export const billingApi = {
  plans: () => http.get<Plan[]>('/api/plans'),
  status: () => http.get<SubscriptionStatus>('/api/subscription'),
  startTrial: (planCode = 'premium') => http.post<SubscriptionStatus>('/api/subscription/trial', { planCode }),
  checkout: (planCode: string) => http.post<CheckoutResponse>('/api/subscription/checkout', { planCode }),
  confirm: (reference: string) => http.post<SubscriptionStatus>(`/api/subscription/checkout/${encodeURIComponent(reference)}/confirm`),
  cancel: () => http.post<SubscriptionStatus>('/api/subscription/cancel'),
  history: () => http.get<BillingRecord[]>('/api/subscription/billing'),
}

export const adminApi = {
  users: (q: { search?: string; role?: UserRole; page?: number; pageSize?: number }) => http.get<Paged<AdminUser>>('/api/admin/users', q),
  setRole: (id: string, role: UserRole) => http.put<void>(`/api/admin/users/${id}/role`, { role }),
  unlock: (id: string) => http.post<void>(`/api/admin/users/${id}/unlock`),
  assignPlan: (id: string, planCode: string, months: number) => http.post<void>(`/api/admin/users/${id}/plan`, { planCode, months }),
  usage: () => http.get<PlatformUsage>('/api/admin/usage'),
  sessions: (q: { status?: SessionStatus; page?: number; pageSize?: number }) => http.get<Paged<AdminSession>>('/api/admin/sessions', q),
  aiUsage: (days = 14) => http.get<AiUsage>('/api/admin/ai-usage', { days }),
  health: () => http.get<ServiceHealth>('/api/admin/health'),
  categories: () => http.get<Category[]>('/api/admin/categories'),
  updateCategory: (id: string, body: { name: string; description: string | null; isEnabled: boolean; premiumOnly: boolean; sortOrder: number }) =>
    http.put<Category>(`/api/admin/categories/${id}`, body),
  settings: () => http.get<{ key: string; value: string; description: string | null }[]>('/api/admin/settings'),
  updateSetting: (key: string, value: string) => http.put<void>(`/api/admin/settings/${encodeURIComponent(key)}`, { value }),
  organizations: () => http.get<Organization[]>('/api/admin/organizations'),
  createOrganization: (body: { name: string; adminEmail: string; seatLimit: number }) => http.post<Organization>('/api/admin/organizations', body),
}

export const institutionApi = {
  overview: () => http.get<InstitutionOverview>('/api/institution/overview'),
  students: () => http.get<Student[]>('/api/institution/students'),
  addStudent: (body: { email: string; fullName?: string | null; role: OrganizationRole }) => http.post<Student>('/api/institution/students', body),
  removeStudent: (userId: string) => http.del<void>(`/api/institution/students/${userId}`),
}
