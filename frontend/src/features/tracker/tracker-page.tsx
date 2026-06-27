import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Brain, Droplets, MoonStar, Trash2, TrendingUp } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { ErrorState, Eyebrow, GlassSection, StateCard } from '@/features/shared/page-kit'
import { useStudentPageData } from '@/features/student/use-student-page-data'
import { api } from '@/lib/api'

type WaterLog = {
  id: number
  userId: number
  date: string
  amount: number
  goal: number
  createdAt: string
}

type SleepLog = {
  id: number
  userId: number
  date: string
  hours: number
  quality: number
  bedtime: string | null
  wakeTime: string | null
  createdAt: string
}

type WaterResponse = {
  total: number
  goal: number
  logs: WaterLog[]
}

type SleepResponse = {
  data: SleepLog[]
}

const WATER_UNIT_ML = 250
const WATER_UNITS = 8
const sleepQualities = [
  { value: 1, emoji: '😫', label: 'Tệ' },
  { value: 2, emoji: '😕', label: 'Yếu' },
  { value: 3, emoji: '😐', label: 'Ổn' },
  { value: 4, emoji: '😊', label: 'Tốt' },
  { value: 5, emoji: '🔥', label: 'Đỉnh' },
] as const

export function TrackerPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()
  const viewData = useStudentPageData()
  const isPtView = user?.role === 'pt'
  const canViewTracker = !isPtView || activeStudent !== null
  const canEditTracker = !isPtView
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])
  const [selectedDate, setSelectedDate] = useState(today)
  const [bedtime, setBedtime] = useState('22:30')
  const [wakeTime, setWakeTime] = useState('06:30')
  const [sleepQuality, setSleepQuality] = useState<number>(4)
  const subjectName = isPtView ? activeStudent?.name ?? 'Học viên đang chọn' : viewData.student.name
  const trackerBasePath = isPtView && activeStudent ? `/pt/clients/${activeStudent.clientId}/tracker` : '/tracker'

  const waterQuery = useQuery({
    queryKey: ['tracker-water', isPtView ? activeStudent?.clientId ?? 'none' : user?.id ?? 'none', selectedDate],
    enabled: Boolean(user) && canViewTracker,
    refetchInterval: canViewTracker ? 5000 : false,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async () => {
      const { data } = await api.get<WaterResponse>(`${trackerBasePath}/water`, { params: { date: selectedDate } })
      return data
    },
  })

  const sleepQuery = useQuery({
    queryKey: ['tracker-sleep', isPtView ? activeStudent?.clientId ?? 'none' : user?.id ?? 'none', selectedDate],
    enabled: Boolean(user) && canViewTracker,
    refetchInterval: canViewTracker ? 5000 : false,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async () => {
      const { data } = await api.get<SleepResponse>(`${trackerBasePath}/sleep`, { params: { date: selectedDate } })
      return data
    },
  })

  const waterLogs = waterQuery.data?.logs ?? []
  const currentSleep = sleepQuery.data?.data[0] ?? null
  const fallbackWaterGoalMl = Math.round(viewData.meals.hydration.target * 1000)
  const waterGoalMl = waterQuery.data?.goal ?? fallbackWaterGoalMl
  const currentWaterMl = waterQuery.data?.total ?? 0
  const activeWaterUnits = Math.min(WATER_UNITS, Math.floor(currentWaterMl / WATER_UNIT_ML))
  const hydrationPercent = waterGoalMl > 0 ? Math.min(100, Math.round((currentWaterMl / waterGoalMl) * 100)) : 0
  const sleepHours = currentSleep?.hours ?? calculateSleepHours(bedtime, wakeTime)
  const sleepEfficiency = Math.min(100, Math.round((sleepHours / 8) * 100))
  const readiness = getReadinessLabel(hydrationPercent, currentSleep?.quality ?? sleepQuality, sleepHours)

  useEffect(() => {
    setBedtime(currentSleep?.bedtime ?? '22:30')
    setWakeTime(currentSleep?.wakeTime ?? '06:30')
    setSleepQuality(currentSleep?.quality ?? 4)
  }, [currentSleep?.bedtime, currentSleep?.id, currentSleep?.quality, currentSleep?.wakeTime, selectedDate])

  const invalidateTracker = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tracker-water'] }),
      queryClient.invalidateQueries({ queryKey: ['tracker-sleep'] }),
      queryClient.invalidateQueries({ queryKey: ['pt-client-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] }),
    ])
  }

  const addWaterMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<WaterLog>(`${trackerBasePath}/water`, {
        date: selectedDate,
        amount: WATER_UNIT_ML,
        goal: waterGoalMl,
      })
      return data
    },
    onSuccess: invalidateTracker,
  })

  const deleteWaterMutation = useMutation({
    mutationFn: async (logId: number) => {
      await api.delete(`${trackerBasePath}/water/${logId}`)
    },
    onSuccess: invalidateTracker,
  })

  const saveSleepMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<SleepLog>(`${trackerBasePath}/sleep`, {
        date: selectedDate,
        bedtime,
        wakeTime,
        quality: sleepQuality,
        hours: calculateSleepHours(bedtime, wakeTime),
      })
      return data
    },
    onSuccess: invalidateTracker,
  })

  const deleteSleepMutation = useMutation({
    mutationFn: async (sleepLogId: number) => {
      await api.delete(`${trackerBasePath}/sleep/${sleepLogId}`)
    },
    onSuccess: invalidateTracker,
  })

  const toggleWaterUnit = (index: number) => {
    if (!canEditTracker) {
      return
    }

    if (index < activeWaterUnits && waterLogs.length > 0) {
      const latestLog = [...waterLogs].reverse().find((item) => item.amount > 0)

      if (latestLog) {
        deleteWaterMutation.mutate(latestLog.id)
      }

      return
    }

    addWaterMutation.mutate()
  }

  return (
    <div className="space-y-6 pb-20">
      <section className={`glass-card rounded-[24px] border px-5 py-4 ${isPtView ? 'border-fuchsia-300/18 bg-fuchsia-400/6' : 'border-cyan-300/18 bg-cyan-300/6'}`}>
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Màn recovery tracker</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{isPtView ? `PT đang theo dõi water và sleep thật của ${subjectName}. Dữ liệu tự đồng bộ mỗi 5 giây để dashboard của học viên luôn bám số liệu mới nhất.` : 'Học viên tự ghi nhận nước uống và giấc ngủ để dashboard phản ánh đúng dữ liệu phục hồi thực tế.'}</p>
          </div>
          <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] ${isPtView ? 'border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200' : 'border border-cyan-300/20 bg-cyan-300/10 text-cyan-200'}`}>
            {isPtView ? 'PT chỉ theo dõi' : 'Học viên tự log'}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[#8cf6ff] md:text-5xl">Daily của {subjectName}</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">Tối ưu hydration và giấc ngủ cho ngày {formatSelectedDate(selectedDate)} để dashboard có đủ dữ liệu phục hồi.</p>
        </div>

        <div className="flex flex-col items-stretch gap-2 rounded-[24px] border border-white/8 bg-white/4 p-3 shadow-inner md:min-w-[280px]">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Lọc theo ngày</p>
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              disabled={selectedDate === today}
              className="rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hôm nay
            </button>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-[rgba(12,14,24,0.82)] px-4 py-3 text-sm outline-none transition focus:border-cyan-300"
          />
        </div>
      </section>

      {!canViewTracker ? <StateCard>Chọn học viên ở màn Học viên để PT theo dõi tracker thực tế.</StateCard> : null}
      {(waterQuery.isLoading || sleepQuery.isLoading) && canViewTracker ? <StateCard>Đang tải dữ liệu water và sleep...</StateCard> : null}
      {isPtView && canViewTracker ? <StateCard>PT đang ở chế độ chỉ xem. Màn này tự polling mỗi 5 giây, PT không chỉnh trực tiếp water hoặc sleep tại đây.</StateCard> : null}
      {waterQuery.error ? <ErrorState>{getApiErrorMessage(waterQuery.error)}</ErrorState> : null}
      {sleepQuery.error ? <ErrorState>{getApiErrorMessage(sleepQuery.error)}</ErrorState> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassSection className="relative overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Eyebrow>Hydration Grid</Eyebrow>
              <h2 className="mt-3 text-2xl font-extrabold text-cyan-200">Theo dõi nước uống</h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">Mục tiêu ngày: {formatWaterLiters(waterGoalMl)}L ({WATER_UNITS} đơn vị 250ml)</p>
            </div>
            <div className="rounded-3xl border border-cyan-300/20 bg-cyan-300/10 p-4 text-cyan-200 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
              <Droplets className="h-7 w-7" />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-4 gap-3 md:gap-4">
            {Array.from({ length: WATER_UNITS }, (_, index) => {
              const isActive = index < activeWaterUnits

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => toggleWaterUnit(index)}
                  disabled={!canEditTracker || addWaterMutation.isPending || deleteWaterMutation.isPending}
                  className={`group rounded-[24px] border p-4 text-center transition disabled:cursor-not-allowed disabled:opacity-80 ${canEditTracker ? 'active:scale-95' : ''} ${isActive ? 'border-cyan-300/40 bg-cyan-300/10 shadow-[0_0_15px_rgba(0,240,255,0.18)]' : 'bg-white/4'} ${canEditTracker ? 'hover:border-cyan-300/30 hover:bg-cyan-300/5' : ''}`}
                >
                  <Droplets className={`mx-auto h-9 w-9 transition ${isActive ? 'fill-current text-cyan-300' : `text-[var(--text-secondary)] ${canEditTracker ? 'group-hover:text-cyan-200' : ''}`}`} />
                  <p className="mt-2 text-xs font-semibold text-[var(--text-secondary)]">250ml</p>
                </button>
              )
            })}
          </div>

          <div className="mt-6 rounded-[24px] bg-white/4 p-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Current volume</p>
                <p className="mt-2 text-4xl font-extrabold text-cyan-200">{currentWaterMl}<span className="ml-2 text-sm font-medium text-[var(--text-secondary)]">/ {waterGoalMl}ml</span></p>
              </div>
              <div className="flex items-center gap-2 text-emerald-200">
                <TrendingUp className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.2em]">Đạt {hydrationPercent}%</span>
              </div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/8">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-cyan-500" style={{ width: `${hydrationPercent}%` }} />
            </div>
            <p className="mt-3 text-sm text-[var(--text-secondary)]">{canEditTracker ? 'Chạm vào giọt sáng để bớt 1 đơn vị nước gần nhất. Chạm vào giọt tối để thêm 250ml.' : 'PT chỉ theo dõi tiến độ nước của học viên trên ngày đang chọn.'}</p>
          </div>
        </GlassSection>

        <GlassSection className="lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Eyebrow className="text-[var(--accent-pink)]">Sleep Telemetry</Eyebrow>
              <h2 className="mt-3 text-2xl font-extrabold text-fuchsia-200">Theo dõi giấc ngủ</h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">{canEditTracker ? 'Lưu một bản ghi ngủ cho ngày đang chọn để dashboard đọc đúng giờ ngủ và chất lượng phục hồi.' : 'PT xem bản ghi ngủ theo ngày của học viên, dữ liệu được tự làm mới định kỳ để phục vụ dashboard.'}</p>
            </div>
            <div className="rounded-3xl border border-fuchsia-300/20 bg-fuchsia-400/10 p-4 text-fuchsia-200 shadow-[0_0_15px_rgba(254,0,254,0.16)]">
              <MoonStar className="h-7 w-7" />
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <label className="block rounded-[24px] border border-white/8 bg-white/4 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Giờ đi ngủ</p>
                <input type="time" value={bedtime} onChange={(event) => setBedtime(event.target.value)} disabled={!canEditTracker} className="mt-3 w-full border-none bg-transparent p-0 text-3xl font-bold text-fuchsia-200 outline-none focus:ring-0 disabled:cursor-not-allowed disabled:text-fuchsia-200/70" />
              </label>
              <label className="block rounded-[24px] border border-white/8 bg-white/4 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Giờ thức dậy</p>
                <input type="time" value={wakeTime} onChange={(event) => setWakeTime(event.target.value)} disabled={!canEditTracker} className="mt-3 w-full border-none bg-transparent p-0 text-3xl font-bold text-fuchsia-200 outline-none focus:ring-0 disabled:cursor-not-allowed disabled:text-fuchsia-200/70" />
              </label>
            </div>

            <div className="rounded-[28px] border border-fuchsia-300/12 bg-white/4 p-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Đánh giá chất lượng ngủ</p>
              <div className="mt-4 grid grid-cols-5 gap-2">
                {sleepQualities.map((item) => {
                  const isActive = sleepQuality === item.value

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setSleepQuality(item.value)}
                      disabled={!canEditTracker}
                      className={`rounded-2xl px-2 py-3 text-center transition disabled:cursor-not-allowed disabled:opacity-80 ${isActive ? 'scale-105 bg-fuchsia-400/12 text-white' : 'opacity-50 grayscale'} ${canEditTracker ? 'hover:bg-fuchsia-400/8 hover:opacity-80 hover:grayscale-0' : ''}`}
                    >
                      <span className="text-3xl">{item.emoji}</span>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.2em]">{item.label}</p>
                    </button>
                  )
                })}
              </div>

              <div className="mt-6">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/8">
                  <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-400 to-fuchsia-300 shadow-[0_0_8px_rgba(254,0,254,0.5)]" style={{ width: `${sleepEfficiency}%` }} />
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-[var(--text-secondary)]">Hiệu quả phục hồi</span>
                  <span className="font-semibold text-fuchsia-200">{sleepEfficiency}%</span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-[22px] border border-white/8 bg-slate-950/35 px-4 py-4">
                  <p className="text-[var(--text-secondary)]">Số giờ ngủ</p>
                  <p className="mt-2 text-2xl font-bold text-white">{sleepHours.toFixed(1)}h</p>
                </div>
                <div className="rounded-[22px] border border-white/8 bg-slate-950/35 px-4 py-4">
                  <p className="text-[var(--text-secondary)]">Trạng thái</p>
                  <p className="mt-2 text-2xl font-bold text-fuchsia-200">{readiness}</p>
                </div>
              </div>
            </div>
          </div>

          {canEditTracker ? <div className="mt-6 flex flex-col gap-3 md:flex-row md:justify-end">
            {currentSleep ? (
              <button
                type="button"
                onClick={() => deleteSleepMutation.mutate(currentSleep.id)}
                disabled={deleteSleepMutation.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:text-rose-200 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                Xóa log ngủ
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => saveSleepMutation.mutate()}
              disabled={!canEditTracker || saveSleepMutation.isPending}
              className="rounded-2xl bg-gradient-to-r from-fuchsia-500 to-fuchsia-300 px-6 py-3 text-sm font-extrabold uppercase tracking-[0.24em] text-slate-950 shadow-[0_0_15px_rgba(254,0,254,0.2)] transition hover:brightness-110 disabled:opacity-60"
            >
              {saveSleepMutation.isPending ? 'Đang lưu giấc ngủ...' : 'Lưu dữ liệu ngủ'}
            </button>
          </div> : null}
        </GlassSection>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <GlassSection className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Tổng ngủ ngày này</p>
              <p className="mt-2 text-3xl font-extrabold">{sleepHours.toFixed(1)}h</p>
            </div>
            <MoonStar className="h-8 w-8 text-fuchsia-200/70" />
          </div>
        </GlassSection>

        <GlassSection className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Tiến độ nước</p>
              <p className="mt-2 text-3xl font-extrabold">{formatWaterLiters(currentWaterMl)}L</p>
            </div>
            <Droplets className="h-8 w-8 text-cyan-200/70" />
          </div>
        </GlassSection>

        <GlassSection className="p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Readiness nhận định</p>
              <p className="mt-2 text-2xl font-extrabold text-emerald-200">{readiness}</p>
            </div>
            <Brain className="h-8 w-8 text-emerald-200/80" />
          </div>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">Dashboard có thể dùng trực tiếp bộ water + sleep này để đánh giá mức phục hồi trong ngày.</p>
        </GlassSection>
      </div>

      {canEditTracker && (addWaterMutation.isPending || deleteWaterMutation.isPending) ? <StateCard>Đang cập nhật nước uống...</StateCard> : null}
      {canEditTracker && saveSleepMutation.isPending ? <StateCard>Đang lưu tracker giấc ngủ...</StateCard> : null}
      {canEditTracker && addWaterMutation.error ? <ErrorState>{getApiErrorMessage(addWaterMutation.error)}</ErrorState> : null}
      {canEditTracker && deleteWaterMutation.error ? <ErrorState>{getApiErrorMessage(deleteWaterMutation.error)}</ErrorState> : null}
      {canEditTracker && saveSleepMutation.error ? <ErrorState>{getApiErrorMessage(saveSleepMutation.error)}</ErrorState> : null}
      {canEditTracker && deleteSleepMutation.error ? <ErrorState>{getApiErrorMessage(deleteSleepMutation.error)}</ErrorState> : null}
    </div>
  )
}

function calculateSleepHours(bedtime: string, wakeTime: string) {
  const [bedHour = 0, bedMinute = 0] = bedtime.split(':').map(Number)
  const [wakeHour = 0, wakeMinute = 0] = wakeTime.split(':').map(Number)

  const bedtimeMinutes = bedHour * 60 + bedMinute
  const wakeTimeMinutes = wakeHour * 60 + wakeMinute
  const durationMinutes = wakeTimeMinutes >= bedtimeMinutes
    ? wakeTimeMinutes - bedtimeMinutes
    : 24 * 60 - bedtimeMinutes + wakeTimeMinutes

  return Number((durationMinutes / 60).toFixed(1))
}

function formatSelectedDate(value: string) {
  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatWaterLiters(value: number) {
  return (value / 1000).toFixed(1)
}

function getReadinessLabel(hydrationPercent: number, quality: number, sleepHours: number) {
  if (hydrationPercent >= 100 && quality >= 4 && sleepHours >= 7) {
    return 'Tối ưu'
  }

  if (hydrationPercent >= 70 && quality >= 3 && sleepHours >= 6.5) {
    return 'Ổn định'
  }

  return 'Cần bù'
}

function getApiErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response
    const message = response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (typeof message === 'string') {
      return message
    }
  }

  return 'Đã có lỗi xảy ra. Vui lòng thử lại.'
}
