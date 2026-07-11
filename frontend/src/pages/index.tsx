import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import {
  BadgeCheck,
  Bell,
  Camera,
  Check,
  ChevronDown,
  Crown,
  Flame,
  Rocket,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Upload,
  UserRound,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { getPostAuthRoute } from '@/features/auth/route-utils'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { getStudentViewData } from '@/features/pt/student-view-data'
import { useAuth } from '@/features/auth/use-auth'
import { api } from '@/lib/api'

export { PTClientsPage } from '@/features/pt/clients/pt-clients-page'
export { PTClientDetailPage } from '@/features/pt/clients/pt-client-detail-page'
export { PTClientReportPage } from '@/features/pt/clients/pt-client-report-page'
export { DashboardPage } from '@/features/dashboard/dashboard-page'
export { ProfilePage } from '@/features/profile/profile-page'
export { WorkoutsPage } from '@/features/workouts/workouts-page'
export { MealsPage } from '@/features/meals/meals-page'
export { TrackerPage } from '@/features/tracker/tracker-page'

const authSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
})

const registerSchema = authSchema.extend({
  name: z.string().min(2),
  role: z.enum(['user', 'pt']),
})

const bodyProfileSchema = z.object({
  biologicalSex: z.enum(['male', 'female', 'other']),
  goal: z.enum(['lose', 'maintain', 'gain']),
  weight: z.number().min(20).max(300),
  height: z.number().min(50).max(250),
  age: z.number().min(10).max(120),
})

type AuthValues = z.infer<typeof authSchema>
type RegisterValues = z.infer<typeof registerSchema>
type BodyProfileValues = z.infer<typeof bodyProfileSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const form = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const nextUser = await login(values)
      await navigate(getPostAuthRoute(nextUser))
    } catch (error) {
      form.setError('root', { message: getErrorMessage(error) })
    }
  })

  return (
    <AuthFrame
      title="FORMOS"
    >
      <div className="grid w-full grid-cols-2 rounded-2xl border border-white/6 bg-white/4 p-1 text-sm uppercase tracking-[0.26em] text-[var(--text-secondary)]">
        <div className="rounded-xl bg-cyan-400/10 px-4 py-3 text-center font-semibold text-[var(--accent-cyan)]">Đăng nhập</div>
        <Link to="/register" className="rounded-xl px-4 py-3 text-center transition hover:text-white">Đăng ký</Link>
      </div>

      <div className="w-full space-y-3">
        <LabelText>Email</LabelText>
        <AuthInput {...form.register('email')} placeholder="athlete@formos.io" />
      </div>

      <div className="w-full space-y-3">
        <div className="flex items-center justify-between">
          <LabelText>Mật khẩu</LabelText>
          <span className="text-xs uppercase tracking-[0.22em] text-[var(--accent-cyan)]">Quên?</span>
        </div>
        <AuthInput {...form.register('password')} type="password" placeholder="••••••••" />
      </div>

      <FormError error={getFormError(form.formState.errors.root?.message)} />

      <button
        type="button"
        onClick={() => void onSubmit()}
        className="neon-button w-full rounded-2xl px-4 py-4 text-sm font-extrabold uppercase tracking-[0.28em] text-slate-950 transition hover:brightness-105 disabled:opacity-60"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>

      <AuthDivider text="Kết nối bảo mật" />
      <AuthFootnote />
    </AuthFrame>
  )
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { register: registerUser } = useAuth()
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'user',
    },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const nextUser = await registerUser(values)
      await navigate(getPostAuthRoute(nextUser))
    } catch (error) {
      form.setError('root', { message: getErrorMessage(error) })
    }
  })

  return (
    <AuthFrame
      title="FORMOS"
    >
      <div className="grid w-full grid-cols-2 rounded-2xl border border-white/6 bg-white/4 p-1 text-sm uppercase tracking-[0.26em] text-[var(--text-secondary)]">
        <Link to="/login" className="rounded-xl px-4 py-3 text-center transition hover:text-white">Đăng nhập</Link>
        <div className="rounded-xl bg-cyan-400/10 px-4 py-3 text-center font-semibold text-[var(--accent-cyan)]">Đăng ký</div>
      </div>

      <div className="w-full">
        <LabelText>Chọn loại tài khoản</LabelText>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <RoleButton active={form.watch('role') === 'user'} onClick={() => form.setValue('role', 'user')} icon={<UserRound className="h-4 w-4" />}>
            Học viên
          </RoleButton>
          <RoleButton active={form.watch('role') === 'pt'} onClick={() => form.setValue('role', 'pt')} icon={<Users className="h-4 w-4" />}>
            PT / Huấn luyện viên
          </RoleButton>
        </div>
      </div>

      <div className="w-full space-y-3">
        <LabelText>Họ và tên</LabelText>
        <AuthInput {...form.register('name')} placeholder="Alex Carter" />
      </div>

      <div className="w-full space-y-3">
        <LabelText>Email</LabelText>
        <AuthInput {...form.register('email')} placeholder="athlete@formos.io" />
      </div>

      <div className="w-full space-y-3">
        <LabelText>Mật khẩu</LabelText>
        <AuthInput {...form.register('password')} type="password" placeholder="••••••••" />
      </div>

      <FormError error={getFormError(form.formState.errors.root?.message)} />

      <button
        type="button"
        onClick={() => void onSubmit()}
        className="neon-button w-full rounded-2xl px-4 py-4 text-sm font-extrabold uppercase tracking-[0.28em] text-slate-950 transition hover:brightness-105 disabled:opacity-60"
        disabled={form.formState.isSubmitting}
      >
        {form.formState.isSubmitting ? 'Đang tạo tài khoản...' : 'Khởi tạo hồ sơ'}
      </button>

      <AuthDivider text="Kết nối bảo mật" />
      <AuthFootnote />
    </AuthFrame>
  )
}

