import axios from 'axios'
import { clearSession, getAccessToken, getRefreshToken, saveSession } from '@/lib/auth-storage'
import { env } from '@/lib/env'

export const api = axios.create({
  baseURL: env.apiBaseUrl,
})

const refreshClient = axios.create({
  baseURL: env.apiBaseUrl,
})

let refreshPromise: Promise<string> | null = null

api.interceptors.request.use((config) => {
  const token = getAccessToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status !== 401 || originalRequest?._retry) {
      return Promise.reject(error)
    }

    const refreshToken = getRefreshToken()

    if (!refreshToken) {
      clearSession()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const accessToken = await refreshSession()
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      clearSession()
      window.location.assign('/login')
      return Promise.reject(refreshError)
    }
  },
)

export async function refreshSession() {
  const existingRefreshPromise = refreshPromise

  if (existingRefreshPromise) {
    return existingRefreshPromise
  }

  refreshPromise = refreshClient
    .post<{
      accessToken: string
      refreshToken?: string
    }>('/auth/refresh', {
      refreshToken: getRefreshToken(),
    })
    .then(({ data }) => {
      saveSession(data)
      return data.accessToken
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}
