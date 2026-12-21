export const ROUTES = {
  calendar: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  twoFactor: '/two-factor',
  settings: '/settings',
  createCalendar: '/calendars/new',
  calendarSettings: '/calendars/:calendarId/settings',
  respond: '/respond',
  shared: '/shared/:token',
  booking: '/book/:token',
  bookingConfirm: '/booking/confirm',
  bookingCancel: '/booking/cancel',
  poll: '/poll/:token',
} as const

export const ROUTE_PATTERNS: readonly string[] = Object.values(ROUTES)

export const calendarSettingsPath = (calendarId: string) =>
  ROUTES.calendarSettings.replace(':calendarId', encodeURIComponent(calendarId))

export const SETTINGS_CALENDARS_PATH = `${ROUTES.settings}?tab=calendars`
export const SETTINGS_INVITATIONS_PATH = `${ROUTES.settings}?tab=invitations`
export const SETTINGS_SECURITY_PATH = `${ROUTES.settings}?tab=security`

export const SECTION_PARAM = 'section'

export const ABSENCE_SECTION = 'absence'

export const CALENDAR_ACCOUNTS_SECTION = 'calendarAccounts'

export const SETTINGS_CALENDAR_ACCOUNTS_PATH = `${ROUTES.settings}?${new URLSearchParams({ tab: 'connections', [SECTION_PARAM]: CALENDAR_ACCOUNTS_SECTION })}`

export const SETTINGS_ABSENCE_PATH = `${ROUTES.settings}?${new URLSearchParams({ tab: 'notifications', [SECTION_PARAM]: ABSENCE_SECTION })}`

export const TOKEN_PARAM = 'token'

const REDIRECT_PARAM = 'redirect'

const isSafeRedirect = (path: string | null): path is string =>
  path !== null && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/\\')

export const getRedirectTarget = (searchParams: URLSearchParams) => {
  const target = searchParams.get(REDIRECT_PARAM)
  return isSafeRedirect(target) ? target : ROUTES.calendar
}

export const withRedirect = (route: string, redirectTo: string | null) =>
  isSafeRedirect(redirectTo) && redirectTo !== ROUTES.calendar
    ? `${route}?${new URLSearchParams({ [REDIRECT_PARAM]: redirectTo })}`
    : route