export function OnboardingBodyPage() {
  const navigate = useNavigate()
  const { user, refreshProfile } = useAuth()
  const [selectedSex, setSelectedSex] = useState<BodyProfileValues['biologicalSex']>(user?.biologicalSex ?? 'female')
  const [selectedGoal, setSelectedGoal] = useState<BodyProfileValues['goal']>(user?.goal ?? 'maintain')
  const form = useForm<BodyProfileValues>({
    resolver: zodResolver(bodyProfileSchema),
    defaultValues: {
      biologicalSex: user?.biologicalSex ?? 'female',
      goal: user?.goal ?? 'maintain',
      weight: user?.weight ?? 60,
      height: user?.height ?? 170,
      age: user?.age ?? 25,
    },
  })

  const heightValue = form.watch('height')
  const weightValue = form.watch('weight')
  const ageValue = form.watch('age')

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api.put('/users/profile', values)
      const nextUser = await refreshProfile()
      await navigate(getPostAuthRoute(nextUser))
    } catch (error) {
      form.setError('root', { message: getErrorMessage(error) })
    }
  })

  const applySex = (value: BodyProfileValues['biologicalSex']) => {
    setSelectedSex(value)
    form.setValue('biologicalSex', value, { shouldValidate: true, shouldDirty: true })
  }

  const applyGoal = (value: BodyProfileValues['goal']) => {
    setSelectedGoal(value)
    form.setValue('goal', value, { shouldValidate: true, shouldDirty: true })
  }

  return (
    <OnboardingFrame
      title="BODY ARCHITECTURE"
      subtitle="Thiết lập baseline thể chất của bạn để hệ thống tính toán nutrition target và phục vụ màn food chính xác hơn."
      content={
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassSection className="lg:col-span-12 p-6 md:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Biological Sex</p>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {[
                { value: 'male' as const, label: 'Male' },
                { value: 'female' as const, label: 'Female' },
                { value: 'other' as const, label: 'Other' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => applySex(option.value)}
                  className={`rounded-[24px] border px-6 py-8 text-left transition ${selectedSex === option.value ? 'border-pink-300 bg-pink-50 shadow-[0_10px_24px_rgba(244,114,182,0.12)]' : 'border-pink-100 bg-white/70 hover:border-pink-200'}`}
                >
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{option.label}</p>
                  <p className="mt-4 text-2xl font-bold text-[var(--text-primary)]">{option.label}</p>
                </button>
              ))}
            </div>
          </GlassSection>

          <GlassSection className="lg:col-span-12 p-6 md:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Goal</p>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {[
                { value: 'lose' as const, label: 'Giảm cân', note: 'Giảm nhẹ calories để siết gọn hơn.' },
                { value: 'maintain' as const, label: 'Giữ cân', note: 'Giữ mức calories ổn định để duy trì hiệu suất.' },
                { value: 'gain' as const, label: 'Tăng cân', note: 'Tăng calories có kiểm soát để hỗ trợ tăng cơ.' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => applyGoal(option.value)}
                  className={`rounded-[24px] border px-6 py-6 text-left transition ${selectedGoal === option.value ? 'border-pink-300 bg-pink-50 shadow-[0_10px_24px_rgba(244,114,182,0.12)]' : 'border-pink-100 bg-white/70 hover:border-pink-200'}`}
                >
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Nutrition Goal</p>
                  <p className="mt-3 text-2xl font-bold text-[var(--text-primary)]">{option.label}</p>
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">{option.note}</p>
                </button>
              ))}
            </div>
          </GlassSection>

          <GlassSection className="lg:col-span-5 p-6 md:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Current Weight</p>
            <div className="mt-8 flex items-center justify-center">
              <div className="flex h-52 w-52 flex-col items-center justify-center rounded-full border-[6px] border-pink-300 shadow-[0_14px_30px_rgba(244,114,182,0.14)]">
                <p className="text-5xl font-extrabold tracking-tight">{weightValue.toFixed(1)}</p>
                <p className="mt-2 text-sm font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">kg</p>
              </div>
            </div>
            <div className="mt-8 rounded-[22px] border border-white/8 bg-white/4 p-4">
              <input
                type="range"
                min={30}
                max={180}
                step={0.5}
                value={weightValue}
                onChange={(event) => form.setValue('weight', Number(event.target.value), { shouldValidate: true, shouldDirty: true })}
                className="w-full accent-pink-500"
              />
              <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
                <span>30 kg</span>
                <span>180 kg</span>
              </div>
            </div>
          </GlassSection>

          <GlassSection className="lg:col-span-7 p-6 md:p-8">
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Height (cm)</p>
            <div className="mt-6 flex items-end justify-between gap-4">
                <p className="text-6xl font-extrabold tracking-tight text-[var(--accent-cyan)]">{Math.round(heightValue)}</p>
              <p className="mb-2 text-xl font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">cm</p>
            </div>
            <div className="mt-5 rounded-[22px] border border-white/8 bg-white/4 p-4">
              <input
                type="range"
                min={120}
                max={220}
                step={1}
                value={heightValue}
                onChange={(event) => form.setValue('height', Number(event.target.value), { shouldValidate: true, shouldDirty: true })}
                className="w-full accent-pink-500"
              />
            </div>

            <div className="mt-8">
              <LabelText>Tuổi</LabelText>
              <input
                type="number"
                min={10}
                max={120}
                value={ageValue}
                onChange={(event) => form.setValue('age', Number(event.target.value), { shouldValidate: true, shouldDirty: true })}
                className="mt-3 w-full rounded-[22px] border border-pink-100 bg-white/80 px-5 py-4 text-3xl font-bold text-[var(--text-primary)] outline-none transition focus:border-pink-400"
              />
            </div>
          </GlassSection>

          <div className="lg:col-span-12">
            <FormError error={getFormError(form.formState.errors.root?.message)} />
            <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between rounded-[28px] border border-white/8 bg-[rgba(8,10,18,0.82)] px-6 py-5 backdrop-blur-xl">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Body profile sẽ được lưu vào hồ sơ học viên</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Dữ liệu này sẽ được dùng để phục vụ màn food và các chỉ số dinh dưỡng tiếp theo.</p>
              </div>
              <button
                type="button"
                onClick={() => void onSubmit()}
                disabled={form.formState.isSubmitting}
                className="neon-button rounded-2xl px-6 py-4 text-sm font-extrabold uppercase tracking-[0.26em] text-slate-950 transition hover:brightness-105 disabled:opacity-60"
              >
                {form.formState.isSubmitting ? 'Đang lưu hồ sơ...' : 'Lưu body profile'}
              </button>
            </div>
          </div>
        </div>
      }
    />
  )
}

