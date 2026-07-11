import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/use-auth'
import { api } from '@/lib/api'
import { Activity, ChevronRight, Flame, Zap } from 'lucide-react'
import { getApiErrorMessage } from '@/lib/api-error'

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

type AnalysisWorkout = {
  name: string
  date: string
  duration: number
  calories: number | null
  volume: number
  intensity: number
  avgRest: number | null
  exerciseCount: number
  dayName?: string
  source?: 'actual' | 'template'
}

type WorkoutAnalysis = {
  currentWorkout: AnalysisWorkout | null
  weeklyCalendar: { date: string; workout: boolean }[]
  recentWorkouts: AnalysisWorkout[]
}

type WeeklyPlanExercise = {
  name: string
  muscle: string
  sets: number
  reps: number
  weight: number | null
}

type WeeklyPlanDay = {
  dayIndex: number
  dayName: string
  title: string
  isRestDay: boolean
  isToday: boolean
  exercises: WeeklyPlanExercise[]
}

type WeeklyPlanResponse = {
  startDate: string
  biologicalSex: string
  weight: number
  height: number
  days: WeeklyPlanDay[]
}

type WorkoutSessionResponse = {
  id: number
  date: string
  duration: number
  calories: number | null
  notes: string | null
  completed: boolean
  exercises: Array<{
    id: number
    name: string
    sets: number
    reps: number
    weight: number | null
    restTime?: number | null
    setRows?: Array<{
      set: number
      weight?: number | null
      reps?: number | null
      complete?: boolean
    }>
  }>
}

type WorkoutSessionEnvelope = {
  data: WorkoutSessionResponse | null
  date: string
}

type WorkoutSummary = {
  name: string
  date: string
  duration: number
  calories: number | null
  volume: number
  intensity: number
  avgRest: number | null
  exerciseCount: number
  dayName?: string
  source: 'actual' | 'template'
}

type DerivedAnalysis = {
  currentWorkout: WorkoutSummary | null
  weeklyCalendar: { date: string; workout: boolean }[]
  recentWorkouts: WorkoutSummary[]
  byDate?: Record<string, WorkoutSummary>
}

type AnalysisView = {
  currentWorkout: AnalysisWorkout | null
  weeklyCalendar: { date: string; workout: boolean }[]
  recentWorkouts: AnalysisWorkout[]
  byDate?: Record<string, WorkoutSummary>
}

function timeAgo(dateStr: string) {
  const now = new Date()
  const d = new Date(dateStr + 'T00:00:00')
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / 86400000)
  if (diffDays === 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays < 7) return `${diffDays} ngày trước`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`
  return dateStr
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}g${m > 0 ? m.toString().padStart(2, '0') : ''}p` : `${m}p`
}

