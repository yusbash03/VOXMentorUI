import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderWithProviders } from '@/test/utils'
import { AssessmentReportPage } from './AssessmentReportPage'

const session = {
  id: 's1', mode: 'Ielts', scenario: null, interview: null, language: 'en-GB', level: 'B2', topic: null, personality: 'Professional',
  correctionIntensity: 'Balanced', videoEnabled: false, plannedDurationMinutes: 14, status: 'Completed', createdAtUtc: new Date().toISOString(),
  startedAtUtc: null, endedAtUtc: null, durationSeconds: 780, endReason: 'user_ended', failureReason: null, agentStatus: 'Stopped',
  assessmentStatus: 'Completed', overallScore: 72.2, bandScore: 6.5, title: 'IELTS Speaking test',
}
const assessment = {
  sessionId: 's1', status: 'Completed', rubric: 'ielts-v1', overallScore: 72.2, bandScore: 6.5, summary: 'You spoke at length with some hesitation.',
  metrics: [
    { key: 'fluency', label: 'Fluency and coherence', score: 6.5, maxScore: 9, normalised: 72.2, evidence: ['I think that in my country'], comment: 'Generally fluent.' },
    { key: 'grammar', label: 'Grammatical range and accuracy', score: 6, maxScore: 9, normalised: 66.7, evidence: [], comment: null },
  ],
  strengths: ['Extended answers'], weaknesses: ['Tense errors'], recommendations: ['Practise Part 2 timing'], nextObjectives: ['Use more complex sentences'],
  suggestedExercises: [], corrections: [{ id: 'c1', original: 'he go to school', suggested: 'he goes to school', explanation: 'Third person -s', category: 'grammar', origin: 'assessment' }],
  details: { indicators: { userTurns: 12, userWords: 640, averageWordsPerTurn: 53.3, fillerWordCount: 9, fillerWordsPer100: 1.4, topFillers: { um: 6 }, uniqueWordCount: 280, lexicalDiversity: 0.44, agentInterruptionsByUser: 0 },
    model: { part_feedback: [{ part: 2, comment: 'Good use of the full two minutes.' }] } },
  pronunciationAssessed: false, error: null, completedAtUtc: new Date().toISOString(),
  disclaimer: 'This is a practice estimate, not an official IELTS score.', advancedAvailable: true,
}

function mock(a: unknown = assessment) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/api/sessions/s1')) return jsonResponse(session)
    if (url.endsWith('/transcripts')) return jsonResponse([
      { id: 't1', speaker: 'Agent', text: 'Tell me about your hometown.', turnId: 1, offsetMs: 0, isFinal: true, interrupted: false, createdAtUtc: '', corrections: [] },
      { id: 't2', speaker: 'User', text: 'My hometown is Ibadan and he go to school there.', turnId: 1, offsetMs: 2000, isFinal: true, interrupted: false, createdAtUtc: '', corrections: [assessment.corrections[0]] },
    ])
    if (url.endsWith('/assessment')) return jsonResponse(a)
    return jsonResponse({}, 404)
  }))
}

describe('Assessment report', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('renders the band, criteria with evidence, disclaimer and measured indicators', async () => {
    mock()
    renderWithProviders(<AssessmentReportPage />, { route: '/sessions/s1', path: '/sessions/:id' })
    expect(await screen.findByRole('img', { name: /6.5 out of 9/i })).toBeInTheDocument()
    expect(screen.getByText('Fluency and coherence')).toBeInTheDocument()
    expect(screen.getByText(/“I think that in my country”/)).toBeInTheDocument()
    expect(screen.getByText(/not an official IELTS score/i)).toBeInTheDocument()
    expect(screen.getByText(/Pronunciation is not scored/i)).toBeInTheDocument()
    expect(screen.getByText('he goes to school')).toBeInTheDocument()
    expect(screen.getByText('Good use of the full two minutes.')).toBeInTheDocument()
    expect(screen.getByText('640')).toBeInTheDocument()
  })

  it('shows the transcript with linked corrections', async () => {
    mock()
    renderWithProviders(<AssessmentReportPage />, { route: '/sessions/s1', path: '/sessions/:id' })
    await userEvent.click(await screen.findByRole('tab', { name: /transcript/i }))
    expect(await screen.findByText(/My hometown is Ibadan/)).toBeInTheDocument()
    expect(screen.getByText(/1 found in your turns/)).toBeInTheDocument()
  })

  it('offers a retry when generation failed', async () => {
    mock({ ...assessment, status: 'Failed', error: 'The AI service is unavailable.', metrics: [] })
    renderWithProviders(<AssessmentReportPage />, { route: '/sessions/s1', path: '/sessions/:id' })
    expect(await screen.findByText('The AI service is unavailable.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })

  it('explains skipped assessments instead of inventing scores', async () => {
    mock({ ...assessment, status: 'Skipped', error: 'Not enough speech to assess (8 words).', metrics: [], overallScore: null, bandScore: null })
    renderWithProviders(<AssessmentReportPage />, { route: '/sessions/s1', path: '/sessions/:id' })
    expect(await screen.findByText(/Not enough speech to assess/)).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /out of/i })).not.toBeInTheDocument()
  })
})