export function DisciplinePage() {
  const viewData = useStudentPageData()

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <GlassSection>
        <Eyebrow>Điểm kỷ luật</Eyebrow>
        <h2 className="mt-4 text-4xl font-extrabold tracking-tight">Bảng tuân thủ cho {viewData.student.name}, mang tinh thần cạnh tranh và theo dõi bám sát tiến độ.</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <MetricCard icon={Flame} label="Hiện tại" value={viewData.discipline.current} note="Điểm số" accent="cyan" />
          <MetricCard icon={TrendingUp} label="Biến động" value={viewData.discipline.delta} note="Tuần này" accent="green" />
          <MetricCard icon={Trophy} label="Chuỗi" value={viewData.discipline.streak} note="Ngày giữ vững" accent="pink" />
        </div>
      </GlassSection>

      <GlassSection>
        <Eyebrow className="text-[var(--accent-green)]">Thành tựu</Eyebrow>
        <div className="mt-5 space-y-3">
          {viewData.discipline.achievements.map((item) => (
            <AchievementCard key={item.title} title={item.title} note={item.note} />
          ))}
        </div>
      </GlassSection>
    </div>
  )
}

export function TransformationPage() {
  const viewData = useStudentPageData()

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <GlassSection>
        <Eyebrow>Hành trình chuyển đổi</Eyebrow>
        <h2 className="mt-4 text-4xl font-extrabold tracking-tight">Hành trình chuyển đổi của {viewData.student.name}, tập trung vào ảnh tiến độ, thành phần cơ thể và thay đổi từng giai đoạn.</h2>
        <div className="mt-8 space-y-4">
          {viewData.transformation.milestones.map((item) => (
            <div key={item.label} className="rounded-[28px] border border-white/8 bg-white/4 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--accent-cyan)]">{item.label}</p>
              <h3 className="mt-3 text-xl font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">{item.note}</p>
            </div>
          ))}
        </div>
      </GlassSection>

      <GlassSection>
        <Eyebrow className="text-[var(--accent-pink)]">Chụp ảnh tiến độ</Eyebrow>
            <div className="mt-4 rounded-[24px] border border-pink-100 bg-white/80 p-4 text-sm text-[var(--text-secondary)]">
          Mỡ cơ thể ước tính: <strong className="text-[var(--accent-cyan)]">{viewData.transformation.estimateBodyFat}</strong> | Giáo án hiện tại: <strong className="text-pink-600">{viewData.transformation.planName}</strong>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
            <PhotoPlaceholder title="Ảnh chính diện" />
            <PhotoPlaceholder title="Ảnh nghiêng" />
        </div>
      </GlassSection>
    </div>
  )
}

