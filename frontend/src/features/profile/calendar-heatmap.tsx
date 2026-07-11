import { useMemo } from 'react'

const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const DAYS = 84

type Props = {
  workoutDates: string[]
}

type HeatmapCell = {
  date: string
  day: number
  workout: boolean
}

export function CalendarHeatmap({ workoutDates }: Props) {
  const set = useMemo(() => new Set(workoutDates), [workoutDates])

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const cells = Array.from({ length: DAYS }, (_, i) => {
      const d = new Date(today)
      d.setDate(d.getDate() - (DAYS - 1 - i))
      const dateStr = d.toISOString().split('T')[0]
      return { date: dateStr, day: d.getDay(), workout: set.has(dateStr) }
    })

    const weeks: HeatmapCell[][] = []
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7))
    }

    const monthLabels: { label: string; weekIndex: number }[] = []
    for (let w = 0; w < weeks.length; w++) {
      const first = weeks[w][0]
      if (first && Number(first.date.slice(8, 10)) <= 7) {
        const viMonth = new Date(first.date + 'T00:00:00').toLocaleDateString('vi-VN', { month: 'short' })
        monthLabels.push({ label: viMonth, weekIndex: w })
      }
    }

    return { weeks, monthLabels }
  }, [set])

  return (
    <div className="flex gap-1.5">
      <div className="flex flex-col gap-[3px] pt-5">
        {DAY_LABELS.map((l) => (
          <span key={l} className="h-[10px] text-[8px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)] leading-[10px]">
            {l}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1 overflow-x-auto">
        <div className="flex gap-[3px] pl-0 text-[8px] font-semibold uppercase tracking-[0.1em] text-[var(--text-muted)]">
          {monthLabels.map((m, i) => (
            <span key={m.label} style={{ marginRight: i < monthLabels.length - 1 ? `${(monthLabels[i + 1].weekIndex - m.weekIndex) * 13 - 3}px` : undefined }}>
              {m.label}
            </span>
          ))}
        </div>
        <div className="mt-1 flex gap-[3px]">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {week.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.date}${cell.workout ? ' - Đã tập' : ''}`}
                  className={`h-[10px] w-[10px] rounded-[2px] ${
                    cell.workout ? 'bg-emerald-400' : 'bg-white/6'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