export function WorkoutAnalysis() {
  const { user } = useAuth()
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const hasNoPT = user?.role === 'user' && !user.ptId
  const hasPTUser = user?.role === 'user' && Boolean(user.ptId)

  const analysisQuery = useQuery({
    queryKey: ['workout-analysis', user?.id],
    enabled: Boolean(user) && !hasNoPT && !hasPTUser,
    queryFn: async () => {
      const { data } = await api.get<WorkoutAnalysis>('/workouts/analysis')
      return data
    },
  })

  const weeklyPlanQuery = useQuery({
    queryKey: ['workout-analysis-weekly-plan', user?.id],
    enabled: Boolean(user) && hasNoPT,
    queryFn: async () => {
      const { data } = await api.get<WeeklyPlanResponse>('/workouts/weekly-plan')
      return data
    },
  })

  const weeklySessionDates = useMemo(() => getCurrentWeekDates(), [])

  const weeklyUserSessionsQuery = useQuery({
    queryKey: ['workout-analysis-user-sessions', user?.id, ...weeklySessionDates],
    enabled: Boolean(user) && hasPTUser,
    queryFn: async () => {
      const sessions = await Promise.all(
        weeklySessionDates.map(async (date) => {
          const { data } = await api.get<WorkoutSessionEnvelope>('/workouts/session', {
            params: { date },
          })
          return data
        }),
      )

      return sessions
    },
  })

  const templateAnalysis = useMemo(() => {
    const plan = weeklyPlanQuery.data
    if (!plan) return null

    const bodyWeight = user?.weight ?? plan.weight ?? 65
    const height = user?.height ?? plan.height ?? 170
    const sex = (user?.biologicalSex ?? plan.biologicalSex) === 'female' ? 'female' : 'male'
    const weekWorkouts = plan.days
      .map((day) => buildTemplateWorkout(day, plan.startDate, bodyWeight, height, sex))
      .sort((left, right) => left.date.localeCompare(right.date))

    const byDate = Object.fromEntries(weekWorkouts.map((item) => [item.date, item])) as Record<string, WorkoutSummary>
    const currentWorkout = weekWorkouts.find((item) => {
      const planDay = plan.days.find((day) => day.dayIndex === getDayIndexFromDate(item.date))
      return planDay?.isToday
    }) ?? weekWorkouts.find((item) => item.exerciseCount > 0) ?? weekWorkouts[0] ?? null

    return {
      currentWorkout,
      weeklyCalendar: weekWorkouts.map((item) => ({ date: item.date, workout: item.exerciseCount > 0 })),
      recentWorkouts: weekWorkouts.filter((item) => item.exerciseCount > 0),
      byDate,
    }
  }, [user?.biologicalSex, user?.height, user?.weight, weeklyPlanQuery.data])

  const userSessionAnalysis = useMemo<DerivedAnalysis | null>(() => {
    const sessions = weeklyUserSessionsQuery.data
    if (!sessions) return null

    const summaries = sessions.map((session) => buildSessionWorkoutSummary(session))
    const byDate = Object.fromEntries(summaries.filter((item): item is WorkoutSummary => Boolean(item)).map((item) => [item.date, item])) as Record<string, WorkoutSummary>
    const currentWorkout = summaries.find((item) => item?.date === new Date().toISOString().split('T')[0] && item.exerciseCount > 0)
      ?? summaries.find((item) => item && item.exerciseCount > 0)
      ?? null

    return {
      currentWorkout,
      weeklyCalendar: sessions.map((session) => ({ date: session.date, workout: Boolean(session.data?.exercises?.length) })),
      recentWorkouts: summaries.filter((item): item is WorkoutSummary => Boolean(item && item.exerciseCount > 0)),
      byDate,
    }
  }, [weeklyUserSessionsQuery.data])

  const analysis: AnalysisView | null = hasNoPT
    ? templateAnalysis
    : hasPTUser
      ? userSessionAnalysis
      : analysisQuery.data ?? null

  const isLoading = hasNoPT
    ? weeklyPlanQuery.isLoading
    : hasPTUser
      ? weeklyUserSessionsQuery.isLoading
      : analysisQuery.isLoading

  const error = hasNoPT
    ? (weeklyPlanQuery.error ? getApiErrorMessage(weeklyPlanQuery.error) : null)
    : hasPTUser
      ? (weeklyUserSessionsQuery.error ? getApiErrorMessage(weeklyUserSessionsQuery.error) : null)
    : (analysisQuery.error ? getApiErrorMessage(analysisQuery.error) : null)

  const activeDate = selectedDate ?? analysis?.currentWorkout?.date ?? null
  const currentWorkout = activeDate && (hasNoPT || hasPTUser)
    ? (analysis?.byDate?.[activeDate] ?? analysis?.currentWorkout ?? null)
    : activeDate
      ? analysis?.recentWorkouts.find((item) => item.date === activeDate) ?? analysis?.currentWorkout ?? null
      : analysis?.currentWorkout ?? null
  const liveHeartRate = currentWorkout ? Math.min(180, 90 + Math.round(currentWorkout.intensity * 0.45)) : 131
  const liveBars = useMemo(() => {
    if (!currentWorkout) {
      return [32, 44, 52, 42, 64, 72, 66, 54, 58, 48]
    }

    const base = Math.max(28, Math.min(80, Math.round(currentWorkout.intensity * 0.7)))
    return [
      base - 16,
      base - 8,
      base,
      base - 10,
      base + 12,
      base + 20,
      base + 14,
      base + 2,
      base + 6,
      base - 4,
    ]
  }, [currentWorkout])

  const recentWorkouts = analysis?.recentWorkouts ?? []
  const weeklyCalendar = analysis?.weeklyCalendar ?? []
  const visibleHistoryItems = hasNoPT || hasPTUser
    ? (currentWorkout ? [currentWorkout] : [])
    : recentWorkouts.slice(0, 3)

  function handleDayClick(date: string, hasWorkout: boolean) {
    if (!hasWorkout && !(hasNoPT || hasPTUser)) return
    setSelectedDate(selectedDate === date ? null : date)
  }

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-[28px] border border-pink-100/80 p-6">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--accent-cyan)]">Chỉ số buổi tập</p>
          <div className="rounded-full border border-pink-200 bg-pink-50 p-2 text-[var(--accent-cyan)]">
            <Activity className="h-4 w-4" />
          </div>
        </div>

        {isLoading ? (
          <p className="mt-4 text-xs text-[var(--text-muted)]">Đang tải...</p>
        ) : error ? (
          <p className="mt-4 text-xs text-rose-200">{error}</p>
        ) : (
          <>
            {(hasNoPT || hasPTUser) && currentWorkout ? (
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">
                {currentWorkout.dayName} • {currentWorkout.name}
              </p>
            ) : null}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <StatTile label="Calories ước tính" value={currentWorkout?.calories ? currentWorkout.calories.toLocaleString() : '334'} unit="kcal" tone="pink" />
              <StatTile label="Cường độ" value={currentWorkout ? String(currentWorkout.intensity) : '90'} unit="%" tone="cyan" />
              <StatTile label="Khối lượng" value={currentWorkout ? currentWorkout.volume.toLocaleString() : '5,050'} unit="kg" tone="white" />
              <StatTile label="Nghỉ trung bình" value={currentWorkout?.avgRest ? String(currentWorkout.avgRest) : '55'} unit="giây" tone="white" />
            </div>

            <div className="mt-9">
              <div className="flex items-end justify-between gap-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Nhịp tim trực tiếp</p>
                <div className="flex items-end gap-1 text-right">
                  <span className="text-5xl font-black tracking-tight text-[var(--accent-cyan)]">{liveHeartRate}</span>
                  <span className="mb-1 text-sm text-[var(--text-muted)]">BPM</span>
                </div>
              </div>

              <div className="mt-6 flex h-24 items-end gap-2">
                {liveBars.map((height, index) => (
                  <div
                    key={`${height}-${index}`}
                    className={`flex-1 rounded-t-[4px] ${index >= 4 && index <= 6 ? 'bg-rose-300/55' : 'bg-rose-200/75'}`}
                    style={{ height: `${height}px` }}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      <section className="glass-card rounded-[28px] border border-pink-100/80 p-6">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--accent-cyan)]">Lịch sử tập luyện</p>

        {isLoading ? (
          <p className="mt-4 text-xs text-[var(--text-muted)]">Đang tải...</p>
        ) : error ? (
          <p className="mt-4 text-xs text-rose-200">{error}</p>
        ) : (
          <>
            <div className="mt-5 flex gap-1.5">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label) => (
                <span key={label} className="flex-1 text-center text-[9px] font-bold uppercase tracking-[0.15em] text-[var(--text-muted)]">
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-1.5 flex gap-1.5">
              {weeklyCalendar.map((day) => {
                const d = new Date(day.date + 'T00:00:00')
                const isSelected = selectedDate === day.date
                return (
                  <button
                    key={day.date}
                    disabled={!day.workout && !(hasNoPT || hasPTUser)}
                    onClick={() => handleDayClick(day.date, day.workout)}
                    className={`flex h-8 flex-1 items-center justify-center rounded-[8px] border text-[10px] font-bold transition ${
                      isSelected
                        ? 'border-pink-300 bg-pink-200 text-[var(--accent-cyan)]'
                        : day.workout
                          ? 'border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100'
                          : (hasNoPT || hasPTUser)
                            ? 'border-pink-100 bg-white/70 text-[var(--text-secondary)] hover:bg-white'
                            : 'border-pink-100/70 bg-white/55 text-[var(--text-muted)]'
                    }`}
                    type="button"
                  >
                    {d.getDate()}
                  </button>
                )
              })}
            </div>

            <div className="mt-6 space-y-2.5">
              {visibleHistoryItems.map((workout, index) => (
                <a
                  key={`${workout.date}-${workout.name}`}
                  className="flex items-center gap-3 rounded-[18px] border border-pink-100/80 bg-white/70 px-3 py-3 transition hover:border-pink-200 hover:bg-white"
                  href="/workouts"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-pink-100 bg-rose-50 text-[var(--accent-cyan)]">
                    {index === 0 ? <Activity className="h-4 w-4" /> : index === 1 ? <Zap className="h-4 w-4" /> : <Flame className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-[var(--text-primary)]">{workout.name}</p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                      {workout.source === 'template'
                        ? `${workout.dayName} • ${workout.exerciseCount} bài • ${formatDuration(workout.duration)}`
                        : `${timeAgo(workout.date)} • ${formatDuration(workout.duration)}`}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </a>
              ))}
              {visibleHistoryItems.length === 0 ? (
                <div className="rounded-[18px] border border-dashed border-white/8 px-4 py-6 text-center text-sm text-[var(--text-muted)]">
                  Chưa có lịch sử tập luyện.
                </div>
              ) : null}
            </div>

            <div className="mt-7 text-center">
              <a className="text-lg font-black uppercase tracking-[0.24em] text-[var(--accent-cyan)] transition hover:text-pink-500" href="/workouts">
                Xem toàn bộ phân tích
              </a>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function buildTemplateWorkout(
  day: WeeklyPlanDay,
  startDate: string,
  bodyWeight: number,
  height: number,
  sex: 'male' | 'female',
): WorkoutSummary {
  const date = addDays(startDate, getOffsetFromDayIndex(day.dayIndex))
  const exerciseCount = day.exercises.length
  const totalSets = day.exercises.reduce((sum, exercise) => sum + exercise.sets, 0)
  const volume = day.exercises.reduce((sum, exercise) => sum + ((exercise.weight ?? 0) * exercise.reps * exercise.sets), 0)
  const avgWeight = exerciseCount > 0
    ? day.exercises.reduce((sum, exercise) => sum + (exercise.weight ?? 0), 0) / exerciseCount
    : 0
  const compoundCount = day.exercises.filter((exercise) => isCompoundExercise(exercise.name)).length
  const lowerBodyBias = /(chan|dui|mong|goi|calf|leg|squat|deadlift|lunge)/i.test(day.title)
  const relativeLoad = bodyWeight > 0 ? avgWeight / bodyWeight : 0
  const intensity = day.isRestDay
    ? 18
    : clamp(Math.round(50 + totalSets * 1.4 + compoundCount * 4 + relativeLoad * 18 + (sex === 'male' ? 2 : 0)), 58, 96)
  const avgRest = day.isRestDay
    ? 40
    : roundToFive(50 + compoundCount * 8 + relativeLoad * 18 + (lowerBodyBias ? 12 : 0))
  const duration = day.isRestDay
    ? 20
    : roundToFive(totalSets * 2.2 + Math.max(0, totalSets - 1) * (avgRest / 60) + exerciseCount * 3)
  const calories = day.isRestDay
    ? Math.max(70, Math.round(bodyWeight * 0.9))
    : Math.round(
      duration * 4.1
      + volume / 115
      + bodyWeight * 0.38
      + (height - 160) * 0.35
      + (sex === 'male' ? 14 : 8),
    )

  return {
    name: day.title,
    date,
    duration,
    calories,
    volume,
    intensity,
    avgRest,
    exerciseCount,
    dayName: day.dayName,
    source: 'template',
  }
}

function buildSessionWorkoutSummary(session: WorkoutSessionEnvelope): WorkoutSummary | null {
  if (!session.data) return null

  const exercises = session.data.exercises ?? []
  const exerciseCount = exercises.length
  const rows = exercises.flatMap((exercise) => normalizeSessionSetRows(exercise))
  const totalSets = rows.length
  const completedSets = rows.filter((row) => row.complete).length
  const volume = rows.reduce((sum, row) => sum + ((row.weight ?? 0) * (row.reps ?? 0)), 0)
  const avgRestSource = exercises.map((exercise) => exercise.restTime).filter((value): value is number => typeof value === 'number' && value > 0)
  const avgRest = avgRestSource.length > 0
    ? Math.round(avgRestSource.reduce((sum, value) => sum + value, 0) / avgRestSource.length)
    : roundToFive(50 + Math.max(0, exerciseCount - 1) * 8)
  const intensity = totalSets > 0
    ? clamp(Math.round((completedSets / totalSets) * 100), 35, 100)
    : 40

  return {
    name: session.data.notes || buildSessionTitle(exercises),
    date: session.data.date,
    duration: session.data.duration || roundToFive(exerciseCount * 12),
    calories: session.data.calories,
    volume,
    intensity,
    avgRest,
    exerciseCount,
    dayName: DAY_LABELS[getDayIndexFromDate(session.data.date)],
    source: 'actual',
  }
}

function normalizeSessionSetRows(exercise: WorkoutSessionResponse['exercises'][number]) {
  if (exercise.setRows && exercise.setRows.length > 0) {
    return exercise.setRows.map((row, index) => ({
      set: row.set ?? index + 1,
      weight: row.weight ?? exercise.weight ?? null,
      reps: row.reps ?? exercise.reps ?? null,
      complete: row.complete ?? false,
    }))
  }

  const setCount = Math.max(1, exercise.sets || 1)
  return Array.from({ length: setCount }, (_, index) => ({
    set: index + 1,
    weight: exercise.weight ?? null,
    reps: exercise.reps ?? null,
    complete: false,
  }))
}

function buildSessionTitle(exercises: WorkoutSessionResponse['exercises']) {
  const names = exercises.map((exercise) => exercise.name)
  if (names.length === 0) return 'Buổi tập được giao'
  if (names.length === 1) return names[0]
  return `${names[0]} +${names.length - 1} bài`
}

function getCurrentWeekDates() {
  const today = new Date()
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7))

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return date.toISOString().split('T')[0]
  })
}

function addDays(dateString: string, offset: number) {
  const date = new Date(`${dateString}T00:00:00`)
  date.setDate(date.getDate() + offset)
  return date.toISOString().split('T')[0]
}

function getOffsetFromDayIndex(dayIndex: number) {
  return (dayIndex + 6) % 7
}

function getDayIndexFromDate(dateString: string) {
  return new Date(`${dateString}T00:00:00`).getDay()
}

function isCompoundExercise(name: string) {
  return /(press|row|squat|deadlift|lunge|pulldown|thrust|curl)/i.test(name)
}

function roundToFive(value: number) {
  return Math.round(value / 5) * 5
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function StatTile({
  label,
  value,
  unit,
  tone,
}: {
  label: string
  value: string
  unit: string
  tone: 'pink' | 'cyan' | 'white'
}) {
  const valueClassName = tone === 'pink'
    ? 'text-rose-500'
    : tone === 'cyan'
      ? 'text-[var(--accent-cyan)]'
      : 'text-[var(--text-primary)]'

  return (
    <div className="rounded-[24px] border border-pink-100/80 bg-white/72 px-5 py-4">
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">{label}</p>
      <div className="mt-3 flex items-end gap-1.5">
        <span className={`text-5xl font-black tracking-tight ${valueClassName}`}>{value}</span>
        <span className="mb-1 text-sm text-[var(--text-muted)]">{unit}</span>
      </div>
    </div>
  )
}
