export type PTClient = {
  id: number
  client: {
    id: number
    name: string
    email: string
    avatar: string | null
    weight?: number | null
    goal?: string | null
    level?: string | null
    schedule?: string | null
  }
  status: string
  startDate: string
  lastActive: string | null
  disciplineScore: number
  streak: number
}

export type PTClientDetailResponse = {
  client: {
    id: number
    name: string
    email: string
    avatar: string | null
    goal: string | null
    level: string | null
    schedule: string | null
    weight: number | null
    ptId: number | null
  }
  stats: {
    disciplineScore: number
    streak: number
    workoutsThisWeek: number
    avgCalories: number
  }
  recentMeals: Array<{
    id?: number
    totalCalories?: number
    createdAt?: string
  }>
}

export type PTClientReportResponse = {
  clientName: string
  period: string
  score: {
    current: number
    change: string
  }
  summary: {
    workoutsCompleted: number
    avgCalories: number
    avgSleep: number
    avgWater: number
  }
  insights: Array<{
    type: string
    message: string
  }>
}

export type AddClientResponse = {
  message: string
}
