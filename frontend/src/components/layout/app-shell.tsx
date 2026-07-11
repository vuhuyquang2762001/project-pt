import { Activity, Bell, Dumbbell, LayoutDashboard, Settings, User, Users, UtensilsCrossed } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/features/auth/use-auth'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

const memberNav = [
  { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/workouts', label: 'Bài tập', icon: Dumbbell },
  { to: '/meals', label: 'Bữa ăn', icon: UtensilsCrossed },
  { to: '/tracker', label: 'Theo dõi', icon: Activity },
  { to: '/profile', label: 'Hồ sơ', icon: User },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
]

const ptNav = [
  { to: '/clients', label: 'Học viên', icon: Users },
  { to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { to: '/workouts', label: 'Bài tập', icon: Dumbbell },
  { to: '/meals', label: 'Bữa ăn', icon: UtensilsCrossed },
  { to: '/tracker', label: 'Theo dõi', icon: Activity },
  { to: '/profile', label: 'Hồ sơ', icon: User },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
]

export function AppShell() {
  const { user, logout } = useAuth()
  const { activeStudent } = usePTActiveStudent()
  const primaryNav = user?.role === 'pt' ? ptNav : memberNav

  const { data: notifData } = useQuery({
    queryKey: ['notification-count'],
    queryFn: async () => {
      const { data } = await api.get<{ unreadCount: number }>('/notifications?unreadOnly=true')
      return data
    },
    refetchInterval: 30000,
  })
  const unreadCount = notifData?.unreadCount ?? 0

  return (
    <div className="min-h-screen bg-transparent text-[var(--text-primary)]">
      <div className="flex min-h-screen w-full gap-4 px-3 pb-24 pt-3 md:px-4 lg:gap-6 lg:px-6 lg:pb-6 lg:pt-4">
        <aside className="glass-card neon-ring sticky top-4 hidden h-[calc(100vh-2rem)] w-72 shrink-0 rounded-[32px] p-6 lg:flex lg:flex-col">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent-cyan)]">Formos AI Fitness OS</p>
            <h1 className="mt-4 text-2xl font-semibold leading-tight">Biến kỷ luật thành kết quả</h1>
            <p className="mt-3 text-sm leading-7 text-[var(--text-secondary)]">Nền tảng fitness dành cho học viên và PT với bảng theo dõi tiến trình, bài tập, dinh dưỡng và báo cáo trực quan.</p>
          </div>

          <nav className="mt-8 space-y-2">
            {primaryNav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </nav>

          <div className="glass-card mt-auto rounded-[28px] p-4">
            <p className="text-sm font-medium text-[var(--text-primary)]">{user?.name ?? user?.email ?? 'Người dùng đã đăng nhập'}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">{user?.role === 'pt' ? 'huấn luyện viên' : user?.role === 'user' ? 'học viên' : 'thành viên'}</p>
            <button
              type="button"
              onClick={() => {
                void logout()
              }}
              className="mt-4 inline-flex w-full items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-white/50 px-4 py-3 text-sm font-medium text-[var(--text-primary)] transition hover:border-pink-400/50 hover:bg-pink-100/70"
            >
              Đăng xuất
            </button>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="glass-card flex flex-col gap-4 rounded-[28px] px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">Trạng thái giao diện</p>
              {user?.role === 'pt' ? <p className="mt-2 text-sm text-[var(--text-secondary)]">Học viên đang chọn: <span className="font-semibold text-[var(--accent-cyan)]">{activeStudent?.name ?? 'Chưa chọn học viên'}</span></p> : null}
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <NavLink
                to="/notifications"
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-soft)] bg-white/60 text-[var(--text-primary)] transition hover:border-pink-400/50 hover:bg-pink-100/70"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                ) : null}
              </NavLink>
              <div className="min-w-0 rounded-2xl border border-[var(--border-soft)] bg-white/60 px-4 py-3 text-right">
                <p className="text-sm font-medium text-[var(--text-primary)]">{user?.name ?? 'Người dùng Formos'}</p>
                <p className="truncate text-xs text-[var(--text-muted)]">{user?.email ?? 'Kết nối backend để tải hồ sơ'}</p>
              </div>
            </div>
          </header>

          <Outlet />
        </main>
      </div>

      <nav className="glass-card scrollbar-hidden fixed inset-x-3 bottom-3 z-50 flex items-center gap-2 overflow-x-auto rounded-[24px] px-2 py-2 lg:hidden">
        {primaryNav.map((item) => (
          <NavItem key={item.to} compact {...item} />
        ))}
      </nav>
    </div>
  )
}

type NavItemProps = {
  to: string
  label: string
  icon: typeof LayoutDashboard
  compact?: boolean
}

function NavItem({ to, label, icon: Icon, compact = false }: NavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition',
          compact ? 'min-w-[76px] shrink-0 justify-center px-3 py-2.5 text-[11px]' : 'border-transparent',
          isActive
            ? 'border-pink-400/40 bg-pink-100 text-[var(--accent-cyan)]'
            : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-soft)] hover:bg-white/60 hover:text-[var(--text-primary)]',
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!compact && <span>{label}</span>}
      {compact && <span className="truncate">{label}</span>}
    </NavLink>
  )
}