type NotificationItem = {
  id: number
  userId: number
  type: string
  message: string
  read: boolean
  link: string | null
  createdAt: string
}

type NotificationsResponse = {
  data: NotificationItem[]
  unreadCount: number
}

export function NotificationsPage() {
  const queryClient = useQueryClient()
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get<NotificationsResponse>('/notifications')
      return data
    },
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.patch(`/notifications/${id}/read`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await api.patch('/notifications/read-all')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const acceptInvitationMutation = useMutation({
    mutationFn: async (invitationId: number) => {
      const { data } = await api.post(`/pt/invitations/${invitationId}/accept`)
      return data
    },
    onSuccess: () => {
      setActionFeedback({ type: 'success', message: 'Đã chấp nhận lời mời PT!' })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => {
      setActionFeedback({ type: 'error', message: errorMessage(error) })
    },
  })

  const denyInvitationMutation = useMutation({
    mutationFn: async (invitationId: number) => {
      const { data } = await api.post(`/pt/invitations/${invitationId}/deny`)
      return data
    },
    onSuccess: () => {
      setActionFeedback({ type: 'success', message: 'Đã từ chối lời mời PT' })
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => {
      setActionFeedback({ type: 'error', message: errorMessage(error) })
    },
  })

  const notifications = notificationsQuery.data?.data ?? []
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0

  return (
    <div className="space-y-6 pb-20">
      <section className="glass-card relative overflow-hidden rounded-[30px] p-6 md:p-8">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-pink-200/70 blur-[90px]" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-pink-200 bg-pink-50 text-[var(--accent-cyan)]">
              <Bell className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--accent-cyan)] md:text-3xl">Thông báo</h1>
              {unreadCount > 0 ? (
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{unreadCount} thông báo chưa đọc</p>
              ) : null}
            </div>
          </div>

          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              className="inline-flex items-center gap-2 rounded-2xl border border-pink-200 bg-pink-100 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-pink-700 transition hover:bg-pink-200/70"
            >
              <Check className="h-3 w-3" />
              Đọc tất cả
            </button>
          ) : null}
        </div>
      </section>

      {actionFeedback ? (
        <div className={`rounded-[24px] border px-5 py-4 text-sm ${
          actionFeedback.type === 'success'
            ? 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200'
            : 'border-rose-300/20 bg-rose-400/10 text-rose-200'
        }`}>
          {actionFeedback.message}
        </div>
      ) : null}

      {notificationsQuery.isLoading ? (
        <div className="glass-card rounded-[26px] p-6 text-sm text-[var(--text-secondary)]">Đang tải thông báo...</div>
      ) : null}

      {notificationsQuery.isError ? (
        <div className="rounded-[24px] border border-rose-300/20 bg-rose-400/10 px-5 py-6 text-sm text-rose-200">
          {errorMessage(notificationsQuery.error)}
        </div>
      ) : null}

      {!notificationsQuery.isLoading && !notificationsQuery.isError && notifications.length === 0 ? (
        <div className="glass-card rounded-[26px] p-6 text-sm text-[var(--text-secondary)]">
          Chưa có thông báo nào.
        </div>
      ) : null}

      {notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
               className={`glass-card rounded-[24px] p-5 transition ${!item.read ? 'border-l-4 border-l-pink-400' : ''}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-pink-200 bg-pink-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.22em] text-pink-700">
                      {item.type === 'pt_invitation' ? 'LỜI MỜI PT' : item.type}
                    </span>
                    {!item.read ? (
                      <span className="h-2 w-2 rounded-full bg-pink-500" />
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm leading-6 text-[var(--text-primary)]">{item.message}</p>
                  <p className="mt-2 text-xs text-[var(--text-muted)]">
                    {formatTime(item.createdAt)}
                  </p>

                  {item.type === 'pt_invitation' && item.read === false ? (
                    <div className="mt-4 flex gap-3">
                      <button
                        type="button"
                        onClick={() => acceptInvitationMutation.mutate(Number(item.link))}
                        disabled={acceptInvitationMutation.isPending || denyInvitationMutation.isPending}
                        className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-slate-950 transition hover:brightness-105 disabled:opacity-60"
                      >
                        <Check className="h-3 w-3" />
                        Chấp nhận
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Từ chối lời mời PT này?')) {
                            denyInvitationMutation.mutate(Number(item.link))
                          }
                        }}
                        disabled={acceptInvitationMutation.isPending || denyInvitationMutation.isPending}
                        className="inline-flex items-center gap-2 rounded-2xl border border-rose-300/20 bg-rose-400/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-rose-200 transition hover:bg-rose-400/20 disabled:opacity-60"
                      >
                        <X className="h-3 w-3" />
                        Từ chối
                      </button>
                    </div>
                  ) : null}
                </div>

                {!item.read ? (
                  <button
                    type="button"
                    onClick={() => markReadMutation.mutate(item.id)}
                    disabled={markReadMutation.isPending}
                    className="shrink-0 rounded-xl border border-pink-100 bg-white/75 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-secondary)] transition hover:border-pink-300 hover:text-[var(--accent-cyan)]"
                  >
                    Đọc
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function formatTime(dateStr: string) {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'Vừa xong'
  if (diffMin < 60) return `${diffMin} phút trước`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} giờ trước`
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function errorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string[] }>(error)) {
    const d = error.response?.data?.message
    if (Array.isArray(d) && d.length > 0) return d[0]
  }
  return error instanceof Error ? error.message : 'Đã có lỗi xảy ra.'
}

