import { runLogoutHooks } from '../../../utils/logoutHooks.ts'
import type { EventReply } from '../../../domain/event.ts'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  AccountDeletionInput,
  EmailChangeInput,
  AuthContextValue,
  AuthRepository,
  AuthStatus,
  LoginInput,
  PasswordChangeInput,
  PasswordResetInput,
  PasswordResetRequestInput,
  ProfileInput,
  RegisterInput,
  TwoFactorChallenge,
  TwoFactorLoginInput,
  User,
} from '../types/auth.ts'
import { AppError } from '../../../utils/appError.ts'
import { AuthContext } from './AuthContext.ts'
import { useFeatures } from '../../../context/HostContext.ts'

type AuthProviderProps = {
  repository: AuthRepository | null
  children: ReactNode
}

const unavailable = () => Promise.reject(new AppError('unknown'))

const DISABLED_AUTH: AuthRepository = {
  getCurrentUser: async () => null,
  login: unavailable,
  register: unavailable,
  logout: async () => undefined,
  updateProfile: unavailable,
  changePassword: unavailable,
  deleteAccount: unavailable,
  requestPasswordReset: unavailable,
  resetPassword: unavailable,
  verifyEmail: unavailable,
  resendVerificationEmail: unavailable,
}

type Session = {
  status: AuthStatus
  user: User | null
}

const ANONYMOUS: Session = { status: 'anonymous', user: null }

const authenticated = (user: User): Session => ({ status: 'authenticated', user })

const isChallenge = (result: User | TwoFactorChallenge): result is TwoFactorChallenge =>
  'twoFactorRequired' in result && result.twoFactorRequired === true

export function AuthProvider({ repository: configuredRepository, children }: AuthProviderProps) {
  const enabled = configuredRepository !== null
  const repository = configuredRepository ?? DISABLED_AUTH
  const method = repository.method ?? 'password'
  const { socialSignIn } = useFeatures()
  const [session, setSession] = useState<Session>(enabled ? { status: 'loading', user: null } : ANONYMOUS)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    repository
      .getCurrentUser()
      .then((user) => {
        if (!cancelled) setSession(user ? authenticated(user) : ANONYMOUS)
      })
      .catch(() => {
        if (!cancelled) setSession(ANONYMOUS)
      })
    return () => {
      cancelled = true
    }
  }, [repository, enabled])

  const signIn = useCallback(async (request: Promise<User>) => {
    const user = await request
    setSession(authenticated(user))
    return user
  }, [])

  const login = useCallback(
    async (input: LoginInput) => {
      const result = await repository.login(input)
      if (isChallenge(result)) return result
      setSession(authenticated(result))
      return result
    },
    [repository],
  )

  const completeTwoFactorLogin = useCallback(
    (input: TwoFactorLoginInput) =>
      signIn(repository.completeTwoFactorLogin ? repository.completeTwoFactorLogin(input) : unavailable()),
    [repository, signIn],
  )

  const refreshUser = useCallback(async () => {
    const user = await repository.getCurrentUser()
    setSession(user ? authenticated(user) : ANONYMOUS)
  }, [repository])

  const register = useCallback((input: RegisterInput) => signIn(repository.register(input)), [repository, signIn])

  const updateProfile = useCallback(
    (input: ProfileInput) => signIn(repository.updateProfile(input)),
    [repository, signIn],
  )

  const logout = useCallback(async () => {
    try {
      await runLogoutHooks()
      await repository.logout()
    } finally {
      setSession(ANONYMOUS)
    }
  }, [repository])

  const deleteAccount = useCallback(
    async (input: AccountDeletionInput) => {
      await repository.deleteAccount(input)
      setSession(ANONYMOUS)
    },
    [repository],
  )

  const verifyEmail = useCallback(
    async (token: string) => {
      await repository.verifyEmail(token)
      if (session.user) await refreshUser()
    },
    [repository, session.user, refreshUser],
  )

  const accountRequests = useMemo(
    () => ({
      changePassword: (input: PasswordChangeInput) => repository.changePassword(input),
      requestPasswordReset: (input: PasswordResetRequestInput) => repository.requestPasswordReset(input),
      resetPassword: (input: PasswordResetInput) => repository.resetPassword(input),
      resendVerificationEmail: () => repository.resendVerificationEmail(),
      respondToEvent: (token: string, status: EventReply) =>
        repository.respondToEvent ? repository.respondToEvent(token, status) : unavailable(),
      exportData: repository.exportData ? () => repository.exportData!() : null,
      changeEmail: repository.changeEmail ? (input: EmailChangeInput) => repository.changeEmail!(input) : null,
      security: repository.security ?? null,
      social: socialSignIn && method === 'password' ? (repository.social ?? null) : null,
    }),
    [repository, socialSignIn, method],
  )

  const expireSession = useCallback(() => {
    if (method !== 'hostToken') {
      setSession(ANONYMOUS)
      return
    }
    repository
      .getCurrentUser()
      .then((user) => setSession(user ? authenticated(user) : ANONYMOUS))
      .catch(() => setSession(ANONYMOUS))
  }, [method, repository])

  const value = useMemo<AuthContextValue>(
    () => ({
      enabled,
      method,
      ...session,
      ...accountRequests,
      login,
      completeTwoFactorLogin,
      refreshUser,
      register,
      logout,
      updateProfile,
      deleteAccount,
      verifyEmail,
      expireSession,
    }),
    [
      completeTwoFactorLogin,
      refreshUser,
      enabled,
      method,
      session,
      accountRequests,
      login,
      register,
      logout,
      updateProfile,
      deleteAccount,
      verifyEmail,
      expireSession,
    ],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
