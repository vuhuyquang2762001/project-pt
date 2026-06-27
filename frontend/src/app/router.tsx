import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'
import { getStoredUser } from '@/lib/auth-storage'
import { getPostAuthRoute } from '@/features/auth/route-utils'
import { ProtectedRoute, PublicOnlyRoute, RoleRoute } from '@/features/auth/protected-route'
import {
  DashboardPage,
  DisciplinePage,
  LoginPage,
  MealsPage,
  NotificationsPage,
  OnboardingAnalysisPage,
  OnboardingBodyPage,
  OnboardingGoalsPage,
  OnboardingPhotoPage,
  PlaceholderPage,
  PTClientsPage,
  PTClientDetailPage,
  PTClientReportPage,
  ProfilePage,
  RegisterPage,
  SettingsPage,
  TrackerPage,
  TransformationPage,
  WorkoutsPage,
} from '@/pages'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RoleAwareHomeRedirect />,
  },
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '/body-logs', element: <PlaceholderPage title="Nhật ký cơ thể" description="Tải ảnh tiến độ và xem lại lịch sử đo chỉ số ở lượt triển khai tiếp theo." /> },
          { path: '/workouts', element: <WorkoutsPage /> },
          { path: '/meals', element: <MealsPage /> },
          { path: '/tracker', element: <TrackerPage /> },
          { path: '/discipline', element: <DisciplinePage /> },
          { path: '/transformation', element: <TransformationPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/settings', element: <SettingsPage /> },
          {
            element: <RoleRoute role="pt" />,
            children: [
              { path: '/clients', element: <PTClientsPage /> },
              { path: '/clients/:id', element: <PTClientDetailPage /> },
              { path: '/clients/:id/report', element: <PTClientReportPage /> },
            ],
          },
        ],
      },
      {
        element: <RoleRoute role="user" />,
        children: [
          { path: '/onboarding/body', element: <OnboardingBodyPage /> },
          { path: '/onboarding/goals', element: <OnboardingGoalsPage /> },
          { path: '/onboarding/photo', element: <OnboardingPhotoPage /> },
          { path: '/onboarding/analysis', element: <OnboardingAnalysisPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])

function RoleAwareHomeRedirect() {
  return <Navigate to={getPostAuthRoute(getStoredUser())} replace />
}