export function SettingsPage() {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <GlassSection>
        <Eyebrow>Cài đặt nâng cao</Eyebrow>
        <div className="mt-6 space-y-4">
          <SettingRow icon={<ShieldCheck className="h-5 w-5" />} title="Chế độ riêng tư" detail="Hồ sơ riêng tư với chia sẻ tiến độ được mã hóa." />
          <SettingRow icon={<Crown className="h-5 w-5" />} title="Gói cao cấp" detail="Báo cáo AI hàng tuần, telemetry của PT, thử thách nâng cao." />
          <SettingRow icon={<Bell className="h-5 w-5" />} title="Tín hiệu thông báo" detail="Nhắc buổi tập, nhắc giấc ngủ, cảnh báo uống nước." />
        </div>
      </GlassSection>

      <GlassSection>
        <Eyebrow className="text-[var(--accent-green)]">Gói đăng ký</Eyebrow>
        <div className="mt-6 rounded-[32px] border border-pink-200 bg-pink-50/70 p-6">
          <p className="text-sm uppercase tracking-[0.24em] text-[var(--accent-cyan)]">FORMOS PRO</p>
          <p className="mt-3 text-4xl font-extrabold">$24<span className="text-lg text-[var(--text-secondary)]">/tháng</span></p>
          <div className="mt-6 space-y-3 text-sm text-[var(--text-secondary)]">
            <p>Thiết lập ban đầu bằng AI</p>
            <p>Báo cáo học viên cho PT</p>
            <p>Theo dõi chuyển đổi tương phản cao</p>
          </div>
        </div>
      </GlassSection>
    </div>
  )
}

