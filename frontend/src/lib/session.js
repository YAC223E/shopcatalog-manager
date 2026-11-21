/**
 * The access token lives only in memory.
 *
 * Persisting it in localStorage makes it readable by any injected script.
 * Instead, a page reload restores the session from the HttpOnly refresh
 * cookie via /api/auth/refresh.
 */

let accessToken = null

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  accessToken = typeof token === 'string' && token ? token : null
}

export function clearAccessToken() {
  accessToken = null
}
