import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/utils'
import { TranscriptPanel } from './TranscriptPanel'
import type { Snapshot } from './voice-session'

const controller = { toggleMute: vi.fn(), toggleCamera: vi.fn(), interrupt: vi.fn().mockResolvedValue(undefined), end: vi.fn().mockResolvedValue(null), reconnect: vi.fn(), flushOnUnload: vi.fn(), localVideoTrack: null }
let snapshot: Snapshot
vi.mock('./useVoiceSession', () => ({ useVoiceSession: () => ({ controller, snapshot }) }))

import { LiveSessionPage } from './LiveSessionPage'

const base: Snapshot = {
  phase: 'live', session: { id: 's1', mode: 'Language', title: 'Casual conversation', status: 'Active' } as never, error: null, connection: 'good',
  agentJoined: true, agentActivity: 'listening', muted: false, cameraOn: false, lines: [], startedAt: Date.now(), plannedSeconds: 600,
  micLevel: 0, agentLevel: 0, transcriptSyncError: false, agentWarning: null,
}

describe('TranscriptPanel', () => {
  it('renders speakers, in-progress and interrupted turns', () => {
    render(<TranscriptPanel agentName="Tutor" lines={[
      { key: 'a', speaker: 'Agent', text: 'Hello there', final: true, interrupted: false },
      { key: 'b', speaker: 'User', text: 'Hi I am', final: false, interrupted: false },
      { key: 'c', speaker: 'Agent', text: 'So the past tense', final: true, interrupted: true },
    ]} />)
    expect(screen.getByRole('log')).toBeInTheDocument()
    expect(screen.getAllByText('Tutor')).toHaveLength(2)
    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.getByLabelText('still speaking')).toBeInTheDocument()
    expect(screen.getByText('(interrupted)')).toBeInTheDocument()
  })

  it('shows an empty hint when there are no lines', () => {
    render(<TranscriptPanel agentName="Tutor" lines={[]} emptyHint="Say hello" />)
    expect(screen.getByText('Say hello')).toBeInTheDocument()
  })
})

describe('Live session controls', () => {
  beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 }))) })

  it('mutes, and only allows interrupting while the agent is speaking', async () => {
    snapshot = { ...base }
    const first = renderWithProviders(<LiveSessionPage />, { route: '/session/s1', path: '/session/:id' })
    await userEvent.click(screen.getByRole('button', { name: /mute microphone/i }))
    expect(controller.toggleMute).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /interrupt/i })).toBeDisabled()
    first.unmount()

    snapshot = { ...base, agentActivity: 'speaking' }
    renderWithProviders(<LiveSessionPage />, { route: '/session/s1', path: '/session/:id' })
    await userEvent.click(screen.getByRole('button', { name: /interrupt/i }))
    expect(controller.interrupt).toHaveBeenCalled()
  })

  it('confirms before ending and ends via the controller', async () => {
    snapshot = { ...base }
    renderWithProviders(<LiveSessionPage />, { route: '/session/s1', path: '/session/:id' })
    await userEvent.click(screen.getByRole('button', { name: /^end session$/i }))
    const dialog = await screen.findByRole('dialog', { name: /end this session/i })
    await userEvent.click(dialog.querySelector('button.bg-danger') as HTMLElement)
    expect(controller.end).toHaveBeenCalledWith('user_ended')
  })

  it('never shows a live conversation when the agent is not connected', () => {
    snapshot = { ...base, phase: 'error', agentJoined: false, error: { kind: 'agent', title: 'Your AI partner disconnected', message: 'It left.', recoverable: false } }
    renderWithProviders(<LiveSessionPage />, { route: '/session/s1', path: '/session/:id' })
    expect(screen.getByText('Your AI partner disconnected')).toBeInTheDocument()
    expect(screen.queryByText('Listening')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /end session safely/i })).toBeInTheDocument()
  })

  it('shows connection steps while joining', () => {
    snapshot = { ...base, phase: 'waiting-agent', agentJoined: false }
    renderWithProviders(<LiveSessionPage />, { route: '/session/s1', path: '/session/:id' })
    expect(screen.getByText(/waiting for your ai partner/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mute microphone/i })).toBeDisabled()
  })
})
