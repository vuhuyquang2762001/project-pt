import { Dumbbell, Weight } from 'lucide-react'

type Record = {
  name: string
  maxWeight: number
  reps: number
  date: string
}

type Props = {
  records: Record[]
}

const GROUP_MAP: Record<string, string> = {
  squat: 'Squat',
  bench: 'Bench',
  deadlift: 'Deadlift',
  dead: 'Deadlift',
  press: 'Overhead Press',
  row: 'Row',
  pull: 'Pull-up',
  curl: 'Curl',
  extension: 'Extension',
  lunge: 'Lunge',
  hip: 'Hip Thrust',
  leg: 'Leg',
  calf: 'Calf',
}

function groupName(name: string) {
  const lower = name.toLowerCase()
  for (const [key, label] of Object.entries(GROUP_MAP)) {
    if (lower.includes(key)) return label
  }
  return name
}

export function PersonalRecords({ records }: Props) {
  if (records.length === 0) {
    return <p className="text-xs text-[var(--text-muted)]">Chưa có thành tích nào.</p>
  }

  const groups = new Map<string, { name: string; maxWeight: number; reps: number; date: string }>()
  for (const r of records) {
    const key = groupName(r.name)
    const existing = groups.get(key)
    if (!existing || r.maxWeight > existing.maxWeight) {
      groups.set(key, r)
    }
  }

  const sorted = [...groups.values()].sort((a, b) => b.maxWeight - a.maxWeight)

  return (
    <div className="space-y-2">
      {sorted.slice(0, 8).map((pr) => (
        <div key={pr.name} className="flex items-center justify-between rounded-[16px] border border-white/6 bg-[var(--surface-2)] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-400/10 text-amber-200">
              <Weight className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold">{pr.name}</p>
              <p className="text-[9px] uppercase tracking-[0.15em] text-[var(--text-muted)]">{pr.date}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-base font-black text-amber-300">{pr.maxWeight}kg</p>
            <p className="text-[9px] uppercase tracking-[0.15em] text-[var(--text-muted)]">{pr.reps} reps</p>
          </div>
        </div>
      ))}
    </div>
  )
}
