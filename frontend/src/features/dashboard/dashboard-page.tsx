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

  const selectedStudentName = isPtView ? activeStudent?.name ?? 'Chua chon hoc vien' : 'Hom nay'

  const dashboardStats = useMemo(() => {
    const data = dashboardResponse

    if (!isPtView) {
      return [
        { label: 'Ky luat', value: String(data?.discipline.score ?? 0), note: `${selectedStudentName}`, accent: 'cyan' as const },
        { label: 'Nuoc uong', value: `${((data?.todayWater.amount ?? 0) / 1000).toFixed(1)}L`, note: 'Hom nay', accent: 'pink' as const },
        { label: 'Giac ngu', value: `${data?.todaySleep?.hours ?? 0}h`, note: 'Phuc hoi hien tai', accent: 'green' as const },
        { label: 'Calo', value: `${(data?.todayCalories.consumed ?? 0).toLocaleString('en-US')}`, note: 'Da nap hom nay', accent: 'cyan' as const },
      ]
    }

    return [
      { label: 'Ky luat', value: String(data?.discipline.score ?? 0), note: `${selectedStudentName} hom nay`, accent: 'cyan' as const },
      { label: 'Nuoc uong', value: `${((data?.todayWater.amount ?? 0) / 1000).toFixed(1)}L`, note: 'Hom nay', accent: 'pink' as const },
      { label: 'Giac ngu', value: `${data?.todaySleep?.hours ?? 0}h`, note: 'Phuc hoi hien tai', accent: 'green' as const },
      { label: 'Calo', value: `${(data?.todayCalories.consumed ?? 0).toLocaleString('en-US')}`, note: 'Da nap hom nay', accent: 'cyan' as const },
    ]
  }, [isPtView, dashboardResponse, selectedStudentName])

  const reportInsights = useMemo(() => {
    const apiInsights = dashboardResponse?.insights.map((item) => item.message) ?? []

    if (apiInsights.length > 0) {
      return apiInsights
    }

    if (isPtView) {
      return hasFocusedStudent
        ? ['Chua co nhan dinh AI tu du lieu that cho hoc vien nay.']
        : ['Chon hoc vien o man HOC VIEN de tai dashboard thuc te.']
    }

    return ['Chua co nhan dinh AI tu du lieu that.']
  }, [hasFocusedStudent, isPtView, dashboardResponse?.insights])

  const forecastWeeks = dashboardResponse?.forecastWeeks ?? '0 tuần'

  const workoutDays = dashboardResponse?.workoutDays ?? []
  const challengeCards = dashboardResponse?.challengeCards ?? []

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <GlassSection>
          <Eyebrow>Tong quan</Eyebrow>
          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[Flame, Droplets, MoonStar, Zap].map((Icon, index) => {
              const stat = dashboardStats[index]

              return <MetricCard key={stat.label} icon={Icon} label={stat.label} value={stat.value} note={stat.note} accent={stat.accent} />
            })}
          </div>
        </GlassSection>

        <GlassSection>
          <Eyebrow className="text-[var(--accent-pink)]">Bao cao AI tuan</Eyebrow>
          <div className="mt-5 space-y-4">
            <div className="rounded-[28px] border border-white/8 bg-white/4 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">Moc dich hinh the du kien</p>
                  <p className="mt-2 text-3xl font-bold text-[var(--accent-cyan)]">{forecastWeeks}</p>
                </div>
                <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-200">
                  <Rocket className="h-5 w-5" />
                </div>
              </div>
            </div>
            {isLoading && hasFocusedStudent ? <StateCard>Dang tai dashboard...</StateCard> : null}
            {!hasFocusedStudent && isPtView ? <StateCard>Chua co hoc vien duoc chon. Hay vao man Hoc vien va chon 1 hoc vien de xem dashboard that.</StateCard> : null}
            {reportInsights.map((item) => (
              <div key={item} className="rounded-[24px] border border-white/8 bg-slate-950/35 px-4 py-4 text-sm leading-6 text-[var(--text-secondary)]">{item}</div>
            ))}
          </div>
        </GlassSection>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <GlassSection>
          <Eyebrow className="text-[var(--accent-green)]">Lich chia buoi tap</Eyebrow>
          {!hasFocusedStudent && isPtView ? <div className="mt-6"><StateCard>Chua co lich buoi tap vi PT chua chon hoc vien.</StateCard></div> : null}
          {hasFocusedStudent && workoutDays.length === 0 ? <div className="mt-6"><StateCard>Chua co buoi tap nao trong tuan nay.</StateCard></div> : null}
          {hasFocusedStudent && workoutDays.length > 0 ? <div className="mt-6 grid gap-4 md:grid-cols-2">
            {workoutDays.map((session) => (
              <div key={`${session.day}-${session.title}`} className="rounded-[28px] border border-white/8 bg-white/4 p-5">
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">{session.day}</span>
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
            <Eyebrow className="text-[var(--accent-pink)]">Thu thach</Eyebrow>
            {!hasFocusedStudent && isPtView ? <div className="mt-5"><StateCard>Chua co thu thach duoc gan vi chua chon hoc vien.</StateCard></div> : null}
            {hasFocusedStudent && challengeCards.length === 0 ? <div className="mt-5"><StateCard>Chua co du lieu de tao thu thach.</StateCard></div> : null}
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
