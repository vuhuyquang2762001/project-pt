import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Droplets, Flame, MoonStar, Rocket, Zap } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { Eyebrow, GlassSection, MetricCard, StateCard } from '@/features/shared/page-kit'
import { api } from '@/lib/api'

type WorkoutDay = {
  day: string
  title: string
  duration: string
  tag: string
}

type ChallengeCard = {
  title: string
  note: string
}

type DashboardResponse = {
  discipline: {
    score: number
  }
  todayCalories: {
    consumed: number
  }
  todayWater: {
    amount: number
  }
  todaySleep: {
    hours: number
  } | null
  insights: Array<{
    type: string
    message: string
  }>
  workoutDays: WorkoutDay[]
  challengeCards: ChallengeCard[]
  forecastWeeks: string
}

export function DashboardPage() {
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()
  const isPtView = user?.role === 'pt'
  const hasFocusedStudent = !isPtView || activeStudent !== null

  const ptDashboardQuery = useQuery({
    queryKey: ['pt-client-dashboard', activeStudent?.clientId],
    enabled: isPtView && activeStudent !== null,
    queryFn: async () => {
      const { data } = await api.get<DashboardResponse>(`/pt/clients/${activeStudent?.clientId}/dashboard`)
      return data
    },
  })

  const studentDashboardQuery = useQuery({
    queryKey: ['student-dashboard'],
    enabled: !isPtView,
    queryFn: async () => {
      const { data } = await api.get<DashboardResponse>('/dashboard')
      return data
    },
  })

  const dashboardResponse = isPtView ? ptDashboardQuery.data : studentDashboardQuery.data
  const isLoading = isPtView ? ptDashboardQuery.isLoading : studentDashboardQuery.isLoading

  const selectedStudentName = isPtView ? activeStudent?.name ?? 'Chưa chọn học viên' : 'Hôm nay'

  const dashboardStats = useMemo(() => {
    const data = dashboardResponse

    if (!isPtView) {
      return [
        { label: 'Kỷ luật', value: String(data?.discipline.score ?? 0), note: `${selectedStudentName}`, accent: 'cyan' as const },
        { label: 'Nước uống', value: `${((data?.todayWater.amount ?? 0) / 1000).toFixed(1)}L`, note: 'Hôm nay', accent: 'pink' as const },
        { label: 'Giấc ngủ', value: `${data?.todaySleep?.hours ?? 0}h`, note: 'Phục hồi hiện tại', accent: 'green' as const },
        { label: 'Calo', value: `${(data?.todayCalories.consumed ?? 0).toLocaleString('en-US')}`, note: 'Đã nạp hôm nay', accent: 'cyan' as const },
      ]
    }

    return [
      { label: 'Kỷ luật', value: String(data?.discipline.score ?? 0), note: `${selectedStudentName} hôm nay`, accent: 'cyan' as const },
      { label: 'Nước uống', value: `${((data?.todayWater.amount ?? 0) / 1000).toFixed(1)}L`, note: 'Hôm nay', accent: 'pink' as const },
      { label: 'Giấc ngủ', value: `${data?.todaySleep?.hours ?? 0}h`, note: 'Phục hồi hiện tại', accent: 'green' as const },
      { label: 'Calo', value: `${(data?.todayCalories.consumed ?? 0).toLocaleString('en-US')}`, note: 'Đã nạp hôm nay', accent: 'cyan' as const },
    ]
  }, [isPtView, dashboardResponse, selectedStudentName])

  const reportInsights = useMemo(() => {
    const apiInsights = dashboardResponse?.insights.map((item) => item.message) ?? []

    if (apiInsights.length > 0) {
      return apiInsights
    }

    if (isPtView) {
      return hasFocusedStudent
        ? ['Chưa có nhận định AI từ dữ liệu thật cho học viên này.']
        : ['Chọn học viên ở màn HỌC VIÊN để tải dashboard thực tế.']
    }

    return ['Chưa có nhận định AI từ dữ liệu thật.']
  }, [hasFocusedStudent, isPtView, dashboardResponse?.insights])

  const forecastWeeks = dashboardResponse?.forecastWeeks ?? '0 tuần'

  const workoutDays = dashboardResponse?.workoutDays ?? []
  const challengeCards = dashboardResponse?.challengeCards ?? []

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <GlassSection>
          <Eyebrow>Tổng quan</Eyebrow>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[Flame, Droplets, MoonStar, Zap].map((Icon, index) => {
              const stat = dashboardStats[index]

              return <MetricCard key={stat.label} icon={Icon} label={stat.label} value={stat.value} note={stat.note} accent={stat.accent} />
            })}
          </div>
        </GlassSection>

        <GlassSection>
          <Eyebrow className="text-[var(--accent-pink)]">Báo cáo AI tuần</Eyebrow>
          <div className="mt-5 space-y-4">
            <div className="rounded-[28px] border border-white/8 bg-white/4 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">Mốc đích hình thể dự kiến</p>
                  <p className="mt-2 text-3xl font-bold text-[var(--accent-cyan)]">{forecastWeeks}</p>
                </div>
                <div className="rounded-2xl border border-pink-200 bg-pink-50 p-3 text-[var(--accent-cyan)]">
                  <Rocket className="h-5 w-5" />
                </div>
              </div>
            </div>
            {isLoading && hasFocusedStudent ? <StateCard>Đang tải dashboard...</StateCard> : null}
            {!hasFocusedStudent && isPtView ? <StateCard>Chưa có học viên được chọn. Hãy vào màn Học viên và chọn 1 học viên để xem dashboard thật.</StateCard> : null}
            {reportInsights.map((item) => (
              <div key={item} className="rounded-[24px] border border-pink-100 bg-white/80 px-4 py-4 text-sm leading-6 text-[var(--text-secondary)]">{item}</div>
            ))}
          </div>
        </GlassSection>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <GlassSection>
          <Eyebrow className="text-[var(--accent-green)]">Lịch chia buổi tập</Eyebrow>
          {!hasFocusedStudent && isPtView ? <div className="mt-6"><StateCard>Chưa có lịch buổi tập vì PT chưa chọn học viên.</StateCard></div> : null}
          {hasFocusedStudent && workoutDays.length === 0 ? <div className="mt-6"><StateCard>Chưa có buổi tập nào trong tuần này.</StateCard></div> : null}
          {hasFocusedStudent && workoutDays.length > 0 ? <div className="mt-6 grid gap-4 md:grid-cols-2">
            {workoutDays.map((session) => (
              <div key={`${session.day}-${session.title}`} className="rounded-[28px] border border-white/8 bg-white/4 p-5">
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full border border-pink-200 bg-pink-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-pink-700">{session.day}</span>
                  <span className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{session.duration}</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{session.title}</h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{session.tag}</p>
              </div>
            ))}
          </div> : null}
        </GlassSection>

        <div className="space-y-6">
          <GlassSection>
            <Eyebrow className="text-[var(--accent-pink)]">Thử thách</Eyebrow>
            {!hasFocusedStudent && isPtView ? <div className="mt-5"><StateCard>Chưa có thử thách được gán vì chưa chọn học viên.</StateCard></div> : null}
            {hasFocusedStudent && challengeCards.length === 0 ? <div className="mt-5"><StateCard>Chưa có dữ liệu để tạo thử thách.</StateCard></div> : null}
            {hasFocusedStudent && challengeCards.length > 0 ? <div className="mt-5 grid gap-3">
              {challengeCards.map((card) => (
                <div key={card.title} className="rounded-[22px] border border-white/8 bg-white/4 p-4">
                  <p className="text-sm font-semibold">{card.title}</p>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">{card.note}</p>
                </div>
              ))}
            </div> : null}
          </GlassSection>
        </div>
      </section>
    </div>
  )
}
