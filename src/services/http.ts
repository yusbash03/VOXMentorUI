import type { AuthResponse, ProblemDetails } from '@/types/api'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:5080'

/** Error raised for any non-2xx API response, carrying the server's problem-details payload. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, problem: ProblemDetails | null, fallback: string) {
    super(problem?.detail ?? problem?.title ?? fallback)
    this.name = 'ApiError'
    this.status = status
    this.code = problem?.code ?? (status === 0 ? 'network_error' : `http_${status}`)
    this.fieldErrors = problem?.errors ?? {}
  }

  get isNetwork() { return this.status === 0 }
}

export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof ApiError) return err.message || fallback
  if (err instanceof Error && err.message) return err.message
  return fallback
}

/** Token plumbing is injected by the auth store so this module stays framework-agnostic. */
interface TokenHooks {
  getAccessToken: () => string | null
  refresh: () => Promise<string | null>
  onAuthFailure: () => void
}

let hooks: TokenHooks = {
  getAccessToken: () => null,
  refresh: async () => null,
  onAuthFailure: () => {},
}

export function configureHttp(h: TokenHooks) { hooks = h }

let refreshInFlight: Promise<string | null> | null = null
/** Single-flight refresh: concurrent 401s share one refresh request (refresh tokens are single-use). */
function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= hooks.refresh().finally(() => { refreshInFlight = null })
  return refreshInFlight
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  query?: Record<string, string | number | boolean | null | undefined>
  signal?: AbortSignal
  /** Skip auth header and refresh logic (login, register, refresh). */
  anonymous?: boolean
  keepalive?: boolean
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const url = new URL(API_BASE_URL + path)
  if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
  return url.toString()
}

async function send(path: string, opts: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token && !opts.anonymous) headers.Authorization = `Bearer ${token}`
  try {
    return await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts.signal,
      keepalive: opts.keepalive,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new ApiError(0, null, 'Cannot reach VoxMentor. Check your internet connection and try again.')
  }
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const text = await res.text()
  if (!res.ok) {
    let problem: ProblemDetails | null = null
    try { problem = text ? (JSON.parse(text) as ProblemDetails) : null } catch { /* not JSON */ }
    const fallback = res.status === 429 ? 'Too many requests. Please wait a moment and try again.' : `Request failed (${res.status}).`
    throw new ApiError(res.status, problem, fallback)
  }
  return (text ? JSON.parse(text) : undefined) as T
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await send(path, opts, hooks.getAccessToken())
  if (res.status === 401 && !opts.anonymous) {
    const fresh = await refreshOnce()
    if (!fresh) {
      hooks.onAuthFailure()
      return parse<T>(res)
    }
    res = await send(path, opts, fresh)
    if (res.status === 401) hooks.onAuthFailure()
  }
  return parse<T>(res)
}

export const http = {
  get: <T>(path: string, query?: RequestOptions['query'], signal?: AbortSignal) => request<T>(path, { query, signal }),
  post: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'body' | 'method'>) => request<T>(path, { ...opts, method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export type { AuthResponse }
