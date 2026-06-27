import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCircle2, Dumbbell, Info, MoreVertical, Pause, Pencil, Plus, Ruler, Trash2, Weight } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { ErrorState, StateCard } from '@/features/shared/page-kit'
import { useStudentPageData } from '@/features/student/use-student-page-data'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { WorkoutAnalysis } from '@/features/profile/workout-analysis'

type WorkoutSetRow = {
  set: number
  previous: string
  weight: number | null
  reps: number | null
  complete: boolean
}

type WorkoutExercise = {
  id: number | string
  name: string
  orderIndex: number
  setRows: WorkoutSetRow[]
}

type WorkoutSession = {
  id: number | null
  date: string
  duration: number
  calories: number | null
  notes: string
  completed: boolean
  exercises: WorkoutExercise[]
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
    orderIndex?: number
    setRows?: Array<{
      set: number
      previous?: string
      weight?: number | null
      reps?: number | null
      complete?: boolean
    }>
    sets: number
    reps: number
    weight: number | null
  }>
}

type WorkoutSessionEnvelope = {
  data: WorkoutSessionResponse | null
  date: string
}

type ExerciseTemplate = {
  name: string
  focus: string
  setRows: Array<{
    set: number
    previous: string
    weight: number | null
    reps: number | null
    complete: boolean
  }>
}

const EXERCISE_TEMPLATES: ExerciseTemplate[] = [
  {
    name: 'Incline Barbell Bench Press',
    focus: 'Nguc tren',
    setRows: [
      { set: 1, previous: '80 x 10', weight: 82.5, reps: 10, complete: false },
      { set: 2, previous: '80 x 8', weight: 82.5, reps: 8, complete: false },
      { set: 3, previous: '75 x 8', weight: 80, reps: 8, complete: false },
    ],
  },
  {
    name: 'Lat Pulldown (Cable)',
    focus: 'Xa lung',
    setRows: [
      { set: 1, previous: '45 x 12', weight: 50, reps: 12, complete: false },
      { set: 2, previous: '45 x 10', weight: 50, reps: 10, complete: false },
      { set: 3, previous: '40 x 10', weight: 47.5, reps: 10, complete: false },
    ],
  },
  {
    name: 'Hack Squat',
    focus: 'Dui truoc',
    setRows: [
      { set: 1, previous: '75 x 10', weight: 80, reps: 10, complete: false },
      { set: 2, previous: '75 x 8', weight: 82.5, reps: 8, complete: false },
      { set: 3, previous: '70 x 8', weight: 80, reps: 8, complete: false },
    ],
  },
  {
    name: 'Romanian Deadlift',
    focus: 'Mong goi sau',
    setRows: [
      { set: 1, previous: '70 x 10', weight: 75, reps: 10, complete: false },
      { set: 2, previous: '70 x 8', weight: 77.5, reps: 8, complete: false },
      { set: 3, previous: '65 x 8', weight: 75, reps: 8, complete: false },
    ],
  },
  {
    name: 'Shoulder Press',
    focus: 'Vai truoc',
    setRows: [
      { set: 1, previous: '20 x 12', weight: 22.5, reps: 12, complete: false },
      { set: 2, previous: '20 x 10', weight: 22.5, reps: 10, complete: false },
      { set: 3, previous: '17.5 x 10', weight: 20, reps: 10, complete: false },
    ],
  },
  {
    name: 'Leg Curl',
    focus: 'Goi sau',
    setRows: [
      { set: 1, previous: '30 x 15', weight: 35, reps: 15, complete: false },
      { set: 2, previous: '30 x 12', weight: 35, reps: 12, complete: false },
      { set: 3, previous: '25 x 12', weight: 32.5, reps: 12, complete: false },
    ],
  },
]

type WeeklyPlanExercise = {
  name: string
  muscle: string
  sets: number
  reps: number
  weight: number | null
  completed?: boolean
}

