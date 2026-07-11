import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Filter, Grid2x2, Info, MapPin, MoreVertical, Search, TrendingUp, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { api } from '@/lib/api'
import { PTClientCard } from './pt-client-card'
import { type AddClientResponse, type PTClient } from './types'
import {
  getClientAvatar,
  getClientSyncText,
  getClientWeight,
  getComparisonDotClass,
  getProgressText,
  getProgressTone,
  getTrainingLoadBarClass,
  getTrainingLoadWidth,
  toActiveStudentFocus,
} from './utils'

const addClientSchema = z.object({
  email: z.email(),
})

type AddClientValues = z.infer<typeof addClientSchema>

export function PTClientsPage() {
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)
  const form = useForm<AddClientValues>({
    resolver: zodResolver(addClientSchema),
    defaultValues: { email: '' },
  })
  const queryClient = useQueryClient()
  const { activeClientId, setActiveStudent } = usePTActiveStudent()

  const clientsQuery = useQuery({
    queryKey: ['pt-clients'],
    queryFn: async () => {
      const { data } = await api.get<{ data: PTClient[] }>('/pt/clients')
      return data.data
    },
  })

  const addClientMutation = useMutation({
    mutationFn: async (values: AddClientValues) => {
      const { data } = await api.post<AddClientResponse>('/pt/clients', values)
      return data
    },
    onSuccess: async (response) => {
      form.reset()
      form.clearErrors('root')
      setFeedbackMessage(response.message)
      await queryClient.invalidateQueries({ queryKey: ['pt-clients'] })
    },
    onError: (error) => {
      setFeedbackMessage(null)
      form.setError('root', { message: getErrorMessage(error) })
    },
  })

  const removeClientMutation = useMutation({
    mutationFn: async (clientId: number) => api.delete(`/pt/clients/${clientId}`),
    onSuccess: async (_, clientId) => {
      form.clearErrors('root')
      setFeedbackMessage('Đã gỡ học viên khỏi danh sách PT')

      const currentClients = clientsQuery.data ?? []
      const remainingClients = currentClients.filter((client) => client.client.id !== clientId)

      queryClient.setQueryData<PTClient[]>(['pt-clients'], remainingClients)

      if (activeClientId === clientId) {
        setActiveStudent(remainingClients[0] ? toActiveStudentFocus(remainingClients[0]) : null)
      }

      await queryClient.invalidateQueries({ queryKey: ['pt-clients'] })
    },
    onError: (error) => {
      setFeedbackMessage(null)
      form.setError('root', { message: getErrorMessage(error) })
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    setFeedbackMessage(null)
    await addClientMutation.mutateAsync(values)
  })

  const handleFocusClient = useCallback((client: PTClient) => {
    setActiveStudent(toActiveStudentFocus(client))
  }, [setActiveStudent])

  const handleRemoveClient = useCallback(async (client: PTClient) => {
    const confirmed = window.confirm(`Xóa học viên ${client.client.name} khỏi danh sách PT?`)

    if (!confirmed) {
      return
    }

    await removeClientMutation.mutateAsync(client.client.id)
  }, [removeClientMutation])

  const clients = clientsQuery.data ?? []
  const focusedClient = useMemo(
    () => clients.find((client) => client.client.id === activeClientId) ?? clients[0],
    [activeClientId, clients],
  )
  const hasClients = clients.length > 0

  useEffect(() => {
    if (clients.length === 0) {
      setActiveStudent(null)
      return
    }

    if (!focusedClient) {
      setActiveStudent(toActiveStudentFocus(clients[0]))
      return
    }

    setActiveStudent(toActiveStudentFocus(focusedClient))
  }, [clients, focusedClient, setActiveStudent])

  return (
    <div className="space-y-6 pb-20">
      <section className="glass-card relative overflow-hidden rounded-[30px] p-6 md:p-8">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-pink-200/70 blur-[90px]" />

        {clientsQuery.isLoading ? <StateCard>Đang tải danh sách học viên PT...</StateCard> : null}
        {clientsQuery.isError ? <ErrorState>{getErrorMessage(clientsQuery.error)}</ErrorState> : null}
        {!clientsQuery.isLoading && !clientsQuery.isError && clients.length === 0 ? <StateCard>Chưa có học viên nào. Hãy thêm tài khoản học viên bằng email để tạo mối quan hệ PT đầu tiên.</StateCard> : null}
        {feedbackMessage ? <div className="relative z-10 mt-4"><SuccessState>{feedbackMessage}</SuccessState></div> : null}

        {focusedClient ? (
          <div className="relative z-10 flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-5">
              <div className="relative">
                <img alt={focusedClient.client.name} className="h-16 w-16 rounded-full border-2 border-pink-300 object-cover shadow-[0_0_0_2px_rgba(244,114,182,0.16)]" src={getClientAvatar(focusedClient)} />
                <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--surface-1)] bg-emerald-400 text-slate-950">
                  <Check className="h-3 w-3" />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl font-extrabold tracking-tight text-[var(--accent-cyan)] md:text-4xl">{focusedClient.client.name}</h1>
                  <span className="rounded-full border border-pink-200 bg-pink-100 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-700">Học viên trọng điểm</span>
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                  <MapPin className="h-4 w-4" />
                  Trung tâm hiệu suất Austin | Đồng bộ lần cuối: {getClientSyncText(focusedClient)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
              <StatPill label="Cân nặng hiện tại" value={getClientWeight(focusedClient)} accent="text-[var(--accent-cyan)]" />
              <div className="hidden h-10 w-px bg-white/10 lg:block" />
              <StatPill label="Tuân thủ" value={`${focusedClient.disciplineScore}%`} accent="text-emerald-300" />
              <div className="flex flex-col gap-2">
                <Link to={`/clients/${focusedClient.client.id}`} onClick={() => handleFocusClient(focusedClient)} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-400 to-pink-400 px-5 py-3 text-sm font-bold uppercase tracking-[0.22em] text-white transition hover:brightness-105">
                  <Info className="h-4 w-4" />
                  Sửa giáo án
                </Link>
                <button type="button" className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--text-secondary)] transition hover:text-[var(--accent-cyan)]">
                  <Users className="h-4 w-4" />
                  Chuyển học viên
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex items-center gap-2 rounded-2xl border border-white/8 bg-white/4 px-4 py-3 text-sm text-[var(--text-secondary)]">
          <Filter className="h-4 w-4 text-[var(--accent-cyan)]" />
          <span>
            Đang hiển thị phân tích cho: <strong className="text-[var(--accent-cyan)]">{focusedClient?.client.name ?? 'Chưa chọn trọng tâm'}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!hasClients} className="inline-flex items-center gap-2 rounded-2xl border border-white/8 bg-white/4 px-4 py-3 text-sm transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-50">
            <Filter className="h-4 w-4" />
            Hoạt động gần nhất
          </button>
          <button type="button" disabled={!hasClients} className="inline-flex items-center gap-2 rounded-2xl border border-white/8 bg-white/4 px-4 py-3 text-sm transition hover:bg-white/8 disabled:cursor-not-allowed disabled:opacity-50">
            <Grid2x2 className="h-4 w-4" />
          </button>
        </div>
      </section>

      <section className={`grid grid-cols-1 gap-5 ${hasClients ? 'md:grid-cols-2 xl:grid-cols-3' : 'xl:grid-cols-[1.15fr_0.85fr]'}`}>
        {!hasClients ? (
          <section className="glass-card flex flex-col justify-between rounded-[26px] p-6">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-200 bg-pink-50 text-[var(--accent-cyan)]">
                <Users className="h-7 w-7" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-[var(--text-primary)]">Chưa có học viên trong danh sách</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">Nhập email của tài khoản học viên đã đăng ký. Hệ thống sẽ gửi lời mời, học viên cần chấp nhận để trở thành học viên của bạn.</p>
            </div>

            <div className="mt-6 grid gap-3 text-sm text-[var(--text-secondary)] md:grid-cols-3">
              <InfoCard label="Bước 1" value="PT nhập email học viên" />
              <InfoCard label="Bước 2" value="Hệ thống gửi lời mời cho học viên" />
              <InfoCard label="Bước 3" value="Học viên chấp nhận để liên kết" />
            </div>
          </section>
        ) : null}

        {clients.map((item) => (
          <PTClientCard
            key={item.id}
            client={item}
            isFocused={focusedClient?.client.id === item.client.id}
            onFocusClient={handleFocusClient}
            onRemoveClient={handleRemoveClient}
          />
        ))}

        <section className="glass-card flex flex-col justify-between rounded-[26px] border-dashed border-white/12 p-5">
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-white/20 text-[var(--text-secondary)]">
              <UserPlus className="h-7 w-7" />
            </div>
            <h3 className="mt-5 text-2xl font-bold text-[var(--text-primary)]">Thêm học viên mới</h3>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Mời học viên vào FORMOS bằng email tài khoản học viên.</p>
          </div>

          <form className="mt-6 space-y-3" onSubmit={(event) => void onSubmit(event)}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                {...form.register('email')}
                className="w-full rounded-2xl border border-pink-100 bg-white/80 py-3 pl-11 pr-4 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-pink-400"
                placeholder="student@formos.app"
                type="email"
                autoComplete="email"
              />
            </div>
            <FormError error={getFormError(form.formState.errors.email?.message)} />
            <FormError error={getFormError(form.formState.errors.root?.message)} />
            <button
              type="submit"
              className="neon-button inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 font-semibold text-slate-950 transition hover:brightness-105 disabled:opacity-60"
              disabled={addClientMutation.isPending || removeClientMutation.isPending}
            >
              {addClientMutation.isPending ? 'Đang thêm học viên...' : 'Thêm học viên'}
            </button>
            <p className="text-xs leading-6 text-[var(--text-muted)]">Email phải là tài khoản học viên đã tồn tại. Học viên cần chấp nhận lời mời trước khi liên kết.</p>
          </form>
        </section>
      </section>

      <section>
        <div className="mb-4 flex items-center gap-2 text-[var(--accent-cyan)]">
          <TrendingUp className="h-5 w-5" />
          <h2 className="text-xl font-black uppercase tracking-[0.22em]">So sánh hiệu suất nhanh</h2>
        </div>

        <div className="glass-card overflow-x-auto rounded-[28px] p-6">
          {!hasClients ? <StateCard>Danh sách so sánh sẽ hiện khi PT đã liên kết ít nhất 1 học viên.</StateCard> : null}
          {hasClients ? <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">
                <th className="pb-4">Học viên</th>
                <th className="pb-4">Tải tập</th>
                <th className="pb-4">Tuân thủ</th>
                <th className="pb-4">Tiến triển</th>
                <th className="pb-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {clients.map((item) => (
                <tr key={item.id} className="transition hover:bg-white/5">
                  <td className="py-4">
                    <div className="flex items-center gap-3">
                      <div className={`h-2 w-2 rounded-full ${getComparisonDotClass(item)}`} />
                      <span className={`font-bold ${focusedClient?.client.id === item.client.id ? 'text-[var(--accent-cyan)]' : 'text-[var(--text-primary)]'}`}>{item.client.name}</span>
                    </div>
                  </td>
                  <td className="py-4">
                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/8">
                      <div className={`h-full rounded-full ${getTrainingLoadBarClass(item)}`} style={{ width: `${getTrainingLoadWidth(item)}%` }} />
                    </div>
                  </td>
                  <td className="py-4 font-bold text-[var(--text-primary)]">{item.disciplineScore}%</td>
                  <td className="py-4">
                    <span className={`inline-flex items-center gap-1 font-semibold ${getProgressTone(item)}`}>
                      <TrendingUp className="h-4 w-4" />
                      {getProgressText(item)}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                        <Link to={`/clients/${item.client.id}`} onClick={() => handleFocusClient(item)} className="rounded-xl border border-pink-200 bg-pink-100 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-700 transition hover:bg-pink-200/70">
                        Mở
                      </Link>
                      <button className="text-[var(--text-secondary)] transition hover:text-[var(--accent-cyan)]">
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table> : null}
        </div>
      </section>

      <button type="button" className="fixed bottom-10 right-10 z-30 hidden h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-pink-400 text-white shadow-[0_20px_40px_rgba(0,0,0,0.2)] transition hover:scale-110 active:scale-95 lg:flex">
        <UserPlus className="h-6 w-6" />
      </button>
    </div>
  )
}