export function OnboardingGoalsPage() {
  return (
    <OnboardingFrame
      title="Thiết lập mục tiêu"
      subtitle="Xác định lộ trình của bạn. Chính xác là hiệu suất."
      content={
        <GlassSection className="p-6 md:p-8">
          <div className="grid gap-6">
            <SelectShell label="Mục tiêu chính" value="Giảm mỡ" />
            <div>
              <LabelText>Trình độ kinh nghiệm</LabelText>
              <div className="mt-3 grid grid-cols-3 gap-3">
                <SelectTile active icon={<Rocket className="h-4 w-4" />} label="Mới bắt đầu" />
                <SelectTile icon={<Target className="h-4 w-4" />} label="Trung cấp" />
                <SelectTile icon={<Zap className="h-4 w-4" />} label="Nâng cao" />
              </div>
            </div>
            <SelectShell label="Khung giờ tập" value="Buổi tối" />
            <button className="neon-button rounded-2xl px-5 py-4 text-sm font-extrabold uppercase tracking-[0.26em] text-slate-950">Đồng bộ hồ sơ</button>
          </div>
        </GlassSection>
      }
    />
  )
}

export function OnboardingPhotoPage() {
  return (
    <OnboardingFrame
      title="Mốc hình ảnh ban đầu"
      subtitle="Tải ảnh chính diện và nghiêng để AI phân tích."
      content={
        <GlassSection className="p-6 md:p-8">
          <div className="rounded-[28px] border-2 border-dashed border-white/12 bg-slate-950/30 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-pink-200 bg-pink-50 text-[var(--accent-cyan)]">
              <Camera className="h-8 w-8" />
            </div>
            <p className="mt-4 text-base font-semibold">Thả tệp vào đây hoặc bấm để chọn</p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">Hỗ trợ JPG, PNG (tối đa 10MB)</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <PhotoPlaceholder title="Ảnh chính diện" />
            <PhotoPlaceholder title="Ảnh nghiêng" />
          </div>
          <button className="neon-button mt-6 w-full rounded-2xl px-5 py-4 text-sm font-extrabold uppercase tracking-[0.26em] text-slate-950">Phân tích cơ thể</button>
        </GlassSection>
      }
    />
  )
}

