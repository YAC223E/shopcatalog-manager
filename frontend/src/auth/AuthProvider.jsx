import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi } from '../api/auth'
import { refreshAccessToken } from '../api/client'
import { AuthContext } from './useAuth'
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from '../lib/session'

export function AuthProvider({ children }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(() => getAccessToken())
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [sessionExpired, setSessionExpired] = useState(false)

  const clearAuth = useCallback(
    ({ expired = false } = {}) => {
      clearAccessToken()
      setToken(null)
      setUser(null)
      setBootstrapping(false)
      setSessionExpired(expired)
      queryClient.clear()
    },
    [queryClient],
  )

  // Restore a session after a page reload using the HttpOnly refresh cookie.
  // StrictMode may run this effect twice in development; the shared refresh
  // promise in the API client keeps that to a single token rotation.
  useEffect(() => {
    let active = true

    refreshAccessToken()
      .then((payload) => {
        if (!active) return
        setToken(getAccessToken())
        setUser(payload.user || null)
      })
      .catch(() => {
        // No cookie, or it expired: start signed out.
      })
      .finally(() => {
        if (active) setBootstrapping(false)
      })

    return () => {
      active = false
    }
  }, [])

  // A protected request that cannot be refreshed ends the local session.
  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth({ expired: true })
    }
    window.addEventListener('shopcatalog:unauthorized', handleUnauthorized)
    return () => {
      window.removeEventListener('shopcatalog:unauthorized', handleUnauthorized)
    }
  }, [clearAuth])

  const adoptSession = useCallback(
    (payload) => {
      setAccessToken(payload.access_token)
      setToken(payload.access_token)
      setUser(payload.user)
      setBootstrapping(false)
      setSessionExpired(false)
      queryClient.clear()
    },
    [queryClient],
  )

  const login = useCallback(
    async (credentials) => {
      const payload = await authApi.login(credentials)
      adoptSession(payload)
      return payload.user
    },
    [adoptSession],
  )

  const register = useCallback(
    async (details) => {
      const payload = await authApi.register(details)
      adoptSession(payload)
      return payload.user
    },
    [adoptSession],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Logging out locally must always succeed, even if the network is down.
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const value = useMemo(
    () => ({
      token,
      user,
      bootstrapping,
      sessionExpired,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
      clearSessionExpired: () => setSessionExpired(false),
    }),
    [token, user, bootstrapping, sessionExpired, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
