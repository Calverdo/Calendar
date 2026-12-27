import { Suspense, type ComponentType, type ReactNode } from 'react'
import { BrowserRouter, MemoryRouter, Navigate, useRoutes, type RouteObject } from 'react-router'
import type { CalendarRouting } from './lib/config.ts'
import { TeamsGate } from './components/TeamsGate.tsx'
import { ROUTES } from './config/routes.ts'
import { AuthGate } from './features/authorization/index.ts'
import { PageLoading } from './components/PageLoading.tsx'
import { useLinkedPath } from './hooks/useLinkedPath.ts'
import { CalendarPage } from './pages/CalendarPage.tsx'
import { lazyComponent } from './utils/lazyComponent.ts'

const lazyPage = <Name extends string>(load: () => Promise<Record<Name, ComponentType>>, name: Name) =>
  lazyComponent(async () => (await load())[name])

const SettingsPage = lazyPage(() => import('./pages/SettingsPage.tsx'), 'SettingsPage')
const CalendarSettingsPage = lazyPage(
  () => import('./features/calendars/components/settings/CalendarSettingsPage.tsx'),
  'CalendarSettingsPage',
)
const CreateCalendarPage = lazyPage(
  () => import('./features/calendars/components/create/CreateCalendarPage.tsx'),
  'CreateCalendarPage',
)
const LoginPage = lazyPage(() => import('./features/authorization/components/LoginPage.tsx'), 'LoginPage')
const RegisterPage = lazyPage(() => import('./features/authorization/components/RegisterPage.tsx'), 'RegisterPage')
const ForgotPasswordPage = lazyPage(
  () => import('./features/authorization/components/ForgotPasswordPage.tsx'),
  'ForgotPasswordPage',
)
const ResetPasswordPage = lazyPage(
  () => import('./features/authorization/components/ResetPasswordPage.tsx'),
  'ResetPasswordPage',
)
const VerifyEmailPage = lazyPage(
  () => import('./features/authorization/components/VerifyEmailPage.tsx'),
  'VerifyEmailPage',
)
const TwoFactorPage = lazyPage(
  () => import('./features/authorization/components/security/TwoFactorPage.tsx'),
  'TwoFactorPage',
)
const RespondPage = lazyPage(() => import('./pages/RespondPage.tsx'), 'RespondPage')
const SharedCalendarPage = lazyPage(() => import('./pages/SharedCalendarPage.tsx'), 'SharedCalendarPage')
const BookingPage = lazyPage(() => import('./pages/BookingPage.tsx'), 'BookingPage')
const BookingConfirmPage = lazyPage(() => import('./pages/BookingLinkPage.tsx'), 'BookingConfirmPage')
const BookingCancelPage = lazyPage(() => import('./pages/BookingLinkPage.tsx'), 'BookingCancelPage')
const PollPage = lazyPage(() => import('./pages/PollPage.tsx'), 'PollPage')

const loaded = (page: ReactNode) => <Suspense fallback={<PageLoading />}>{page}</Suspense>

const authPage = (page: ReactNode) => <div className="authPage">{page}</div>

const guestOnly = (page: ReactNode) => authPage(<AuthGate access="guest">{loaded(page)}</AuthGate>)

const withAuth = (page: ReactNode) => <AuthGate access="any">{loaded(page)}</AuthGate>

const accountsOnly = (page: ReactNode) => <AuthGate access="account">{loaded(page)}</AuthGate>

const teamsOnly = (page: ReactNode) => <TeamsGate>{accountsOnly(page)}</TeamsGate>

const routes: RouteObject[] = [
  { path: ROUTES.calendar, element: <CalendarPage /> },
  { path: ROUTES.settings, element: loaded(<SettingsPage />) },
  { path: ROUTES.createCalendar, element: teamsOnly(<CreateCalendarPage />) },
  { path: ROUTES.calendarSettings, element: loaded(<CalendarSettingsPage />) },
  { path: ROUTES.login, element: guestOnly(<LoginPage />) },
  { path: ROUTES.register, element: guestOnly(<RegisterPage />) },
  { path: ROUTES.forgotPassword, element: guestOnly(<ForgotPasswordPage />) },
  { path: ROUTES.resetPassword, element: authPage(withAuth(<ResetPasswordPage />)) },
  { path: ROUTES.verifyEmail, element: authPage(withAuth(<VerifyEmailPage />)) },
  { path: ROUTES.twoFactor, element: accountsOnly(<TwoFactorPage />) },
  { path: ROUTES.respond, element: withAuth(<RespondPage />) },
  { path: ROUTES.shared, element: loaded(<SharedCalendarPage />) },
  { path: ROUTES.booking, element: loaded(<BookingPage />) },
  { path: ROUTES.bookingConfirm, element: loaded(<BookingConfirmPage />) },
  { path: ROUTES.bookingCancel, element: loaded(<BookingCancelPage />) },
  { path: ROUTES.poll, element: loaded(<PollPage />) },
  { path: '*', element: <Navigate to={ROUTES.calendar} replace /> },
]

type RouterOptions = {
  basename?: string
  initialPath?: string
}

function CalendarRoutes() {
  const linkedPath = useLinkedPath()
  const page = useRoutes(routes)
  return linkedPath ? null : page
}

export function CalendarRouter({ routing, basename, initialPath }: RouterOptions & { routing: CalendarRouting }) {
  if (routing === 'browser')
    return (
      <BrowserRouter basename={basename}>
        <CalendarRoutes />
      </BrowserRouter>
    )
  return (
    <MemoryRouter initialEntries={[initialPath ?? ROUTES.calendar]}>
      <CalendarRoutes />
    </MemoryRouter>
  )
}
