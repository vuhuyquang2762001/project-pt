import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react'
import { useAuth } from '@/features/auth/use-auth'
import { api } from '@/lib/api'
import { toActiveStudentFocus } from '@/features/pt/clients/utils'
import { type PTClient } from '@/features/pt/clients/types'

export type PTStudentFocus = {
  clientId: number
  name: string
  email: string
  avatar: string | null
  status: string
  startDate: string
  lastActive: string | null
  disciplineScore: number
  streak: number
}

type ActiveStudentContextValue = {
  activeStudent: PTStudentFocus | null
  activeClientId: number | null
  setActiveStudent: (student: PTStudentFocus | null) => void
}

const STORAGE_KEY = 'formos.pt.active-student'

const ActiveStudentContext = createContext<ActiveStudentContextValue | null>(null)

export function PTActiveStudentProvider({ children }: PropsWithChildren) {
  const { user, isAuthenticated } = useAuth()
  const [activeStudent, setActiveStudentState] = useState<PTStudentFocus | null>(() => getStoredActiveStudent())

  const setActiveStudent = useCallback((student: PTStudentFocus | null) => {
    setActiveStudentState(student)

    if (typeof window === 'undefined') {
      return
    }

    if (student) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(student))
      return
    }

    window.localStorage.removeItem(STORAGE_KEY)
  }, [])

  const value = useMemo<ActiveStudentContextValue>(
    () => ({
      activeStudent,
      activeClientId: activeStudent?.clientId ?? null,
      setActiveStudent,
    }),
    [activeStudent],
  )

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'pt') {
      setActiveStudentState(null)

      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEY)
      }

      return
    }

    let isMounted = true

    const syncActiveStudent = async () => {
      try {
        const { data } = await api.get<{ data: PTClient[] }>('/pt/clients')

        if (!isMounted) {
          return
        }

        const clients = data.data

        if (clients.length === 0) {
          setActiveStudent(null)
          return
        }

        const storedStudent = getStoredActiveStudent()
        const nextStudent = storedStudent
          ? clients.find((client) => client.client.id === storedStudent.clientId)
          : null

        setActiveStudent(toActiveStudentFocus(nextStudent ?? clients[0]))
      } catch {
        if (isMounted) {
          setActiveStudent(null)
        }
      }
    }

    void syncActiveStudent()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, setActiveStudent, user?.id, user?.role])

  return <ActiveStudentContext.Provider value={value}>{children}</ActiveStudentContext.Provider>
}

export function usePTActiveStudent() {
  const context = useContext(ActiveStudentContext)

  if (!context) {
    throw new Error('usePTActiveStudent must be used within PTActiveStudentProvider')
  }

  return context
}

function getStoredActiveStudent() {
  if (typeof window === 'undefined') {
    return null
  }

  const rawValue = window.localStorage.getItem(STORAGE_KEY)

  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue) as PTStudentFocus
  } catch {
    window.localStorage.removeItem(STORAGE_KEY)
    return null
  }
}
