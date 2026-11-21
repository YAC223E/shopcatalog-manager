/**
 * Thin fetch wrapper for the ShopCatalog API.
 *
 * - Keeps the short-lived access token in memory.
 * - Sends the HttpOnly refresh cookie with auth requests.
 * - Refreshes once and retries when a protected request returns 401.
 * - Sends JSON unless the body is FormData (used for image uploads).
 * - Normalises API errors into ApiError with field-level details.
 */

import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../lib/session'
import { strings } from '../lib/strings'

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

const API_ORIGIN = (() => {
  if (!/^https?:\/\//i.test(API_BASE)) return ''
  try {
    return new URL(API_BASE).origin
  } catch {
    return ''
  }
})()

// These endpoints either require no access token or must not trigger a
// refresh loop of their own.
const NO_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
])

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'error', details = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function notifyUnauthorized(path) {
  if (NO_REFRESH_PATHS.has(path)) return
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('shopcatalog:unauthorized'))
  }
}

async function readPayload(response) {
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') || ''
  return contentType.includes('application/json') ? response.json() : null
}

let refreshPromise = null

/**
 * Serialize refreshes across tabs when the browser supports the Web Locks
 * API. Without this, two tabs opening at once could present the same refresh
 * cookie and trigger reuse detection.
 */
function withRefreshLock(task) {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('shopcatalog-refresh', task)
  }
  return task()
}

/**
 * Exchange the refresh cookie for a new access token.
 *
 * Concurrent callers share one request so a page with several pending API
 * calls only rotates the refresh token once.
 */
export function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  const pending = withRefreshLock(async () => {
    let response
    try {
      response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      })
    } catch {
      throw new ApiError(strings.errors.network, {
        status: 0,
        code: 'network_error',
      })
    }

    const data = await readPayload(response)
    if (!response.ok || !data?.access_token) {
      // Only an authentication rejection ends the local session. A server
      // or network failure should not silently sign the user out.
      if (response.status === 401 || response.status === 403) {
        clearAccessToken()
      }
      const payload = data?.error || {}
      throw new ApiError(
        payload.message || strings.errors.sessionEnded,
        {
          status: response.status || 401,
          code: payload.code || 'refresh_failed',
        },
      )
    }

    setAccessToken(data.access_token)
    return data
  })

  refreshPromise = pending
  const release = () => {
    if (refreshPromise === pending) refreshPromise = null
  }
  pending.then(release, release)
  return pending
}

async function request(
  path,
  { method = 'GET', body, headers, signal, retry = true } = {},
) {
  const token = getAccessToken()
  const requestHeaders = new Headers(headers || {})

  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)
  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body:
        body === undefined || body === null
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError(strings.errors.network, {
      status: 0,
      code: 'network_error',
    })
  }

  const data = await readPayload(response)

  if (!response.ok) {
    const payload = data?.error || {}
    const canRefresh =
      retry &&
      Boolean(token) &&
      response.status === 401 &&
      !NO_REFRESH_PATHS.has(path)

    if (canRefresh) {
      try {
        await refreshAccessToken()
      } catch (refreshError) {
        // Only an explicit auth rejection should end the session. A network
        // or server error leaves the refresh cookie available for a retry.
        if (refreshError?.status === 401 || refreshError?.status === 403) {
          notifyUnauthorized(path)
        }
        throw new ApiError(payload.message || strings.errors.generic, {
          status: response.status,
          code: payload.code || 'request_failed',
          details: payload.details || null,
        })
      }

      return request(path, {
        method,
        body,
        headers,
        signal,
        retry: false,
      })
    }

    if (response.status === 401 && token && !NO_REFRESH_PATHS.has(path)) {
      notifyUnauthorized(path)
    }

    throw new ApiError(payload.message || strings.errors.generic, {
      status: response.status,
      code: payload.code || 'request_failed',
      details: payload.details || null,
    })
  }

  return data
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}

/**
 * Resolve a backend-relative image path when the API is hosted on another
 * origin. With the default Vite proxy this returns the path unchanged.
 */
export function assetUrl(path) {
  if (!path) return null
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path
  }
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`
}

export { API_BASE, API_ORIGIN }