function StatPill({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
      <p className={`mt-2 text-3xl font-black ${accent}`}>{value}</p>
    </div>
  )
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/4 p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--text-muted)]">{label}</p>
      <p className="mt-3 text-base font-semibold text-[var(--text-primary)]">{value}</p>
    </div>
  )
}

function StateCard({ children }: { children: ReactNode }) {
  return <div className="rounded-[24px] border border-dashed border-white/12 bg-white/4 px-5 py-6 text-sm text-[var(--text-secondary)]">{children}</div>
}

function ErrorState({ children }: { children: ReactNode }) {
  return <div className="rounded-[24px] border border-rose-300/20 bg-rose-400/10 px-5 py-6 text-sm text-rose-200">{children}</div>
}

function SuccessState({ children }: { children: ReactNode }) {
  return <div className="rounded-[24px] border border-emerald-300/20 bg-emerald-400/10 px-5 py-6 text-sm text-emerald-200">{children}</div>
}

function getFormError(message?: string) {
  return message ? <span>{message}</span> : null
}

function FormError({ error }: { error: ReactNode }) {
  if (!error) {
    return null
  }

  return <div className="rounded-2xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string[] }>(error)) {
    const apiMessage = error.response?.data?.message

    if (Array.isArray(apiMessage) && apiMessage.length > 0) {
      return apiMessage[0]
    }
  }

  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.'
}
