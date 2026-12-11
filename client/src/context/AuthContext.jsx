import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import api from '../api.js'

const AuthContext = createContext(null)
const EMPTY_AUTH = { token: null, user: null }

function clearStoredAuth() {
  try {
    window.localStorage.removeItem('token')
    window.localStorage.removeItem('user')
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
}

function decodeJwtPayload(token) {
  const parts = token.split('.')
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) return null

  try {
    const decodeSegment = (segment) => {
      const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
      const binary = window.atob(padded)
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
      return JSON.parse(new TextDecoder().decode(bytes))
    }
    const header = decodeSegment(parts[0])
    const payload = decodeSegment(parts[1])
    if (!header || typeof header.alg !== 'string') return null
    if (!payload || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) return null
    return payload
  } catch {
    return null
  }
}

function restoreAuth() {
  try {
    const token = window.localStorage.getItem('token')
    const storedUser = window.localStorage.getItem('user')
    if (!token || !storedUser) {
      clearStoredAuth()
      return EMPTY_AUTH
    }

    const payload = decodeJwtPayload(token)
    const user = JSON.parse(storedUser)
    if (
      !payload ||
      payload.exp * 1000 <= Date.now() ||
      !user ||
      typeof user !== 'object' ||
      typeof user.id !== 'number'
    ) {
      clearStoredAuth()
      return EMPTY_AUTH
    }
    return { token, user }
  } catch {
    clearStoredAuth()
    return EMPTY_AUTH
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(restoreAuth)

  const login = useCallback(async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    const nextAuth = { token: response.data.accessToken, user: response.data.user }
    setAuth(nextAuth)
    try {
      window.localStorage.setItem('token', nextAuth.token)
      window.localStorage.setItem('user', JSON.stringify(nextAuth.user))
    } catch {
      // Keep the current session in memory if the browser blocks localStorage.
    }
    return nextAuth.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    await api.post('/auth/register', { name, email, password })
    return login(email, password)
  }, [login])

  const logout = useCallback(() => {
    setAuth(EMPTY_AUTH)
    clearStoredAuth()
  }, [])

  const value = useMemo(() => ({
    token: auth.token,
    user: auth.user,
    isAuthenticated: Boolean(auth.token && auth.user),
    isLibrarian: auth.user?.role === 'LIBRARIAN',
    login,
    register,
    logout,
  }), [auth, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
