const ACCESS_TOKEN_KEY = 'formos.accessToken'
const REFRESH_TOKEN_KEY = 'formos.refreshToken'
const USER_KEY = 'formos.user'

export type SessionUser = {
  id?: string | number
  email: string
  name?: string
  role?: 'user' | 'pt'
  biologicalSex?: 'male' | 'female' | 'other' | null
  goal?: 'lose' | 'maintain' | 'gain' | null
  height?: number | null
  weight?: number | null
  age?: number | null
  ptId?: number | null
}

type SessionInput = {
  accessToken?: string
  refreshToken?: string
  user?: SessionUser | null
}

export function saveSession({ accessToken, refreshToken, user }: SessionInput) {
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  }

  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
}

export function clearSession() {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function getStoredUser(): SessionUser | null {
  const raw = localStorage.getItem(USER_KEY)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as SessionUser
  } catch {
    localStorage.removeItem(USER_KEY)
    return null
  }
}
