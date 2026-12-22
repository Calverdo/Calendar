import { useState } from 'react'
import { useLocation } from 'react-router'
import { ROUTES, withRedirect } from '../../../config/routes.ts'
import { useAuth } from './useAuth.ts'

export function useSignInRedirect(needsAccount: boolean) {
  const { enabled, method, user } = useAuth()
  const { pathname, search } = useLocation()
  const [openedAsGuest] = useState(user === null)
  if (user || !enabled || method !== 'password') return null
  if (!openedAsGuest) return ROUTES.calendar
  return needsAccount ? withRedirect(ROUTES.login, pathname + search) : null
}
