import { useAuth } from '@/features/auth/use-auth'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { getStudentViewData } from '@/features/pt/student-view-data'

export function useStudentPageData() {
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()

  return getStudentViewData(user, activeStudent)
}
