import { useMemo } from 'react'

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

type Props = {
  data: BodyLogEntry[]
  targetWeight?: number | null
}

const W = 280
const H = 120
const PAD = { top: 10, right: 10, bottom: 20, left: 32 }

export function WeightChart({ data, targetWeight }: Props) {
  const chart = useMemo(() => {
    if (data.length < 2) return null

    const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date))
    const values = sorted.map((d) => d.weight)
    const min = Math.floor(Math.min(...values) - 1)
    const max = Math.ceil(Math.max(...values) + 1)
    const range = max - min || 1

    const xStep = (W - PAD.left - PAD.right) / (sorted.length - 1)
    const points = sorted.map((d, i) => ({
      x: PAD.left + i * xStep,
      y: PAD.top + (max - d.weight) / range * (H - PAD.top - PAD.bottom),
    }))

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('')

    const yTicks = [min, (min + max) / 2, max].map((v) => ({
      value: Math.round(v * 10) / 10,
      y: PAD.top + (max - v) / range * (H - PAD.top - PAD.bottom),
    }))

    let targetY: number | null = null
    if (targetWeight != null && targetWeight >= min && targetWeight <= max) {
      targetY = PAD.top + (max - targetWeight) / range * (H - PAD.top - PAD.bottom)
    }

    return { sorted, points, linePath, yTicks, targetY, range, min, max }
  }, [data, targetWeight])

  if (!chart) {
    return (
      <p className="text-xs text-[var(--text-muted)]">Cần ít nhất 2 lần ghi cân để vẽ biểu đồ.</p>
    )
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[300px]" xmlns="http://www.w3.org/2000/svg">
      {chart.yTicks.map((t) => (
        <g key={t.value}>
          <line x1={PAD.left} y1={t.y} x2={W - PAD.right} y2={t.y} stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
          <text x={PAD.left - 4} y={t.y + 3} textAnchor="end" fill="var(--text-muted)" fontSize={8}>
            {t.value}
          </text>
        </g>
      ))}

      {chart.targetY != null && (
        <line
          x1={PAD.left} y1={chart.targetY} x2={W - PAD.right} y2={chart.targetY}
          stroke="var(--color-rose-400, #fb7185)" strokeWidth={1.5} strokeDasharray="4 3"
        />
      )}

      <path d={chart.linePath} fill="none" stroke="var(--color-cyan-400, #22d3ee)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

      {chart.points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="var(--color-cyan-400, #22d3ee)" />
      ))}

      <text x={PAD.left} y={H - 2} fill="var(--text-muted)" fontSize={7}>
        {chart.sorted[0].date.slice(5)}
      </text>
      <text x={W - PAD.right} y={H - 2} textAnchor="end" fill="var(--text-muted)" fontSize={7}>
        {chart.sorted[chart.sorted.length - 1].date.slice(5)}
      </text>
    </svg>
  )
}
