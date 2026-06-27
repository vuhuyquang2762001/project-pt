import { type ReactNode } from 'react'
import { BadgeCheck, ChevronRight, Upload, type LucideIcon } from 'lucide-react'

export function GlassSection({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`glass-card rounded-[32px] p-6 md:p-8 ${className}`}>{children}</section>
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-cyan)] ${className}`}>{children}</p>
}

export function MetricCard({ icon: Icon, label, value, note, accent = 'cyan' }: { icon: LucideIcon; label: string; value: string; note: string; accent?: 'cyan' | 'pink' | 'green' }) {
  const accentMap = {
    cyan: 'bg-cyan-300/10 text-cyan-200 border-cyan-300/18',
    pink: 'bg-fuchsia-400/10 text-fuchsia-200 border-fuchsia-300/18',
    green: 'bg-emerald-400/10 text-emerald-200 border-emerald-300/18',
  }

  return (
    <div className="rounded-[28px] border border-white/8 bg-white/4 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--text-secondary)]">{label}</p>
          <p className="mt-3 text-3xl font-bold">{value}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{note}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${accentMap[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export function CircleGauge({ value, label, accent, icon }: { value: string; label: string; accent: 'cyan' | 'pink'; icon: ReactNode }) {
  const ringClass = accent === 'cyan' ? 'border-cyan-300/35 text-cyan-200' : 'border-fuchsia-300/35 text-fuchsia-200'

  return (
    <div className={`flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 ${ringClass} bg-white/4 text-center shadow-[0_0_30px_rgba(34,211,238,0.08)]`}>
      <div className="mb-3">{icon}</div>
      <p className="text-3xl font-bold">{value}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">{label}</p>
    </div>
  )
}

export function PhotoPlaceholder({ title }: { title: string }) {
  return (
    <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-[28px] border border-white/8 bg-gradient-to-b from-white/8 to-white/3">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.12),transparent_35%),radial-gradient(circle_at_bottom,rgba(244,114,182,0.08),transparent_35%)]" />
      <div className="relative z-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
          <Upload className="h-6 w-6" />
        </div>
        <p className="mt-4 text-sm font-semibold uppercase tracking-[0.24em] text-[var(--text-secondary)]">{title}</p>
      </div>
    </div>
  )
}

export function MealMacroStat({ label, value, accent, bordered = false }: { label: string; value: string; accent: string; bordered?: boolean }) {
  return (
    <div className={bordered ? 'border-x border-white/8 px-2' : 'px-2'}>
      <p className={`text-2xl font-bold ${accent}`}>{value}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
    </div>
  )
}

export function MealNutrientMini({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  return (
    <div className={compact ? 'rounded-2xl border border-white/8 bg-white/4 px-3 py-3 text-center' : 'text-right'}>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{value}</p>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
    </div>
  )
}

export function AchievementCard({ title, note }: { title: string; note: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/4 p-4">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-2 text-emerald-200">
          <BadgeCheck className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{note}</p>
        </div>
      </div>
    </div>
  )
}

export function SettingRow({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-start gap-4 rounded-[24px] border border-white/8 bg-white/4 p-5">
      <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-200">{icon}</div>
      <div>
        <p className="text-base font-semibold">{title}</p>
        <p className="mt-2 text-sm leading-7 text-[var(--text-secondary)]">{detail}</p>
      </div>
    </div>
  )
}

export function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
      <p className="mt-3 text-base font-semibold text-[var(--text-primary)]">{value}</p>
    </div>
  )
}

export function StateCard({ children }: { children: ReactNode }) {
  return <div className="rounded-[24px] border border-dashed border-white/12 bg-white/4 px-5 py-6 text-sm text-[var(--text-secondary)]">{children}</div>
}

export function ErrorState({ children }: { children: ReactNode }) {
  return <div className="rounded-[24px] border border-rose-300/20 bg-rose-400/10 px-5 py-6 text-sm text-rose-200">{children}</div>
}

export function InsightListCard({ title, meta, icon, accent = 'primary' }: { title: string; meta: string; icon: ReactNode; accent?: 'primary' | 'secondary' }) {
  return (
    <button className="flex w-full items-center gap-4 text-left transition group">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${accent === 'secondary' ? 'border-fuchsia-300/20 bg-[var(--surface-2)] group-hover:border-fuchsia-300/50' : 'border-white/5 bg-[var(--surface-2)] group-hover:border-cyan-300/50'}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]">{meta}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
    </button>
  )
}
