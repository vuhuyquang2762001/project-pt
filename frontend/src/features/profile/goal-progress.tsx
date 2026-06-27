import { Target } from 'lucide-react'

type Props = {
  goal: string | null
  currentWeight: number | null
  targetWeight?: number | null
}

function parseTarget(text: string): number | null {
  const m = text.match(/(?:xuống|đạt|còn|về|mục tiêu\s*[:：]?\s*)\s*(\d+(?:[.,]\d+)?)\s*k/i)
  if (m) return Number(m[1].replace(',', '.'))
  return null
}

export function GoalProgress({ goal, currentWeight, targetWeight }: Props) {
  const resolvedTarget = targetWeight ?? (goal ? parseTarget(goal) : null)
  const cw = currentWeight

  if (!goal) {
    return <p className="text-xs text-[var(--text-muted)]">Chưa có mục tiêu.</p>
  }

  let pct: number | null = null
  let remaining: string | null = null

  if (cw != null && resolvedTarget != null && cw !== resolvedTarget) {
    const diff = Math.abs(cw - resolvedTarget)
    remaining = `${diff.toFixed(1)}kg`
    if (goal.toLowerCase().includes('giảm') || resolvedTarget < cw) {
      pct = Math.min(100, Math.max(0, ((cw - resolvedTarget) / cw) * 100))
    } else if (goal.toLowerCase().includes('tăng') || resolvedTarget > cw) {
      pct = Math.min(100, Math.max(0, ((resolvedTarget - cw) / cw) * 100))
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">{goal}</p>
            {cw != null && (
              <p className="text-[9px] uppercase tracking-[0.15em] text-[var(--text-muted)]">
                Hiện tại: <span className="font-bold text-white">{cw}kg</span>
              </p>
            )}
          </div>
        </div>
        {resolvedTarget != null && (
          <div className="text-right">
            <p className="text-sm font-bold text-fuchsia-300">{resolvedTarget}kg</p>
            <p className="text-[9px] uppercase tracking-[0.15em] text-[var(--text-muted)]">Mục tiêu</p>
          </div>
        )}
      </div>

      {resolvedTarget != null && cw != null && pct != null && remaining != null && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
            <span>{cw}kg</span>
            <span className="font-semibold text-fuchsia-300">{pct.toFixed(0)}%</span>
            <span>{resolvedTarget}kg</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-white/6 bg-white/4">
            <div
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-cyan-400 transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-1 text-[9px] text-[var(--text-muted)]">Còn {remaining} nữa</p>
        </div>
      )}
    </div>
  )
}