export function OnboardingAnalysisPage() {
  return (
    <OnboardingFrame
      title="Hiệu chỉnh hoàn tất"
      subtitle="AI đã tổng hợp dữ liệu sinh trắc học của bạn. Bản thiết kế hiệu suất tối ưu đã sẵn sàng."
      content={
        <div className="grid gap-4 md:grid-cols-12">
          <GlassSection className="md:col-span-4 p-5">
            <Eyebrow>TDEE ước tính</Eyebrow>
            <p className="mt-4 text-4xl font-extrabold">2,840 <span className="text-base text-[var(--text-secondary)]">kcal</span></p>
          </GlassSection>
          <GlassSection className="md:col-span-4 p-5 text-center">
            <Eyebrow>Hồ sơ cơ thể hiện tại</Eyebrow>
            <div className="mt-5 flex justify-center">
              <CircleGauge value="14.2%" label="Ước tính mỡ cơ thể" accent="cyan" icon={<ScanFace className="h-6 w-6" />} />
            </div>
          </GlassSection>
          <GlassSection className="md:col-span-4 p-5">
            <Eyebrow>Lịch tập đề xuất</Eyebrow>
            <p className="mt-4 text-2xl font-bold">PPL Hypertrophy</p>
            <p className="mt-3 text-sm text-[var(--text-secondary)]">5 buổi/tuần, mỗi buổi 75 phút, tăng tiến cường độ cao.</p>
          </GlassSection>
          <GlassSection className="md:col-span-12 p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <Eyebrow>Mục tiêu chuyển đổi</Eyebrow>
                <p className="mt-3 text-3xl font-extrabold">Đỉnh hình thể: <span className="text-[var(--accent-cyan)]">12 tuần</span></p>
              </div>
              <button className="neon-button rounded-full px-6 py-4 text-sm font-extrabold uppercase tracking-[0.26em] text-slate-950">Vào tổng quan</button>
            </div>
          </GlassSection>
        </div>
      }
    />
  )
}

export function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <GlassSection>
      <Eyebrow>Tính năng dự kiến</Eyebrow>
      <h2 className="mt-4 text-3xl font-bold">{title}</h2>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">{description}</p>
    </GlassSection>
  )
}

function AuthFrame({ title, subtitle, description, children }: { title: string; subtitle?: string; description?: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-6 sm:px-5 sm:py-10">
      <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_top_left,rgba(251,113,133,0.3),transparent_40%),radial-gradient(circle_at_top_right,rgba(244,114,182,0.34),transparent_45%)]" />
      <div className="relative grid w-full max-w-6xl gap-5 lg:grid-cols-[1.05fr_0.8fr]">
        <div className="glass-card hidden rounded-[36px] p-8 lg:flex lg:flex-col lg:justify-between xl:p-10">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.34em] text-[var(--accent-cyan)]">FORMOS AI FITNESS OS</p>
            <h1 className="mt-6 max-w-xl text-5xl font-black leading-[1.02] tracking-tight text-[var(--text-primary)]">Biến kỷ luật <span className="text-gradient">thành kết quả</span></h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-[var(--text-secondary)]">Hệ sinh thái fitness ứng dụng AI dành cho người tập và PT, tập trung vào theo dõi tiến trình, báo cáo tuần và duy trì động lực mỗi ngày.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {[
              { title: 'AI Coaching', detail: 'Lịch tập và dinh dưỡng được cá nhân hóa theo hồ sơ cơ thể.' },
              { title: 'Progress Tracking', detail: 'Xem tiến độ trực quan theo ngày, tuần và mục tiêu đang theo đuổi.' },
              { title: 'Discipline Score', detail: 'Điểm kỷ luật giúp duy trì nhịp tập và giấc ngủ ổn định.' },
              { title: 'PT Dashboard', detail: 'Huấn luyện viên quản lý học viên và báo cáo thuận tiện hơn.' },
            ].map((item) => (
              <div key={item.title} className="rounded-[28px] border border-pink-100/80 bg-white/75 p-5">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--accent-cyan)]">{item.title}</p>
                <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card w-full rounded-[32px] p-5 shadow-[0_24px_80px_rgba(163,58,110,0.18)] sm:p-6 md:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-18 w-18 items-center justify-center rounded-full border border-pink-300/30 bg-pink-100 text-pink-600 shadow-[0_0_30px_rgba(244,114,182,0.16)]">
              <Sparkles className="h-8 w-8" />
            </div>
            <h1 className="mt-5 text-4xl font-extrabold uppercase tracking-tight text-[var(--accent-cyan)]">{title}</h1>
            <p className="mt-2 text-xs font-bold uppercase tracking-[0.34em] text-[var(--text-muted)]">{subtitle}</p>
            <p className="mt-5 text-sm leading-7 text-[var(--text-secondary)]">{description}</p>
          </div>
          <div className="mt-8 space-y-5">{children}</div>
        </div>
      </div>
    </div>
  )
}

