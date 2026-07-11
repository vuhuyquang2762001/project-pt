import { useQuery } from '@tanstack/react-query'
import { Activity, Flame, Timer, Trophy, UserRound } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { Eyebrow, GlassSection, InfoCard, StateCard } from '@/features/shared/page-kit'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { CalendarHeatmap } from './calendar-heatmap'
import { WeightChart } from './weight-chart'
import { PersonalRecords } from './personal-records'
import { GoalProgress } from './goal-progress'

type WorkoutStats = {
  totalWorkouts: number
  totalDuration: number
  totalVolume: number
  streak: number
  weeklyCount: number
  workoutDates: string[]
  personalRecords: Array<{
    name: string
    maxWeight: number
    reps: number
    date: string
  }>
  recent: Array<{
    id: number
    date: string
    duration: number
    calories: number | null
    completed: boolean
    exerciseCount: number
  }>
}

type BodyLogEntry = {
  id: number
  userId: number
  date: string
  weight: number
  bodyFat: number | null
  photoUrl: string | null
  notes: string | null
  createdAt: string
}

type BodyLogResponse = {
  data: BodyLogEntry[]
  total: number
}

type UserProfile = {
  id: number
  email: string
  name: string
  role: 'user' | 'pt'
  height: number | null
  weight: number | null
  age: number | null
  biologicalSex: 'male' | 'female' | 'other' | null
  goal: 'lose' | 'maintain' | 'gain' | string | null
  level: string | null
  schedule: string | null
  ptId: number | null
}

