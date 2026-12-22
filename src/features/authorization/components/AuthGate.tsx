import type { ReactNode } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { getRedirectTarget, ROUTES, SETTINGS_CALENDAR_ACCOUNTS_PATH, withRedirect } from '../../../config/routes.ts'
import { OAUTH_CONNECTED, OAUTH_RESULT_PARAM } from '../../../utils/oauth.ts'
import { useAuth } from '../hooks/useAuth.ts'

type AuthGateProps = {
  access: 'guest' | 'any' | 'account'
  children: ReactNode
}

const guestTarget = (searchParams: URLSearchParams) => {
  const calendars = searchParams.get(OAUTH_RESULT_PARAM)
  return calendars && calendars !== OAUTH_CONNECTED
    ? `${SETTINGS_CALENDAR_ACCOUNTS_PATH}&${new URLSearchParams({ [OAUTH_RESULT_PARAM]: calendars })}`
    : getRedirectTarget(searchParams)
}

export function AuthGate({ access, children }: AuthGateProps) {
  const { enabled, method, user } = useAuth()
  const [searchParams] = useSearchParams()
  const location = useLocation()

  const usesPassword = method === 'password'
  if (!enabled) return <Navigate to={ROUTES.calendar} replace />
  if (access === 'guest' && !usesPassword) return <Navigate to={ROUTES.calendar} replace />
  if (access === 'account' && !user)
    return <Navigate to={usesPassword ? withRedirect(ROUTES.login, location.pathname) : ROUTES.calendar} replace />
  if (access === 'guest' && user) return <Navigate to={guestTarget(searchParams)} replace />
  return children
}
