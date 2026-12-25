// Types mirror the ASP.NET Core DTOs (camelCase JSON, enums serialised as strings).

export type UserRole = 'Learner' | 'InstitutionAdmin' | 'PlatformAdmin'
export type OrganizationRole = 'Student' | 'Instructor' | 'Admin'
export type PracticeMode = 'Language' | 'Ielts' | 'Interview'
export type LanguageScenario =
  | 'Casual' | 'Business' | 'Travel' | 'Academic' | 'PublicSpeaking' | 'Vocabulary' | 'Grammar' | 'Pronunciation'
export type InterviewType = 'Hr' | 'Behavioral' | 'Technical' | 'Leadership' | 'Graduate' | 'Internship' | 'General'
export type ProficiencyLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export type CorrectionIntensity = 'Gentle' | 'Balanced' | 'Detailed'
export type InterviewDifficulty = 'Easy' | 'Medium' | 'Hard'
export type ExperienceLevel = 'Student' | 'Entry' | 'Mid' | 'Senior' | 'Lead'
export type AiPersonality = 'Friendly' | 'Professional' | 'Encouraging' | 'Challenging' | 'Humorous'
export type SessionStatus = 'Created' | 'Starting' | 'Active' | 'Ending' | 'Completed' | 'Failed' | 'Cancelled'
export type Speaker = 'User' | 'Agent'
export type AssessmentStatus = 'Pending' | 'Processing' | 'Completed' | 'Failed' | 'Skipped'
export type GoalStatus = 'Active' | 'Achieved' | 'Archived'

// ---------- Auth
export interface AuthUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  emailVerified: boolean
  onboardingCompleted: boolean
  transcriptConsent: boolean
  planCode: string
  planTier: string
  organizationId: string | null
}

export interface AuthResponse {
  accessToken: string
  accessTokenExpiresAtUtc: string
  refreshToken: string
  refreshTokenExpiresAtUtc: string
  user: AuthUser
}

// ---------- Profile
export interface Preferences {
  targetLanguage: string
  nativeLanguage: string | null
  proficiencyLevel: ProficiencyLevel
  objectives: string[]
  preferredSessionMinutes: number
  difficultyAreas: string[]
  correctionIntensity: CorrectionIntensity
}

export interface Profile {
  id: string
  email: string
  fullName: string
  emailVerified: boolean
  country: string | null
  timeZone: string | null
  headline: string | null
  preferences: Preferences
  onboardingCompleted: boolean
  transcriptConsentAtUtc: string | null
  createdAtUtc: string
}

export interface OnboardingRequest {
  targetLanguage?: string
  nativeLanguage?: string | null
  proficiencyLevel?: ProficiencyLevel
  objectives?: string[]
  preferredSessionMinutes?: number
  difficultyAreas?: string[]
  correctionIntensity?: CorrectionIntensity
  transcriptConsent: boolean
}

export interface Meta {
  languages: { code: string; name: string }[]
  levels: ProficiencyLevel[]
  scenarios: LanguageScenario[]
  interviewTypes: InterviewType[]
  personalities: AiPersonality[]
  realtimeAvailable: boolean
  aiAvailable: boolean
}

// ---------- Sessions
export interface InterviewSettings {
  type: InterviewType
  jobTitle: string
  industry?: string | null
  experienceLevel: ExperienceLevel
  difficulty: InterviewDifficulty
  skills?: string[] | null
  jobDescription?: string | null
}

export interface CreateSessionRequest {
  mode: PracticeMode
  scenario?: LanguageScenario | null
  interview?: InterviewSettings | null
  language: string
  level: ProficiencyLevel
  topic?: string | null
  personality: AiPersonality
  correctionIntensity: CorrectionIntensity
  durationMinutes: number
  videoEnabled: boolean
}

export interface RtcCredentials {
  appId: string
  channel: string
  uid: number
  token: string
  expiresAtUtc: string
}

export interface Session {
  id: string
  mode: PracticeMode
  scenario: LanguageScenario | null
  interview: InterviewSettings | null
  language: string
  level: ProficiencyLevel
  topic: string | null
  personality: AiPersonality
  correctionIntensity: CorrectionIntensity
  videoEnabled: boolean
  plannedDurationMinutes: number
  status: SessionStatus
  createdAtUtc: string
  startedAtUtc: string | null
  endedAtUtc: string | null
  durationSeconds: number
  endReason: string | null
  failureReason: string | null
  agentStatus: string | null
  assessmentStatus: AssessmentStatus | null
  overallScore: number | null
  bandScore: number | null
  title: string
}

