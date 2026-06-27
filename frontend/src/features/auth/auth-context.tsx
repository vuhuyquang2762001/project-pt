import { createContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { api, refreshSession } from '@/lib/api'
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  saveSession,
  type SessionUser,
} from '@/lib/auth-storage'

type LoginInput = {
  email: string
  password: string
}

type RegisterInput = {
  name: string
  email: string
  password: string
  role: 'user' | 'pt'
}

type AuthContextValue = {
  isAuthenticated: boolean
  isBootstrapping: boolean
  user: SessionUser | null
  login: (input: LoginInput) => Promise<SessionUser>
  register: (input: RegisterInput) => Promise<SessionUser>
  logout: () => Promise<void>
  refreshProfile: () => Promise<SessionUser>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<SessionUser | null>(getStoredUser())
  const [isBootstrapping, setIsBootstrapping] = useState(true)

  useEffect(() => {
    const bootstrap = async () => {
      const accessToken = getAccessToken()

      if (!accessToken) {
        setIsBootstrapping(false)
        return
      }

      try {
        await refreshProfile()
      } catch {
        try {
          await refreshSession()
          await refreshProfile()
        } catch {
          clearSession()
          setUser(null)
        }
      } finally {
        setIsBootstrapping(false)
      }
    }

    void bootstrap()
  }, [])

  const refreshProfile = async () => {
    const { data } = await api.get<SessionUser>('/auth/profile')
    saveSession({ user: data })
    setUser(data)
    return data
  }

  const login = async (input: LoginInput) => {
    const { data } = await api.post<{
      accessToken: string
      refreshToken: string
      user?: SessionUser
    }>('/auth/login', input)

    saveSession(data)
    setUser(data.user ?? null)

    if (data.user) {
      return data.user
    }

    return refreshProfile()
  }

  const register = async (input: RegisterInput) => {
    const { data } = await api.post<{
      accessToken?: string
      refreshToken?: string
      user?: SessionUser
    }>('/auth/register', input)

    saveSession(data)
    setUser(data.user ?? null)

    if (data.accessToken) {
      if (data.user) {
        return data.user
      }

      return refreshProfile()
    }

    throw new Error('Registration did not return an authenticated session')
  }

  const logout = async () => {
    try {
      if (getAccessToken()) {
        await api.post('/auth/logout')
      }
    } catch {
      // Clear client session even if the server logout call fails.
    } finally {
      clearSession()
      setUser(null)
    }
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: Boolean(getAccessToken()),
      isBootstrapping,
      user,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [isBootstrapping, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