export function ProfilePage() {
  const { user } = useAuth()

  const profileQuery = useQuery({
    queryKey: ['user-profile', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data } = await api.get<UserProfile>('/users/profile')
      return data
    },
  })

  const statsQuery = useQuery({
    queryKey: ['workout-stats', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data } = await api.get<WorkoutStats>('/workouts/stats')
      return data
    },
  })

  const bodyLogsQuery = useQuery({
    queryKey: ['body-logs', user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data } = await api.get<BodyLogResponse>('/users/body-logs', { params: { limit: 90 } })
      return data
    },
  })

  const stats = statsQuery.data
  const statsError = statsQuery.error ? getApiErrorMessage(statsQuery.error) : null
  const profile = profileQuery.data
  const profileError = profileQuery.error ? getApiErrorMessage(profileQuery.error) : null
  const bodyLogs = bodyLogsQuery.data
  const latestLog = bodyLogs?.data?.[0]
  const currentWeight = latestLog?.weight ?? profile?.weight ?? user?.weight ?? null
  const displayGoal = getGoalLabel(profile?.goal ?? user?.goal ?? null)
  const profileHighlights = [
    { label: 'Mục tiêu', value: displayGoal },
    { label: 'Kinh nghiệm', value: profile?.level || 'Chưa cập nhật' },
    { label: 'Khung giờ tập', value: profile?.schedule || 'Chưa cập nhật' },
    { label: 'Huấn luyện', value: profile?.ptId ? 'Có PT đồng hành' : 'Tự tập' },
  ]
  const bioSignal = buildBioSignal(profile)

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <GlassSection>
        <div className="flex flex-col items-center text-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border border-pink-200 bg-pink-50 text-[var(--accent-cyan)]">
            <UserRound className="h-10 w-10" />
          </div>
          <h2 className="mt-5 text-3xl font-bold">{profile?.name ?? user?.name ?? 'Người dùng Formos'}</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{profile?.email ?? user?.email ?? '--'}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {displayGoal && (
              <span className="inline-flex rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-emerald-200">
                {displayGoal}
              </span>
            )}
            {!profile?.ptId ? (
              <span className="inline-flex rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-fuchsia-200">
                Tự tập
              </span>
            ) : (
              <span className="inline-flex rounded-full border border-pink-200 bg-pink-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-700">
                Có PT
              </span>
            )}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4">
          <StatCard icon={Trophy} label="Tổng buổi tập" value={stats ? String(stats.totalWorkouts) : '--'} />
          <StatCard icon={Timer} label="Tổng giờ tập" value={stats ? `${Math.round(stats.totalDuration / 60)}h` : '--'} />
          <StatCard icon={Flame} label="Streak hiện tại" value={stats ? `${stats.streak} ngày` : '--'} />
          <StatCard icon={Activity} label="Tuần này" value={stats ? `${stats.weeklyCount} buổi` : '--'} />
        </div>

        {statsQuery.isLoading ? <StateCard>Đang tải thống kê...</StateCard> : null}
        {statsError ? <p className="mt-4 text-sm text-rose-200">{statsError}</p> : null}
        {profileQuery.isLoading ? <StateCard>Đang tải hồ sơ...</StateCard> : null}
        {profileError ? <p className="mt-4 text-sm text-rose-200">{profileError}</p> : null}

        <div className="mt-8">
          <Eyebrow>Mục tiêu</Eyebrow>
          <div className="mt-4">
            <GoalProgress
              goal={displayGoal}
              currentWeight={currentWeight}
            />
          </div>
        </div>

        <div className="mt-8">
          <Eyebrow>Biểu đồ cân nặng</Eyebrow>
          <div className="mt-4 flex justify-center">
            <WeightChart
              data={bodyLogs?.data ?? []}
            />
          </div>
          {bodyLogsQuery.isLoading ? (
            <p className="mt-2 text-center text-[10px] text-[var(--text-muted)]">Đang tải...</p>
          ) : null}
        </div>
      </GlassSection>

      <div className="space-y-6">
        <GlassSection>
          <Eyebrow>Thông tin cá nhân</Eyebrow>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {profileHighlights.map((item) => (
              <InfoCard key={item.label} label={item.label} value={item.value} />
            ))}
            {profile?.height ? <InfoCard label="Chiều cao" value={`${profile.height}cm`} /> : null}
            {profile?.weight ? <InfoCard label="Cân nặng" value={`${profile.weight}kg`} /> : null}
          </div>
          <div className="mt-6 rounded-[28px] border border-white/8 bg-white/4 p-5">
            <p className="text-sm font-semibold">Tín hiệu sinh học</p>
            <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">{bioSignal}</p>
          </div>
        </GlassSection>

        {stats && stats.workoutDates.length > 0 ? (
          <GlassSection>
            <Eyebrow>Lịch tập 12 tuần</Eyebrow>
            <div className="mt-5">
              <CalendarHeatmap workoutDates={stats.workoutDates} />
            </div>
          </GlassSection>
        ) : null}

        {stats && stats.personalRecords.length > 0 ? (
          <GlassSection>
            <Eyebrow>Personal Records</Eyebrow>
            <div className="mt-5">
              <PersonalRecords records={stats.personalRecords} />
            </div>
          </GlassSection>
        ) : null}
      </div>
    </div>
  )
}

function getGoalLabel(goal: UserProfile['goal']) {
  switch (goal) {
    case 'lose':
      return 'Giảm cân'
    case 'maintain':
      return 'Giữ cân'
    case 'gain':
      return 'Tăng cân'
    default:
      return goal ?? 'Chưa cập nhật'
  }
}

function buildBioSignal(profile: UserProfile | undefined) {
  if (!profile) {
    return 'Đang đồng bộ hồ sơ cơ thể để tạo nhận định phù hợp hơn.'
  }

  const goal = getGoalLabel(profile.goal)
  const level = profile.level || 'nền tảng hiện tại'
  const schedule = profile.schedule || 'khung giờ tập chưa cập nhật'

  return `Mục tiêu hiện tại là ${goal.toLowerCase()}, mức độ ${level.toLowerCase()}, ưu tiên duy trì nhịp tập theo ${schedule.toLowerCase()} và tiếp tục log dữ liệu đều để hệ thống tinh chỉnh chuẩn hơn.`
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Trophy; label: string; value: string }) {
  return (
    <div className="rounded-[22px] border border-white/6 bg-[var(--surface-2)] p-4 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-pink-200 bg-pink-50 text-[var(--accent-cyan)]">
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-2xl font-black text-[var(--accent-cyan)]">{value}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">{label}</p>
    </div>
  )
}
