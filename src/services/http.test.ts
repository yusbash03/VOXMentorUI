import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/utils'
import { ApiError, configureHttp, http } from './http'

describe('http client', () => {
  let token: string | null
  const refresh = vi.fn<() => Promise<string | null>>()
  const onAuthFailure = vi.fn()

  beforeEach(() => {
    token = 'old'
    refresh.mockReset()
    onAuthFailure.mockReset()
    configureHttp({ getAccessToken: () => token, refresh, onAuthFailure })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sends the bearer token and parses JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(http.get('/api/x')).resolves.toEqual({ ok: true })
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe('Bearer old')
  })

  it('refreshes once for concurrent 401s and retries with the new token', async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const auth = (init.headers as Record<string, string>).Authorization
      return auth === 'Bearer new' ? jsonResponse({ ok: true }) : jsonResponse({ title: 'Unauthorized' }, 401)
    })
    vi.stubGlobal('fetch', fetchMock)
    refresh.mockImplementation(async () => { await new Promise((r) => setTimeout(r, 5)); token = 'new'; return 'new' })

    const results = await Promise.all([http.get('/a'), http.get('/b'), http.get('/c')])
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }])
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('signals auth failure when refresh fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ title: 'Unauthorized', detail: 'Session expired.' }, 401)))
    refresh.mockResolvedValue(null)
    await expect(http.get('/a')).rejects.toBeInstanceOf(ApiError)
    expect(onAuthFailure).toHaveBeenCalled()
  })

  it('maps problem details to ApiError with code and field errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      title: 'Validation failed', detail: 'One or more validation errors occurred.', code: 'validation_failed',
      errors: { email: ['Email is invalid.'] },
    }, 400)))
    const err = (await http.post('/api/auth/register', {}, { anonymous: true }).catch((e: unknown) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.code).toBe('validation_failed')
    expect(err.fieldErrors.email).toEqual(['Email is invalid.'])
    expect(refresh).not.toHaveBeenCalled()
  })

  it('reports network failures with a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const err = (await http.get('/a').catch((e: unknown) => e)) as ApiError
    expect(err.isNetwork).toBe(true)
    expect(err.message).toMatch(/internet connection/i)
  })

  it('does not attach tokens to anonymous requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}))
    vi.stubGlobal('fetch', fetchMock)
    await http.post('/api/auth/login', { email: 'a', password: 'b' }, { anonymous: true })
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBeUndefined()
  })
})
