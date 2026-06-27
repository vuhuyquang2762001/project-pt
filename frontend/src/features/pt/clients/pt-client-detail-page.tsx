import { useQuery } from '@tanstack/react-query'
import { Flame, Target, UtensilsCrossed } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Eyebrow, ErrorState, GlassSection, InfoCard, MetricCard, StateCard } from '@/features/shared/page-kit'
import { useStudentPageData } from '@/features/student/use-student-page-data'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { type PTClientDetailResponse } from './types'

export function PTClientDetailPage() {
  const { id } = useParams()
  const viewData = useStudentPageData()
  const clientId = Number(id)
  const detailQuery = useQuery({
    queryKey: ['pt-client-detail', clientId],
    enabled: Number.isFinite(clientId),
    queryFn: async () => {
      const { data } = await api.get<PTClientDetailResponse>(`/pt/clients/${clientId}`)
      return data
    },
  })

  const detail = detailQuery.data
  const title = detail?.client.name ? `Telemetry cua ${detail.client.name}` : `${viewData.ptDetail.telemetryTitle} #${id}`
  const metrics = detail
    ? [
        { label: 'Ky luat', value: String(detail.stats.disciplineScore), note: 'Diem moi nhat', accent: 'cyan' as const },
        { label: 'Buoi tap', value: String(detail.stats.workoutsThisWeek), note: 'Hoan thanh tuan nay', accent: 'pink' as const },
        { label: 'Calo TB', value: `${detail.stats.avgCalories.toLocaleString('en-US')}`, note: 'Trung binh 5 bua gan nhat', accent: 'green' as const },
      ]
    : viewData.ptDetail.metrics

  const coachView = detail
    ? [
        { label: 'Email hoc vien', value: detail.client.email },
        { label: 'Muc tieu hien tai', value: detail.client.goal ?? viewData.student.goal },
        { label: 'Trinh do / khung gio', value: `${detail.client.level ?? viewData.student.level} / ${detail.client.schedule ?? viewData.student.schedule}` },
        { label: 'The trang & chuoi', value: `${detail.client.weight ? `${detail.client.weight}kg` : viewData.student.currentWeight} • ${detail.stats.streak} ngay lien tuc` },
      ]
    : viewData.ptDetail.coachView

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <GlassSection>
        <Eyebrow>Chi tiet hoc vien PT</Eyebrow>
        {detailQuery.isLoading ? <div className="mt-4"><StateCard>Dang tai chi tiet hoc vien...</StateCard></div> : null}
        {detailQuery.isError ? <div className="mt-4"><ErrorState>{getApiErrorMessage(detailQuery.error)}</ErrorState></div> : null}
        <h2 className="mt-4 text-4xl font-extrabold tracking-tight">{title}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <MetricCard icon={Flame} label={metrics[0].label} value={metrics[0].value} note={metrics[0].note} accent={metrics[0].accent} />
          <MetricCard icon={Target} label={metrics[1].label} value={metrics[1].value} note={metrics[1].note} accent={metrics[1].accent} />
          <MetricCard icon={UtensilsCrossed} label={metrics[2].label} value={metrics[2].value} note={metrics[2].note} accent={metrics[2].accent} />
        </div>
      </GlassSection>

      <GlassSection>
        <Eyebrow className="text-[var(--accent-green)]">Goc nhin huan luyen vien</Eyebrow>
        <div className="mt-5 space-y-3">
          {coachView.map((item) => (
            <InfoCard key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      </GlassSection>
    </div>
  )
}