type WeeklyPlanDay = {
  dayIndex: number
  dayName: string
  date: string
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

const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const TODAY_INDEX = new Date().getDay()

export function WorkoutsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()
  const viewData = useStudentPageData()
  const canManageWorkout = user?.role === 'pt'
  const hasFocusedStudent = user?.role !== 'pt' || activeStudent !== null
  const canToggleSetCompletion = hasFocusedStudent
  const hasNoPT = user && user.role === 'user' && !user.ptId

  const weeklyPlanQuery = useQuery({
    queryKey: ['weekly-plan', user?.id],
    enabled: Boolean(hasNoPT),
    queryFn: async () => {
      const { data } = await api.get<WeeklyPlanResponse>('/workouts/weekly-plan')
      return data
    },
  })
  const updateWeeklyPlanCompletionMutation = useMutation({
    mutationFn: async ({ date, exerciseName, completed }: { date: string; exerciseName: string; completed: boolean }) => {
      const { data } = await api.put('/workouts/weekly-plan/completions', {
        date,
        exerciseName,
        completed,
      })
      return data
    },
    onMutate: async ({ date, exerciseName, completed }) => {
      await queryClient.cancelQueries({ queryKey: ['weekly-plan', user?.id] })
      const previousPlan = queryClient.getQueryData<WeeklyPlanResponse>(['weekly-plan', user?.id])

      queryClient.setQueryData<WeeklyPlanResponse>(['weekly-plan', user?.id], (current) => {
        if (!current) return current
        return {
          ...current,
          days: current.days.map((day) => day.date !== date
            ? day
            : {
              ...day,
              exercises: day.exercises.map((exercise) => exercise.name !== exerciseName
                ? exercise
                : { ...exercise, completed }),
            }),
        }
      })

      return { previousPlan }
    },
    onError: (_error, _variables, context) => {
      if (context?.previousPlan) {
        queryClient.setQueryData(['weekly-plan', user?.id], context.previousPlan)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['weekly-plan', user?.id] })
    },
  })
  const [newExerciseName, setNewExerciseName] = useState('')
  const [activeExerciseId, setActiveExerciseId] = useState<WorkoutExercise['id'] | null>(null)
  const emptySession = useMemo(() => buildEmptyWorkoutSession(), [])
  const workoutSessionQueryKey = useMemo(() => ['workout-session', user?.role ?? 'guest', activeStudent?.clientId ?? user?.id ?? 'none'], [activeStudent?.clientId, user?.id, user?.role])

  const sessionQuery = useQuery({
    queryKey: workoutSessionQueryKey,
    enabled: Boolean(user) && hasFocusedStudent,
    refetchInterval: hasFocusedStudent ? 5000 : false,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async () => {
      const { data } = await api.get<WorkoutSessionEnvelope>(
        canManageWorkout && activeStudent
          ? `/pt/clients/${activeStudent.clientId}/workouts/session`
          : '/workouts/session',
      )

      return data
    },
  })

  const [sessionDraft, setSessionDraft] = useState<WorkoutSession>(emptySession)

  useEffect(() => {
    const nextSession = normalizeWorkoutSession(sessionQuery.data?.data) ?? buildEmptyWorkoutSession()
    setSessionDraft(nextSession)
    setActiveExerciseId((current) => nextSession.exercises.some((exercise) => exercise.id === current) ? current : nextSession.exercises[0]?.id ?? null)
    setNewExerciseName('')
  }, [sessionQuery.data?.data])

  const saveSessionMutation = useMutation({
    mutationFn: async (session: WorkoutSession) => {
      const payload = toWorkoutPayload(session)

      if (canManageWorkout && activeStudent) {
        if (session.id) {
          const { data } = await api.put<WorkoutSessionResponse>(`/pt/clients/${activeStudent.clientId}/workouts/${session.id}`, payload)
          return data
        }

        const { data } = await api.post<WorkoutSessionResponse>(`/pt/clients/${activeStudent.clientId}/workouts`, payload)
        return data
      }

      if (session.id) {
        const { data } = await api.put<WorkoutSessionResponse>(`/workouts/${session.id}`, payload)
        return data
      }

      const { data } = await api.post<WorkoutSessionResponse>('/workouts', payload)
      return data
    },
    onSuccess: (data) => {
      applySessionResponse(data)
    },
  })

  const createSetMutation = useMutation({
    mutationFn: async (exerciseId: number) => {
      if (!sessionDraft.id) {
        throw new Error('Workout session chưa được tạo')
      }

      if (canManageWorkout && activeStudent) {
        const { data } = await api.post<WorkoutSessionResponse>(`/pt/clients/${activeStudent.clientId}/workouts/${sessionDraft.id}/exercises/${exerciseId}/sets`)
        return data
      }

      const { data } = await api.post<WorkoutSessionResponse>(`/workouts/${sessionDraft.id}/exercises/${exerciseId}/sets`)
      return data
    },
    onSuccess: (data) => {
      applySessionResponse(data)
    },
  })

  const activeExercise = sessionDraft.exercises.find((exercise) => exercise.id === activeExerciseId) ?? sessionDraft.exercises[0] ?? null
  const queuedExercises = activeExercise
    ? sessionDraft.exercises.filter((exercise) => exercise.id !== activeExercise.id)
    : sessionDraft.exercises
  const hasRealSession = sessionQuery.data?.data !== null && sessionQuery.data?.data !== undefined
  const sessionErrorMessage = sessionQuery.error ? getApiErrorMessage(sessionQuery.error) : null
  const saveErrorMessage = saveSessionMutation.error ? getApiErrorMessage(saveSessionMutation.error) : null
  const createSetErrorMessage = createSetMutation.error ? getApiErrorMessage(createSetMutation.error) : null

  function applySessionResponse(data: WorkoutSessionResponse) {
    const normalizedSession = normalizeWorkoutSession(data) ?? buildEmptyWorkoutSession()
    queryClient.setQueryData<WorkoutSessionEnvelope>(workoutSessionQueryKey, {
      data,
      date: data.date,
    })
    setSessionDraft(normalizedSession)
    setActiveExerciseId((current) => normalizedSession.exercises.some((exercise) => exercise.id === current) ? current : normalizedSession.exercises[0]?.id ?? null)
  }

  const persistSession = (nextSession: WorkoutSession) => {
    setSessionDraft(nextSession)
    saveSessionMutation.mutate(nextSession)
  }

  const handleAddExercise = () => {
    const title = newExerciseName.trim()

    if (!title) {
      return
    }

    const nextSession = {
      ...sessionDraft,
      exercises: [
        ...sessionDraft.exercises,
        createExerciseDraft(title, sessionDraft.exercises.length),
      ],
    }

    setNewExerciseName('')
    persistSession(nextSession)
  }

  const handleAddTemplate = (template: ExerciseTemplate) => {
    const nextSession = {
      ...sessionDraft,
      exercises: [
        ...sessionDraft.exercises,
        createExerciseDraft(template.name, sessionDraft.exercises.length, template.setRows),
      ],
    }

    persistSession(nextSession)
  }

  const handleRenameExercise = (exerciseId: WorkoutExercise['id']) => {
    const exercise = sessionDraft.exercises.find((item) => item.id === exerciseId)

    if (!exercise) {
      return
    }

    const nextName = window.prompt('Sửa tên bài tập', exercise.name)?.trim()

    if (!nextName || nextName === exercise.name) {
      return
    }

    persistSession({
      ...sessionDraft,
      exercises: sessionDraft.exercises.map((item) => item.id === exerciseId ? { ...item, name: nextName } : item),
    })
  }

  const handleDeleteExercise = (exerciseId: WorkoutExercise['id']) => {
    const exercise = sessionDraft.exercises.find((item) => item.id === exerciseId)

    if (!exercise || !window.confirm(`Xóa bài tập ${exercise.name}?`)) {
      return
    }

    persistSession({
      ...sessionDraft,
      exercises: sessionDraft.exercises
        .filter((item) => item.id !== exerciseId)
        .map((item, index) => ({ ...item, orderIndex: index })),
    })
  }

  const handleSetFieldChange = (exerciseId: WorkoutExercise['id'], setIndex: number, field: 'weight' | 'reps', value: string) => {
    const parsedValue = value === '' ? null : Number(value)

    setSessionDraft((current) => ({
      ...current,
      exercises: current.exercises.map((exercise) => {
        if (exercise.id !== exerciseId) {
          return exercise
        }

        return {
          ...exercise,
          setRows: exercise.setRows.map((row, index) => index === setIndex ? { ...row, [field]: Number.isNaN(parsedValue) ? null : parsedValue } : row),
        }
      }),
    }))
  }

  const handleToggleSetComplete = (exerciseId: WorkoutExercise['id'], setIndex: number) => {
    const nextSession = {
      ...sessionDraft,
      exercises: sessionDraft.exercises.map((exercise) => {
        if (exercise.id !== exerciseId) {
          return exercise
        }

        return {
          ...exercise,
          setRows: exercise.setRows.map((row, index) => index === setIndex ? { ...row, complete: !row.complete } : row),
        }
      }),
    }

    persistSession(nextSession)
  }

  const handlePersistCurrentDraft = () => {
    persistSession(sessionDraft)
  }

  const handleCreateSet = (exerciseId: WorkoutExercise['id']) => {
    if (typeof exerciseId !== 'number' || !sessionDraft.id) {
      return
    }

    createSetMutation.mutate(exerciseId)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {hasNoPT ? (
          <>
          <WeeklyPlanView
            plan={weeklyPlanQuery.data}
            isLoading={weeklyPlanQuery.isLoading}
            error={weeklyPlanQuery.error ? getApiErrorMessage(weeklyPlanQuery.error) : null}
            onToggleCompletion={(payload) => updateWeeklyPlanCompletionMutation.mutateAsync(payload)}
          />
          <ExerciseTemplateSection
            newExerciseName={newExerciseName}
            setNewExerciseName={setNewExerciseName}
            handleAddExercise={handleAddExercise}
            handleAddTemplate={handleAddTemplate}
          />
          </>
        ) : (
        <>
        <section className={`glass-card rounded-[24px] border px-5 py-4 ${canManageWorkout ? 'border-fuchsia-300/18 bg-fuchsia-400/6' : 'border-cyan-300/18 bg-cyan-300/6'}`}>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Chế độ truy cập</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                {canManageWorkout ? 'PT có thể thêm, sửa và xóa dữ liệu buổi tập ngay trên màn hình dùng chung này.' : 'Học viên chỉ có thể xem buổi tập được giao. Mọi điều khiển chỉnh sửa đã bị khóa.'}
              </p>
            </div>
            <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] ${canManageWorkout ? 'border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200' : 'border border-cyan-300/20 bg-cyan-300/10 text-cyan-200'}`}>
              {canManageWorkout ? 'PT chỉnh sửa' : 'Học viên chỉ xem'}
            </span>
          </div>
        </section>

        <section className="glass-card rounded-[28px] border-l-4 border-l-cyan-300 p-6 shadow-[0_0_30px_rgba(0,219,233,0.05)] md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-cyan-300 md:text-5xl">Buổi tập của {viewData.student.name}</h1>
              <p className="mt-2 text-sm font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)]">{viewData.workouts.phase}</p>
            </div>

            <div className="text-center md:text-right">
              <div className="text-4xl font-black tracking-[0.18em] text-cyan-300 [text-shadow:0_0_10px_rgba(0,219,233,0.45)] md:text-5xl">{viewData.workouts.timer}</div>
              {canManageWorkout ? (
                <div className="mt-4 flex flex-wrap justify-center gap-3 md:justify-end">
                  <button className="inline-flex items-center gap-2 rounded-2xl border border-cyan-300/40 px-5 py-3 text-sm font-bold uppercase tracking-[0.22em] text-cyan-300 transition hover:bg-cyan-300/10">
                    <Pause className="h-4 w-4" />
                    Tạm dừng
                  </button>
                  <button className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-cyan-100 px-5 py-3 text-sm font-bold uppercase tracking-[0.22em] text-slate-950 shadow-[0_0_18px_rgba(0,219,233,0.25)] transition hover:scale-[1.02]">
                    <CheckCircle2 className="h-4 w-4" />
                    Kết thúc
                  </button>
                </div>
              ) : (
                <div className="mt-4 inline-flex rounded-full border border-white/10 bg-white/4 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-secondary)]">
                  Dữ liệu chỉ xem
                </div>
              )}
            </div>
          </div>
        </section>

        {!hasFocusedStudent && canManageWorkout ? <StateCard>Chọn học viên để tải và chỉnh sửa buổi tập thực tế.</StateCard> : null}
        {sessionQuery.isLoading && hasFocusedStudent ? <StateCard>Đang tải workout session...</StateCard> : null}
        {sessionErrorMessage ? <ErrorState>{sessionErrorMessage}</ErrorState> : null}
        {saveErrorMessage ? <ErrorState>{saveErrorMessage}</ErrorState> : null}
        {createSetErrorMessage ? <ErrorState>{createSetErrorMessage}</ErrorState> : null}
        {saveSessionMutation.isPending ? <StateCard>Đang lưu thay đổi workout...</StateCard> : null}
        {createSetMutation.isPending ? <StateCard>Đang thêm set mới...</StateCard> : null}

        {hasFocusedStudent ? <div className="space-y-4">
          {activeExercise ? (
            <section className="glass-card relative overflow-hidden rounded-[28px] p-6 md:p-8">
              <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-cyan-300 to-transparent" />
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.3em] text-cyan-300">Bài đang tập</p>
                  <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{activeExercise.name}</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {viewData.workouts.muscleTags.map((tag, index) => (
                      <span key={tag} className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${index === 0 ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200' : 'border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200'}`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 self-start md:self-auto">
                  {canManageWorkout ? (
                    <>
                      <button className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200 transition hover:bg-cyan-300/16" onClick={() => handleRenameExercise(activeExercise.id)} type="button">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button className="inline-flex items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-400/10 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-rose-200 transition hover:bg-rose-400/16" onClick={() => handleDeleteExercise(activeExercise.id)} type="button">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : null}
                  <button className="text-[var(--text-secondary)] transition hover:text-cyan-300" type="button">
                    <Info className="h-5 w-5" />
                  </button>
                  <button className="text-[var(--text-secondary)] transition hover:text-cyan-300" type="button">
                    <MoreVertical className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div className="mt-8 overflow-x-auto">
                <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left">
                  <thead>
                    <tr className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">
                      <th className="px-4 py-3">Set</th>
                      <th className="px-4 py-3">Lần trước</th>
                      <th className="px-4 py-3">Tạ (kg)</th>
                      <th className="px-4 py-3">Số reps</th>
                      <th className="px-4 py-3 text-center">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeExercise.setRows.map((row, index) => (
                      <tr key={`${activeExercise.id}-${row.set}`} className="rounded-2xl bg-white/5 transition hover:bg-white/8">
                        <td className="rounded-l-2xl px-4 py-4 text-lg font-bold text-cyan-300">{row.set}</td>
                        <td className="px-4 py-4 text-sm text-[var(--text-secondary)]">{row.previous || '--'}</td>
                        <td className="px-4 py-4">
                          {canManageWorkout ? (
                            <input
                              className="w-20 rounded-xl border border-white/8 bg-[var(--surface-2)] px-3 py-2 text-center text-sm text-[var(--text-primary)] outline-none transition focus:border-cyan-300"
                              onBlur={handlePersistCurrentDraft}
                              onChange={(event) => handleSetFieldChange(activeExercise.id, index, 'weight', event.target.value)}
                              placeholder="85"
                              type="number"
                              value={row.weight ?? ''}
                            />
                          ) : (
                            <div className="inline-flex min-w-20 justify-center rounded-xl border border-white/8 bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)]">{row.weight ?? '--'}</div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          {canManageWorkout ? (
                            <input
                              className="w-20 rounded-xl border border-white/8 bg-[var(--surface-2)] px-3 py-2 text-center text-sm text-[var(--text-primary)] outline-none transition focus:border-cyan-300"
                              onBlur={handlePersistCurrentDraft}
                              onChange={(event) => handleSetFieldChange(activeExercise.id, index, 'reps', event.target.value)}
                              placeholder="8"
                              type="number"
                              value={row.reps ?? ''}
                            />
                          ) : (
                            <div className="inline-flex min-w-20 justify-center rounded-xl border border-white/8 bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)]">{row.reps ?? '--'}</div>
                          )}
                        </td>
                        <td className="rounded-r-2xl px-4 py-4 text-center">
                          {canManageWorkout ? (
                            <button className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${row.complete ? 'border-emerald-300 text-emerald-300 shadow-[0_0_10px_rgba(0,228,121,0.2)]' : 'border-white/10 text-[var(--text-secondary)] hover:border-emerald-300 hover:text-emerald-300'}`} onClick={() => handleToggleSetComplete(activeExercise.id, index)} type="button">
                              <Check className="h-4 w-4" />
                            </button>
                          ) : canToggleSetCompletion ? (
                            <button className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] transition ${row.complete ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/16' : 'border border-white/10 bg-white/4 text-[var(--text-secondary)] hover:border-emerald-300/20 hover:text-emerald-200'}`} onClick={() => handleToggleSetComplete(activeExercise.id, index)} type="button">
                              {row.complete ? 'Xong' : 'Chờ'}
                            </button>
                          ) : (
                            <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] ${row.complete ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200' : 'border border-white/10 bg-white/4 text-[var(--text-secondary)]'}`}>
                              {row.complete ? 'Xong' : 'Chờ'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <StateCard>{canManageWorkout ? 'Học viên này chưa có workout thật. Thêm exercise để tạo buổi tập đầu tiên.' : 'PT chưa giao bài tập cho hôm nay.'}</StateCard>
          )}

          <div className="grid gap-4">
            {queuedExercises.map((item, index) => (
              <section key={String(item.id)} className="glass-card rounded-[24px] border border-white/8 p-5 opacity-90">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Bài {index + 2}</p>
                    <h3 className="mt-2 text-xl font-semibold">{item.name}</h3>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{buildExerciseMeta(item)}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {canManageWorkout ? (
                      <>
                        <button className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-200 transition hover:bg-cyan-300/16" onClick={() => handleRenameExercise(item.id)} type="button">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button className="inline-flex items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-400/10 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-rose-200 transition hover:bg-rose-400/16" onClick={() => handleDeleteExercise(item.id)} type="button">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : null}
                    <button className="text-[var(--text-secondary)] transition hover:text-cyan-300" type="button">
                      <MoreVertical className="h-5 w-5" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {item.setRows.map((row, setIndex) => (
                    <div key={`${item.id}-${row.set}`} className="grid grid-cols-[56px_1fr_88px_88px_88px] items-center gap-3 rounded-[20px] border border-white/8 bg-[var(--surface-2)] px-4 py-3">
                      <div className="text-lg font-bold text-cyan-300">{row.set}</div>
                      <div className="text-sm text-[var(--text-secondary)]">{row.previous || '--'}</div>
                      <div>
                        {canManageWorkout ? (
                          <input
                            className="w-full rounded-xl border border-white/8 bg-white/0 px-3 py-2 text-center text-sm text-[var(--text-primary)] outline-none transition focus:border-cyan-300"
                            onBlur={handlePersistCurrentDraft}
                            onChange={(event) => handleSetFieldChange(item.id, setIndex, 'weight', event.target.value)}
                            placeholder="79.5"
                            type="number"
                            value={row.weight ?? ''}
                          />
                        ) : (
                          <div className="rounded-xl border border-white/8 px-3 py-2 text-center text-sm text-[var(--text-primary)]">{row.weight ?? '--'}</div>
                        )}
                      </div>
                      <div>
                        {canManageWorkout ? (
                          <input
                            className="w-full rounded-xl border border-white/8 bg-white/0 px-3 py-2 text-center text-sm text-[var(--text-primary)] outline-none transition focus:border-cyan-300"
                            onBlur={handlePersistCurrentDraft}
                            onChange={(event) => handleSetFieldChange(item.id, setIndex, 'reps', event.target.value)}
                            placeholder="8"
                            type="number"
                            value={row.reps ?? ''}
                          />
                        ) : (
                          <div className="rounded-xl border border-white/8 px-3 py-2 text-center text-sm text-[var(--text-primary)]">{row.reps ?? '--'}</div>
                        )}
                      </div>
                      <div className="flex justify-center">
                        {canManageWorkout ? (
                          <button className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${row.complete ? 'border-emerald-300 text-emerald-300 shadow-[0_0_10px_rgba(0,228,121,0.2)]' : 'border-white/10 text-[var(--text-secondary)] hover:border-emerald-300 hover:text-emerald-300'}`} onClick={() => handleToggleSetComplete(item.id, setIndex)} type="button">
                            <Check className="h-4 w-4" />
                          </button>
                        ) : canToggleSetCompletion ? (
                          <button className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] transition ${row.complete ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/16' : 'border border-white/10 bg-white/4 text-[var(--text-secondary)] hover:border-emerald-300/20 hover:text-emerald-200'}`} onClick={() => handleToggleSetComplete(item.id, setIndex)} type="button">
                            {row.complete ? 'Xong' : 'Chờ'}
                          </button>
                        ) : (
                          <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] ${row.complete ? 'border border-emerald-300/20 bg-emerald-400/10 text-emerald-200' : 'border border-white/10 bg-white/4 text-[var(--text-secondary)]'}`}>
                            {row.complete ? 'Xong' : 'Chờ'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {canManageWorkout ? (
                    <div className="flex items-center justify-center rounded-[20px] border border-dashed border-cyan-300/20 bg-[var(--surface-2)] px-5 py-5 text-center">
                      <button className="inline-flex items-center gap-2 text-sm font-bold text-cyan-300 transition hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-60" disabled={createSetMutation.isPending} onClick={() => handleCreateSet(item.id)} type="button">
                        <Plus className="h-4 w-4" />
                        Thêm set
                      </button>
                    </div>
                  ) : null}
                </div>
              </section>
            ))}
          </div>

          <ExerciseTemplateSection
            newExerciseName={newExerciseName}
            setNewExerciseName={setNewExerciseName}
            handleAddExercise={handleAddExercise}
            handleAddTemplate={handleAddTemplate}
          />

          {!hasRealSession && !canManageWorkout ? <StateCard>Màn workout của học viên chỉ hiện dữ liệu PT giao thực tế. Dữ liệu demo đã được tắt ở phần bài tập chính.</StateCard> : null}
        </div> : null}
        </>)}
      </div>

      <div className="space-y-6 lg:col-span-4">
        <WorkoutAnalysis />
      </div>
    </div>
  )
}

function normalizeWorkoutSession(session: WorkoutSessionResponse | null | undefined): WorkoutSession | null {
  if (!session) {
    return null
  }

  return {
    id: session.id,
    date: session.date,
    duration: session.duration,
    calories: session.calories,
    notes: session.notes ?? '',
    completed: session.completed,
    exercises: session.exercises
      .map((exercise, index) => ({
        id: exercise.id,
        name: exercise.name,
        orderIndex: exercise.orderIndex ?? index,
        setRows: normalizeSetRows(exercise),
      }))
      .sort((left, right) => left.orderIndex - right.orderIndex),
  }
}

function normalizeSetRows(exercise: WorkoutSessionResponse['exercises'][number]): WorkoutSetRow[] {
  if (exercise.setRows && exercise.setRows.length > 0) {
    return exercise.setRows.map((row, index) => ({
      set: row.set ?? index + 1,
      previous: row.previous ?? '',
      weight: row.weight ?? null,
      reps: row.reps ?? null,
      complete: row.complete ?? false,
    }))
  }

  const setCount = Math.max(1, exercise.sets || 1)

  return Array.from({ length: setCount }, (_, index) => ({
    set: index + 1,
    previous: '',
    weight: exercise.weight ?? null,
    reps: exercise.reps ?? null,
    complete: false,
  }))
}

function buildEmptyWorkoutSession(): WorkoutSession {
  return {
    id: null,
    date: new Date().toISOString().split('T')[0],
    duration: 60,
    calories: null,
    notes: '',
    completed: false,
    exercises: [],
  }
}

function createExerciseDraft(
  name: string,
  orderIndex: number,
  templateSetRows?: Array<{
    set: number
    previous: string
    weight: number | null
    reps: number | null
    complete: boolean
  }>,
): WorkoutExercise {
  return {
    id: `draft-${orderIndex}-${name.toLowerCase().replace(/\s+/g, '-')}`,
    name,
    orderIndex,
    setRows: templateSetRows?.map((row) => ({ ...row })) ?? [1, 2, 3].map((set) => ({
      set,
      previous: '',
      weight: null,
      reps: null,
      complete: false,
    })),
  }
}

function toWorkoutPayload(session: WorkoutSession) {
  return {
    date: session.date,
    duration: session.duration,
    calories: session.calories ?? undefined,
    notes: session.notes || undefined,
    exercises: session.exercises.map((exercise, index) => ({
      ...(typeof exercise.id === 'number' ? { id: exercise.id } : {}),
      name: exercise.name,
      orderIndex: index,
      sets: exercise.setRows.length,
      reps: exercise.setRows.find((row) => row.reps !== null)?.reps ?? 0,
      weight: exercise.setRows.find((row) => row.weight !== null)?.weight ?? undefined,
      setRows: exercise.setRows.map((row) => ({
        set: row.set,
        previous: row.previous,
        weight: row.weight ?? undefined,
        reps: row.reps ?? undefined,
        complete: row.complete,
      })),
    })),
  }
}

function buildExerciseMeta(exercise: WorkoutExercise) {
  const reps = exercise.setRows.find((row) => row.reps !== null)?.reps
  return `${exercise.setRows.length} hiệp${reps !== undefined && reps !== null ? ` • ${reps} reps` : ''}`
}

function WeeklyPlanView({
  plan,
  isLoading,
  error,
  onToggleCompletion,
}: {
  plan: WeeklyPlanResponse | undefined
  isLoading: boolean
  error: string | null
  onToggleCompletion: (payload: { date: string; exerciseName: string; completed: boolean }) => Promise<unknown>
}) {
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, boolean>>({})

  if (isLoading) {
    return <StateCard>Đang tạo giáo án cá nhân...</StateCard>
  }

  if (error) {
    return <ErrorState>{error}</ErrorState>
  }

  if (!plan) {
    return <StateCard>Chưa có dữ liệu. Vui lòng cập nhật chiều cao và cân nặng trong hồ sơ.</StateCard>
  }

  const sortedDays = [...plan.days].sort(
    (a, b) => ((a.dayIndex + 6) % 7) - ((b.dayIndex + 6) % 7),
  )

  const toggleEx = async (day: WeeklyPlanDay, exercise: WeeklyPlanExercise) => {
    const key = `${day.date}::${exercise.name}`
    const previousCompleted = completionOverrides[key] ?? exercise.completed ?? false
    const nextCompleted = !previousCompleted

    setCompletionOverrides((prev) => ({
      ...prev,
      [key]: nextCompleted,
    }))

    try {
      await onToggleCompletion({
        date: day.date,
        exerciseName: exercise.name,
        completed: nextCompleted,
      })
    } catch {
      setCompletionOverrides((prev) => ({
        ...prev,
        [key]: previousCompleted,
      }))
    }
  }

  const youtubeUrl = (name: string) =>
    `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' proper form exercise')}`

  return (
    <>
      <section className="glass-card rounded-[28px] border-l-4 border-l-cyan-300 p-6 shadow-[0_0_30px_rgba(0,219,233,0.05)] md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-cyan-300 md:text-5xl">Giáo án cá nhân</h1>
            <p className="mt-2 text-sm font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)]">Kế hoạch tập luyện 7 ngày</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-[var(--text-secondary)]">
              <Weight className="h-4 w-4 text-cyan-300" />
              {plan.weight}kg
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-[var(--text-secondary)]">
              <Ruler className="h-4 w-4 text-cyan-300" />
              {plan.height}cm
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-cyan-200">
              <Dumbbell className="h-4 w-4" />
              {plan.biologicalSex === 'male' ? 'Nam' : 'Nữ'}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {sortedDays.map((day) => (
          <section
            key={day.dayIndex}
            className={`glass-card rounded-[24px] border p-5 transition ${
              day.isRestDay
                ? 'border-white/5'
                : day.isToday
                  ? 'border-cyan-300/40 shadow-[0_0_20px_rgba(0,219,233,0.08)]'
                  : 'border-white/8 hover:border-cyan-300/20'
            }`}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{day.dayName}</p>
                <h3 className={`mt-1 text-lg font-bold ${day.isToday ? 'text-cyan-300' : 'text-[var(--text-primary)]'}`}>
                  {day.title}
                  {day.isToday ? <span className="ml-2 text-[10px] uppercase tracking-[0.2em] text-fuchsia-200">Hôm nay</span> : null}
                </h3>
              </div>
              {day.isRestDay ? (
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">Nghỉ</span>
              ) : (
                <span className="rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-200">{day.exercises.length} bài</span>
              )}
            </div>

            {day.isRestDay ? (
              <div className="rounded-[20px] border border-dashed border-white/8 bg-white/3 p-6 text-center">
                <p className="text-sm text-[var(--text-secondary)]">Phục hồi tích cực</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">Giãn cơ, đi bộ nhẹ, ngủ đủ giấc</p>
              </div>
            ) : (
              <div className="space-y-2">
                {day.exercises.map((ex) => {
                  const overrideKey = `${day.date}::${ex.name}`
                  const done = Boolean(completionOverrides[overrideKey] ?? ex.completed)
                  return (
                    <div
                      key={ex.name}
                      className={`rounded-[16px] border px-4 py-3 transition ${
                        done
                          ? 'border-emerald-300/20 bg-emerald-400/8'
                          : 'border-white/6 bg-[var(--surface-2)]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleEx(day, ex)}
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                            done
                              ? 'border-emerald-300 bg-emerald-400/20 text-emerald-300'
                              : 'border-white/15 text-transparent hover:border-emerald-300/40'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <a
                            href={youtubeUrl(ex.name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`text-sm font-semibold truncate block transition hover:text-cyan-300 ${
                              done ? 'text-[var(--text-muted)] line-through' : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {ex.name}
                          </a>
                          <p className={`mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] ${done ? 'text-emerald-300/60' : 'text-cyan-300'}`}>
                            {ex.muscle} {done ? '✓' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="ml-9 mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[var(--text-muted)]">Hiệp:</span>
                          <span className={`font-bold ${done ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>{ex.sets}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[var(--text-muted)]">Reps:</span>
                          <span className={`font-bold ${done ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}`}>{ex.reps > 30 ? `${ex.reps}s` : ex.reps}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[var(--text-muted)]">Tạ:</span>
                          <span className={`font-bold ${done ? 'text-emerald-300/60' : 'text-cyan-200'}`}>{ex.weight ? `${ex.weight}kg` : '--'}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

function ExerciseTemplateSection({
  newExerciseName,
  setNewExerciseName,
  handleAddExercise,
  handleAddTemplate,
}: {
  newExerciseName: string
  setNewExerciseName: (v: string) => void
  handleAddExercise: () => void
  handleAddTemplate: (template: ExerciseTemplate) => void
}) {
  return (
    <section className="glass-card rounded-[24px] border border-dashed border-cyan-300/25 bg-cyan-300/5 p-5">
      <div className="space-y-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">Template exercise</p>
          <h3 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">Chọn mẫu bài tập có sẵn</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Bấm vào một template để thêm nhanh, sau đó chỉ cần chỉnh mức tạ và số reps cho học viên.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {EXERCISE_TEMPLATES.map((template) => (
            <button
              key={template.name}
              className="rounded-[22px] border border-white/10 bg-[var(--surface-2)] p-4 text-left transition hover:border-cyan-300/40 hover:bg-white/8"
              onClick={() => handleAddTemplate(template)}
              type="button"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)]">{template.name}</p>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">{template.focus}</p>
              <p className="mt-3 text-sm text-[var(--text-secondary)]">{template.setRows.length} hiệp • {template.setRows[0]?.reps ?? 0} reps mẫu</p>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-4 border-t border-white/8 pt-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-300">Thêm exercise</p>
            <h3 className="mt-2 text-xl font-semibold text-[var(--text-primary)]">Thêm bài tập khác vào session</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">Nhập tên bài tập nếu không nằm trong các template có sẵn.</p>
          </div>
          <div className="flex w-full flex-col gap-3 md:w-auto md:min-w-[360px] md:flex-row">
            <input
              className="flex-1 rounded-2xl border border-white/10 bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-cyan-300"
              value={newExerciseName}
              onChange={(event) => setNewExerciseName(event.target.value)}
              placeholder="Ví dụ: Lat Pulldown, Shoulder Press..."
              type="text"
            />
            <button
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-fuchsia-300 px-5 py-3 text-sm font-bold uppercase tracking-[0.18em] text-slate-950 transition hover:brightness-105"
              onClick={handleAddExercise}
              type="button"
            >
              <Plus className="h-4 w-4" />
              Thêm bài tập
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
