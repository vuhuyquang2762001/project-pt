import { useQuery } from '@tanstack/react-query'
import { Droplets, Flame, MoonStar, TrendingUp } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { Eyebrow, ErrorState, GlassSection, MetricCard, StateCard } from '@/features/shared/page-kit'
import { useStudentPageData } from '@/features/student/use-student-page-data'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/api-error'
import { type PTClientReportResponse } from './types'

export function PTClientReportPage() {
  const { id } = useParams()
  const viewData = useStudentPageData()
  const clientId = Number(id)
  const reportQuery = useQuery({
    queryKey: ['pt-client-report', clientId],
    enabled: Number.isFinite(clientId),
    queryFn: async () => {
      const { data } = await api.get<PTClientReportResponse>(`/pt/clients/${clientId}/report`)
      return data
    },
  })

  const report = reportQuery.data
  const reportTitle = report?.clientName ? `Báo cáo tuần của ${report.clientName}` : `${viewData.ptReport.reportTitle} #${id}`
  const reportMetrics = report
    ? [
        { label: 'Biến động điểm', value: report.score.change, note: report.period, accent: 'cyan' as const },
        { label: 'Hoàn thành', value: String(report.summary.workoutsCompleted), note: 'Buổi đã tập', accent: 'pink' as const },
        { label: 'Giấc ngủ', value: `${report.summary.avgSleep}h`, note: 'Trung bình 7 ngày', accent: 'green' as const },
        { label: 'Nước', value: report.summary.avgWater > 0 ? `${report.summary.avgWater}L` : viewData.ptReport.metrics[3].value, note: 'Trung bình 7 ngày', accent: 'cyan' as const },
      ]
    : viewData.ptReport.metrics

  const insights = report?.insights.length ? report.insights.map((item) => item.message) : viewData.ptReport.insights

  return (
    <div className="space-y-6">
      <GlassSection>
        <Eyebrow>Báo cáo tuần</Eyebrow>
        {reportQuery.isLoading ? <div className="mt-4"><StateCard>Đang tải báo cáo học viên...</StateCard></div> : null}
        {reportQuery.isError ? <div className="mt-4"><ErrorState>{getApiErrorMessage(reportQuery.error)}</ErrorState></div> : null}
        <h2 className="mt-4 text-4xl font-extrabold tracking-tight">{reportTitle}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-4">
          <MetricCard icon={TrendingUp} label={reportMetrics[0].label} value={reportMetrics[0].value} note={reportMetrics[0].note} accent={reportMetrics[0].accent} />
          <MetricCard icon={Flame} label={reportMetrics[1].label} value={reportMetrics[1].value} note={reportMetrics[1].note} accent={reportMetrics[1].accent} />
          <MetricCard icon={MoonStar} label={reportMetrics[2].label} value={reportMetrics[2].value} note={reportMetrics[2].note} accent={reportMetrics[2].accent} />
          <MetricCard icon={Droplets} label={reportMetrics[3].label} value={reportMetrics[3].value} note={reportMetrics[3].note} accent={reportMetrics[3].accent} />
        </div>
      </GlassSection>

      <GlassSection>
        <Eyebrow className="text-[var(--accent-pink)]">Nhận định</Eyebrow>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {insights.map((item) => (
            <div key={item} className="rounded-[24px] border border-white/8 bg-white/4 p-5 text-sm leading-7 text-[var(--text-secondary)]">{item}</div>
          ))}
        </div>
      </GlassSection>
    </div>
  )
}