export interface SessionJoin {
  session: Session
  rtc: RtcCredentials
  agentUid: number
  maxDurationMinutes: number
}

export interface SessionListItem {
  id: string
  mode: PracticeMode
  title: string
  status: SessionStatus
  createdAtUtc: string
  durationSeconds: number
  assessmentStatus: AssessmentStatus | null
  overallScore: number | null
  bandScore: number | null
}

export interface Paged<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface TranscriptItemRequest {
  speaker: Speaker
  text: string
  turnId: number
  offsetMs: number | null
  interrupted: boolean
}

export interface Correction {
  id: string
  original: string
  suggested: string
  explanation: string | null
  category: string
  origin: 'live' | 'assessment' | string
}

export interface Transcript {
  id: string
  speaker: Speaker
  text: string
  turnId: number
  offsetMs: number | null
  isFinal: boolean
  interrupted: boolean
  createdAtUtc: string
  corrections: Correction[]
}

// ---------- Assessment
export interface Metric {
  key: string
  label: string
  score: number
  maxScore: number
  normalised: number
  evidence: string[]
  comment: string | null
}

export interface SpeakingIndicators {
  userTurns: number
  userWords: number
  averageWordsPerTurn: number
  fillerWordCount: number
  fillerWordsPer100: number
  topFillers: Record<string, number>
  uniqueWordCount: number
  lexicalDiversity: number
  agentInterruptionsByUser: number
}

/** Mode-specific details written by the model (snake_case, validated server-side). */
export interface ModelDetails {
  estimated_cefr?: string
  vocabulary_alternatives?: { used: string; better: string; context?: string }[]
  part_feedback?: { part: number; comment: string }[]
  question_feedback?: {
    question: string
    answer_summary?: string
    score?: number
    star?: { situation: boolean; task: boolean; action: boolean; result: boolean }
    feedback?: string
    improved_answer?: string
  }[]
  confidence_indicators?: { indicator: string; observation: string; evidence?: string }[]
  next_interview_tips?: string[]
}

export interface AssessmentDetails {
  /** Measured from the transcript, not inferred. */
  indicators?: SpeakingIndicators
  model?: ModelDetails
}

export interface Assessment {
  sessionId: string
  status: AssessmentStatus
  rubric: string
  overallScore: number | null
  bandScore: number | null
  summary: string | null
  metrics: Metric[]
  strengths: string[]
  weaknesses: string[]
  recommendations: string[]
  nextObjectives: string[]
  suggestedExercises: string[]
  corrections: Correction[]
  details: AssessmentDetails | null
  pronunciationAssessed: boolean
  error: string | null
  completedAtUtc: string | null
  disclaimer: string
  advancedAvailable: boolean
}

// ---------- Analytics & learning
export interface DailyPoint { date: string; sessions: number; minutes: number }
export interface SkillScore { skill: string; score: number; change: number | null; samples: number }
export interface NextPractice { title: string; reason: string; mode: PracticeMode; scenario: LanguageScenario | null }

export interface Dashboard {
  firstName: string
  currentStreak: number
  longestStreak: number
  totalPracticeMinutes: number
  completedSessions: number
  averageScore: number | null
  thisWeek: DailyPoint[]
  recentSessions: SessionListItem[]
  nextPractice: NextPractice
  weakestAreas: SkillScore[]
  sessionsUsedThisWeek: number
  weeklySessionLimit: number | null
  hasActiveSession: boolean
  activeSessionId: string | null
}

export interface WeeklyPoint { weekStart: string; sessions: number; minutes: number; averageScore: number | null }
export interface ScorePoint { sessionId: string; dateUtc: string; mode: PracticeMode; score: number; band: number | null }
export interface SkillSeries { skill: string; points: { dateUtc: string; score: number }[] }

export interface Progress {
  weekly: WeeklyPoint[]
  scoreHistory: ScorePoint[]
  skills: SkillScore[]
  skillSeries: SkillSeries[]
  currentStreak: number
  longestStreak: number
  practiceDays: string[]
  sessionsByMode: Record<string, number>
  detailedAnalytics: boolean
}

