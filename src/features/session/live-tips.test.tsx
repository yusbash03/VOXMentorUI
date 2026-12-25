import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderWithProviders } from '@/test/utils'
import { LiveTips } from './LiveTips'

function stub(liveFeedback: boolean) {
  const fetchMock = vi.fn(async (url: string) => {
    if (url.endsWith('/api/subscription')) return jsonResponse({ plan: { code: 'x', liveFeedback } })
    if (url.endsWith('/transcripts')) return jsonResponse([
      { id: 't1', speaker: 'User', text: 'Yesterday I go to work', turnId: 1, offsetMs: 0, isFinal: true, interrupted: false, createdAtUtc: '',
        corrections: [{ id: 'c1', original: 'I go', suggested: 'I went', explanation: 'Past simple for finished actions', category: 'grammar', origin: 'live' }] },
    ])
    return jsonResponse({}, 404)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('LiveTips', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows live corrections on plans with live feedback', async () => {
    stub(true)
    renderWithProviders(<LiveTips sessionId="s1" live />)
    expect(await screen.findByText('I went')).toBeInTheDocument()
    expect(screen.getByText('Past simple for finished actions')).toBeInTheDocument()
  })

  it('renders nothing and never polls transcripts without live feedback', async () => {
    const f = stub(false)
    renderWithProviders(<LiveTips sessionId="s1" live />)
    await vi.waitFor(() => expect(f).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByText(/live tips/i)).not.toBeInTheDocument()
    expect(f.mock.calls.some(([u]) => String(u).endsWith('/transcripts'))).toBe(false)
  })
})