function OnboardingFrame({ title, subtitle, content }: { title: string; subtitle: string; content: ReactNode }) {
  return (
    <div className="min-h-[calc(100vh-6rem)] px-3 pb-24 pt-3 md:px-6 md:pt-6">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-6 flex items-center justify-between md:mb-8">
          <div>
            <p className="text-3xl font-extrabold tracking-tight text-[var(--accent-cyan)]">FORMOS</p>
          </div>
        </div>

        <div className="mb-6 text-center md:mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--text-secondary)]">{subtitle}</p>
        </div>

        {content}
      </div>
    </div>
  )
}

function GlassSection({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`glass-card rounded-[32px] p-6 md:p-8 ${className}`}>{children}</section>
}

function MetricCard({ icon: Icon, label, value, note, accent = 'cyan' }: { icon: typeof Flame; label: string; value: string; note: string; accent?: 'cyan' | 'pink' | 'green' }) {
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

function CircleGauge({ value, label, accent, icon }: { value: string; label: string; accent: 'cyan' | 'pink'; icon: ReactNode }) {
  const ringClass = accent === 'cyan' ? 'border-cyan-300/35 text-cyan-200' : 'border-fuchsia-300/35 text-fuchsia-200'

  return (
    <div className={`flex h-40 w-40 flex-col items-center justify-center rounded-full border-4 ${ringClass} bg-white/4 text-center shadow-[0_0_30px_rgba(34,211,238,0.08)]`}>
      <div className="mb-3">{icon}</div>
      <p className="text-3xl font-bold">{value}</p>
      <p className="mt-2 text-xs uppercase tracking-[0.22em] text-[var(--text-muted)]">{label}</p>
    </div>
  )
}

function PhotoPlaceholder({ title }: { title: string }) {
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

function AchievementCard({ title, note }: { title: string; note: string }) {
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

function SettingRow({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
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

function LabelText({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-secondary)]">{children}</p>
}

function AuthInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className="w-full rounded-2xl border border-pink-100 bg-white/80 px-4 py-4 text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-pink-400 focus:shadow-[0_0_16px_rgba(244,114,182,0.18)]" />
}

function RoleButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${active ? 'border-pink-400 bg-pink-100 text-pink-600' : 'border-pink-100 bg-white/70 text-[var(--text-secondary)] hover:bg-white hover:text-[var(--text-primary)]'}`}
    >
      {icon}
      {children}
    </button>
  )
}

function SelectShell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <LabelText>{label}</LabelText>
      <div className="mt-3 flex items-center justify-between rounded-2xl border border-pink-100 bg-white/80 px-4 py-4 text-sm text-[var(--text-primary)]">
        <span>{value}</span>
        <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
      </div>
    </div>
  )
}

function SelectTile({ icon, label, active = false }: { icon: ReactNode; label: string; active?: boolean }) {
  return (
    <div className={`rounded-2xl border px-4 py-5 text-center transition ${active ? 'border-pink-400 bg-pink-100 text-pink-600' : 'border-pink-100 bg-white/70 text-[var(--text-secondary)]'}`}>
      <div className="mb-3 flex justify-center">{icon}</div>
      <p className="text-sm font-semibold">{label}</p>
    </div>
  )
}

function AuthDivider({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-4 py-2">
      <div className="h-px flex-1 bg-white/8" />
      <span className="text-xs uppercase tracking-[0.26em] text-[var(--text-muted)]">{text}</span>
      <div className="h-px flex-1 bg-white/8" />
    </div>
  )
}

function AuthFootnote() {
  return <p className="text-center text-xs leading-6 text-[var(--text-muted)]"></p>
}

function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent-cyan)] ${className}`}>{children}</p>
}

function useStudentPageData() {
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()

  return getStudentViewData(user, activeStudent)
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