export interface Recommendation {
  id: string
  title: string
  detail: string
  skill: string | null
  suggestedMode: PracticeMode | null
  suggestedScenario: LanguageScenario | null
  priority: number
  occurrences: number
  createdAtUtc: string
}

export interface Goal {
  id: string
  title: string
  description: string | null
  skill: string | null
  targetScore: number | null
  targetDate: string | null
  status: GoalStatus
  currentScore: number | null
  createdAtUtc: string
}

// ---------- Subscriptions
export interface Plan {
  code: string
  name: string
  tier: string
  priceMonthlyMinor: number
  currency: string
  weeklySessionLimit: number | null
  maxSessionMinutes: number
  allowedModes: PracticeMode[]
  allowTechnicalInterviews: boolean
  advancedAssessments: boolean
  detailedAnalytics: boolean
  liveFeedback: boolean
  trialDays: number
  features: string[]
}

export interface SubscriptionStatus {
  plan: Plan
  status: string
  currentPeriodEndUtc: string | null
  trialEndsAtUtc: string | null
  cancelAtPeriodEnd: boolean
  source: string
  sessionsUsedThisWeek: number
  weeklySessionLimit: number | null
  weekResetsAtUtc: string
  practiceSecondsThisWeek: number
}

export interface BillingRecord {
  id: string
  createdAtUtc: string
  amountMinor: number
  currency: string
  status: string
  provider: string
  description: string
}

export interface CheckoutResponse {
  provider: string
  redirectUrl: string | null
  reference: string
  requiresConfirmation: boolean
  message: string
}

// ---------- Admin
export interface AdminUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  emailVerified: boolean
  planCode: string
  sessions: number
  createdAtUtc: string
  lastLoginAtUtc: string | null
  isLockedOut: boolean
  organizationName: string | null
}

export interface PlatformUsage {
  totalUsers: number
  newUsersThisWeek: number
  activeUsersThisWeek: number
  sessionsToday: number
  sessionsThisWeek: number
  liveSessions: number
  practiceMinutesThisWeek: number
  completedAssessmentsThisWeek: number
  daily: { date: string; sessions: number; newUsers: number; minutes: number }[]
  sessionsByMode: Record<string, number>
  usersByPlan: Record<string, number>
}

export interface AdminSession {
  id: string
  userEmail: string
  mode: PracticeMode
  title: string
  status: SessionStatus
  agentStatus: string | null
  createdAtUtc: string
  durationSeconds: number
  assessmentStatus: string | null
  failureReason: string | null
  agentError: string | null
}

export interface AiUsage {
  requests: number
  failures: number
  successRate: number
  promptTokens: number
  completionTokens: number
  averageLatencyMs: number
  byPurpose: { purpose: string; requests: number; failures: number; tokens: number; averageLatencyMs: number }[]
  daily: { date: string; requests: number; tokens: number; failures: number }[]
}

export interface ServiceHealth {
  database: boolean
  agoraConfigured: boolean
  llmConfigured: boolean
  llmProvider: string
  failedSessions24h: number
  failedAiCalls24h: number
  failedAssessments24h: number
  recentErrors: { atUtc: string; source: string; message: string; sessionId: string | null }[]
}

export interface Category {
  id: string
  mode: PracticeMode
  key: string
  name: string
  description: string | null
  isEnabled: boolean
  premiumOnly: boolean
  sortOrder: number
}

export interface Organization {
  id: string
  name: string
  slug: string
  seatLimit: number
  members: number
  planCode: string | null
  createdAtUtc: string
}

// ---------- Institution
export interface InstitutionOverview {
  id: string
  name: string
  seatLimit: number
  seatsUsed: number
  planCode: string | null
  planRenewsAtUtc: string | null
  activeStudentsThisWeek: number
  sessionsThisWeek: number
  practiceMinutesThisWeek: number
  averageScore: number | null
  weekly: { weekStart: string; sessions: number; minutes: number; averageScore: number | null; activeStudents: number }[]
  sessionsByMode: Record<string, number>
  skillAverages: { skill: string; score: number }[]
}

export interface Student {
  userId: string
  fullName: string
  email: string
  role: OrganizationRole
  sessions: number
  practiceMinutes: number
  averageScore: number | null
  latestScore: number | null
  lastPracticeUtc: string | null
  joinedAtUtc: string
}

// ---------- Errors
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  code?: string
  errors?: Record<string, string[]>
  traceId?: string
}
