import { memo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { type PTClient } from './types'
import { getClientAvatar, getClientStatusLabel, getClientStatusTone, getClientWeight } from './utils'

type PTClientCardProps = {
  client: PTClient
  isFocused: boolean
  onFocusClient: (client: PTClient) => void
  onRemoveClient: (client: PTClient) => void | Promise<void>
}

export const PTClientCard = memo(function PTClientCard({ client, isFocused, onFocusClient, onRemoveClient }: PTClientCardProps) {
  const focusStudent = useCallback(() => {
    onFocusClient(client)
  }, [client, onFocusClient])

  const removeStudent = useCallback(() => {
    void onRemoveClient(client)
  }, [client, onRemoveClient])

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={focusStudent}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') {
          return
        }

        event.preventDefault()
        focusStudent()
      }}
      className={`glass-card cursor-pointer rounded-[26px] p-5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300/60 ${isFocused ? 'border-pink-300 bg-pink-50/70 ring-1 ring-pink-200' : 'hover:border-pink-200 hover:bg-white/80'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={focusStudent} className="flex min-w-0 items-start gap-4 text-left">
          <img alt={client.client.name} className={`h-14 w-14 rounded-full object-cover transition ${isFocused ? 'grayscale-0 opacity-100' : 'grayscale opacity-70 hover:grayscale-0 hover:opacity-100'}`} src={getClientAvatar(client)} />
          <div className="min-w-0">
            <h3 className={`truncate text-xl font-bold ${isFocused ? 'text-[var(--accent-cyan)]' : 'text-[var(--text-primary)]'}`}>{client.client.name}</h3>
            <p className={`mt-1 text-[10px] font-bold uppercase tracking-[0.22em] ${getClientStatusTone(client)}`}>{getClientStatusLabel(client, isFocused)}</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {isFocused ? <Star className="h-4 w-4 text-[var(--accent-cyan)]" /> : null}
          <Link to={`/clients/${client.client.id}/report`} onClick={focusStudent} className="rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-fuchsia-200 transition hover:bg-fuchsia-400/18">
            Báo cáo
          </Link>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <PTClientMetric label="Cân nặng" value={getClientWeight(client)} />
        <PTClientMetric label="Tuân thủ" value={`${client.disciplineScore}%`} />
        <PTClientMetric label="Chuỗi" value={`${client.streak} ngày`} />
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex -space-x-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-pink-200 bg-pink-100 text-[10px]">🔥</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-fuchsia-300/40 bg-fuchsia-400/14 text-[10px]">💪</span>
        </div>

          <span className="text-xs font-semibold text-[var(--text-secondary)]">Đang chọn</span>
        
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-white/8 pt-4">
        <Link to={`/clients/${client.client.id}`} onClick={focusStudent} className="rounded-xl border border-pink-200 bg-pink-100 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-700 transition hover:bg-pink-200/70">
          Chi tiết
        </Link>
        <button className="rounded-xl border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-secondary)] transition hover:text-white">
          Sửa
        </button>
        <button
          type="button"
          onClick={removeStudent}
          className="rounded-xl border border-rose-300/18 bg-rose-400/8 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-rose-200 transition hover:bg-rose-400/16"
        >
          Xóa
        </button>
      </div>
    </article>
  )
})

function PTClientMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-[var(--surface-2)] p-3">
      <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">{label}</p>
      <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">{value}</p>
    </div>
  )
}
