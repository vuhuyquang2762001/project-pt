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
      <div className="flex min-h-screen w-full gap-6 px-4 pb-24 pt-4 lg:px-6 lg:pb-6">
        <aside className="glass-card neon-ring sticky top-4 hidden h-[calc(100vh-2rem)] w-72 shrink-0 rounded-[28px] p-5 lg:flex lg:flex-col">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent-cyan)]">Formos</p>
            <h1 className="mt-4 text-2xl font-semibold leading-tight">Nền tảng chuyển đổi thể hình</h1>
          </div>

          <nav className="mt-8 space-y-2">
            {primaryNav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </nav>

          <div className="glass-card mt-auto rounded-3xl p-4">
            <p className="text-sm font-medium text-[var(--text-primary)]">{user?.name ?? user?.email ?? 'Người dùng đã đăng nhập'}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">{user?.role === 'pt' ? 'huấn luyện viên' : user?.role === 'user' ? 'học viên' : 'thành viên'}</p>
            <button
              type="button"
              onClick={() => {
                void logout()
              }}
              className="mt-4 inline-flex w-full items-center justify-center rounded-2xl border border-[var(--border-strong)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] transition hover:border-cyan-300 hover:bg-cyan-400/10"
            >
              Đăng xuất
            </button>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          <header className="glass-card flex items-center justify-between rounded-[28px] px-5 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-muted)]">Trạng thái giao diện</p>
              {user?.role === 'pt' ? <p className="mt-2 text-sm text-[var(--text-secondary)]">Học viên đang chọn: <span className="font-semibold text-cyan-300">{activeStudent?.name ?? 'Chưa chọn học viên'}</span></p> : null}
            </div>
            <div className="flex items-center gap-3">
              <NavLink
                to="/notifications"
                className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-soft)] bg-white/4 text-[var(--text-primary)] transition hover:border-cyan-300 hover:bg-cyan-400/10"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                ) : null}
              </NavLink>
              <div className="rounded-2xl border border-[var(--border-soft)] bg-white/4 px-4 py-3 text-right">
                <p className="text-sm font-medium text-[var(--text-primary)]">{user?.name ?? 'Người dùng Formos'}</p>
                <p className="text-xs text-[var(--text-muted)]">{user?.email ?? 'Kết nối backend để tải hồ sơ'}</p>
              </div>
            </div>
          </header>

          <Outlet />
        </main>
      </div>

      <nav className="glass-card fixed inset-x-4 bottom-4 z-50 flex items-center justify-between rounded-[24px] px-3 py-3 lg:hidden">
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
          compact ? 'min-w-0 flex-1 justify-center px-2 py-2.5 text-xs' : 'border-transparent',
          isActive
            ? 'border-cyan-300/40 bg-cyan-400/12 text-white'
            : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-soft)] hover:bg-white/4 hover:text-white',
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!compact && <span>{label}</span>}
    </NavLink>
  )
}
