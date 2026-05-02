import { useState, useEffect, useCallback } from 'react'
import { exchangeToken, refreshToken } from '../services/strava'

const STORAGE_KEY = 'strava_auth'

function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

function saveAuth(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function useAuth() {
  const [auth, setAuth] = useState(loadAuth)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const login = useCallback(async code => {
    setLoading(true)
    setError(null)
    try {
      const data = await exchangeToken(code)
      saveAuth(data)
      setAuth(data)
    } catch (e) {
      setError('Error al autenticar con Strava')
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setAuth(null)
  }, [])

  // Auto-refresh token if expired
  useEffect(() => {
    if (!auth) return
    const expiresAt = auth.expires_at * 1000
    if (Date.now() >= expiresAt) {
      refreshToken(auth.refresh_token)
        .then(data => {
          saveAuth({ ...auth, ...data })
          setAuth(prev => ({ ...prev, ...data }))
        })
        .catch(() => logout())
    }
  }, [auth, logout])

  return {
    auth,
    token: auth?.access_token,
    athlete: auth?.athlete,
    isLoggedIn: !!auth?.access_token,
    loading,
    error,
    login,
    logout,
  }
}
