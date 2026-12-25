import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderWithProviders } from '@/test/utils'
import { toRequest, configSchema } from './config-schema'
import { PracticeConfigPage } from './PracticeConfigPage'

const meta = {
  languages: [{ code: 'en-US', name: 'English (US)' }, { code: 'en-GB', name: 'English (UK)' }, { code: 'fr-FR', name: 'French' }],
  levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], scenarios: [], interviewTypes: [], personalities: [],
  realtimeAvailable: true, aiAvailable: true,
}
const profile = {
  id: 'u1', email: 'a@b.c', fullName: 'Ada', emailVerified: true, country: null, timeZone: null, headline: null, onboardingCompleted: true,
  transcriptConsentAtUtc: new Date().toISOString(), createdAtUtc: new Date().toISOString(),
  preferences: { targetLanguage: 'en-US', nativeLanguage: null, proficiencyLevel: 'B1', objectives: [], preferredSessionMinutes: 10, difficultyAreas: [], correctionIntensity: 'Balanced' },
}
const plan = (modes: string[]) => ({
  plan: { code: 'free', name: 'Free', tier: 'Free', priceMonthlyMinor: 0, currency: 'USD', weeklySessionLimit: 3, maxSessionMinutes: 10, allowedModes: modes, allowTechnicalInterviews: false, advancedAssessments: false, detailedAnalytics: false, liveFeedback: false, trialDays: 0, features: [] },
  status: 'Active', currentPeriodEndUtc: null, trialEndsAtUtc: null, cancelAtPeriodEnd: false, source: 'personal', sessionsUsedThisWeek: 0, weeklySessionLimit: 3, weekResetsAtUtc: new Date().toISOString(), practiceSecondsThisWeek: 0,
})

function mockApi(onCreate: (body: unknown) => Response, modes = ['Language', 'Interview']) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/api/meta')) return jsonResponse(meta)
    if (url.endsWith('/api/profile')) return jsonResponse(profile)
    if (url.endsWith('/api/subscription')) return jsonResponse(plan(modes))
    if (url.endsWith('/api/sessions') && init?.method === 'POST') return onCreate(JSON.parse(String(init.body)))
    return jsonResponse({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('practice configuration', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('maps form values to the API contract per mode', () => {
    const v = configSchema.parse({
      scenario: 'Travel', language: 'en-US', level: 'B2', topic: ' airport ', personality: 'Friendly', correctionIntensity: 'Gentle',
      durationMinutes: 10, videoEnabled: false, interviewType: 'Technical', jobTitle: ' Data Analyst ', industry: '', experienceLevel: 'Mid',
      difficulty: 'Hard', skills: 'SQL, Python , ', jobDescription: '',
    })
    expect(toRequest('Language', v)).toMatchObject({ mode: 'Language', scenario: 'Travel', interview: null, topic: 'airport' })
    expect(toRequest('Interview', v)).toMatchObject({ mode: 'Interview', scenario: null, interview: { type: 'Technical', jobTitle: 'Data Analyst', skills: ['SQL', 'Python'], industry: null } })
    expect(toRequest('Ielts', v)).toMatchObject({ mode: 'Ielts', scenario: null, interview: null })
  })

  it('requires a job title for interviews', async () => {
    const fetchMock = mockApi(() => jsonResponse({}))
    renderWithProviders(<PracticeConfigPage />, { route: '/practice/interview', path: '/practice/:mode' })
    await userEvent.click(await screen.findByRole('button', { name: /start conversation/i }))
    expect(await screen.findByText(/enter the role/i)).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([u, i]) => String(u).endsWith('/api/sessions') && i?.method === 'POST')).toBe(false)
  })

  it('starts a language session and opens the live room', async () => {
    let sent: Record<string, unknown> | null = null
    mockApi((body) => {
      sent = body as Record<string, unknown>
      return jsonResponse({
        session: { id: 's1', mode: 'Language', plannedDurationMinutes: 10, status: 'Starting', videoEnabled: false, title: 'Casual conversation' },
        rtc: { appId: 'app', channel: 'vm_s1', uid: 123, token: '007x', expiresAtUtc: new Date().toISOString() }, agentUid: 900001, maxDurationMinutes: 10,
      }, 201)
    })
    renderWithProviders(<PracticeConfigPage />, { route: '/practice/language?scenario=Business', path: '/practice/:mode' })
    await userEvent.click(await screen.findByRole('button', { name: /start conversation/i }))
    await waitFor(() => expect(screen.getByTestId('navigated')).toBeInTheDocument())
    expect(sent).toMatchObject({ mode: 'Language', scenario: 'Business', language: 'en-US', durationMinutes: 10 })
  })

  it('explains plan limits returned by the API', async () => {
    mockApi(() => jsonResponse({ status: 402, title: 'Upgrade required', detail: 'You have used all 3 practice sessions for this week.', code: 'weekly_limit_reached' }, 402))
    renderWithProviders(<PracticeConfigPage />, { route: '/practice/language', path: '/practice/:mode' })
    await userEvent.click(await screen.findByRole('button', { name: /start conversation/i }))
    expect(await screen.findByText(/used all 3 practice sessions/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /upgrade/i })).toBeInTheDocument()
  })

  it('asks for consent when the server requires it', async () => {
    mockApi(() => jsonResponse({ status: 409, title: 'Conflict', detail: 'Please consent.', code: 'consent_required' }, 409))
    renderWithProviders(<PracticeConfigPage />, { route: '/practice/language', path: '/practice/:mode' })
    await userEvent.click(await screen.findByRole('button', { name: /start conversation/i }))
    expect(await screen.findByRole('dialog', { name: /allow transcription/i })).toBeInTheDocument()
  })

  it('locks modes that are not in the plan', async () => {
    mockApi(() => jsonResponse({}), ['Language'])
    renderWithProviders(<PracticeConfigPage />, { route: '/practice/ielts', path: '/practice/:mode' })
    expect(await screen.findByText(/part of premium/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /start conversation/i })).toBeDisabled()
  })
})
