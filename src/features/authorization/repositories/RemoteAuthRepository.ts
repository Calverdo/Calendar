import { parseEventResponse, type EventReply } from '../../../domain/event.ts'
import { ApiError, isApiError } from '../../../utils/apiError.ts'
import type { ErrorCode } from '../../../utils/appError.ts'
import { encodePathSegment, type ApiClient } from '../../../utils/api.ts'
import { parseAuthorizationUrl, parseOAuthProviders } from '../../../utils/oauth.ts'
import { requireValue } from '../../../utils/parse.ts'
import { parseIdentities } from '../utils/social.ts'
import type {
  AccountDeletionInput,
  AuthRepository,
  EmailChangeInput,
  LoginInput,
  PasswordChangeInput,
  PasswordResetInput,
  PasswordResetRequestInput,
  ProfileInput,
  RegisterInput,
  SecurityActions,
  SocialActions,
  SocialStart,
  TwoFactorChallenge,
  TwoFactorDisableInput,
  TwoFactorLoginInput,
  TwoFactorSetup,
  TwoFactorState,
  User,
  UserSession,
} from '../types/auth.ts'

const AUTH_PATH = '/auth'
const ME_PATH = `${AUTH_PATH}/me`

type StatusCodes = Partial<Record<number, ErrorCode>>

const withCode = (error: unknown, codes: StatusCodes) => {
  if (!isApiError(error) || error.status === null || error.code) return error
  const code = codes[error.status]
  if (!code) return error
  return new ApiError(error.message, { kind: error.kind, code, status: error.status, body: error.body, cause: error })
}

const translateErrors = async <T>(request: Promise<T>, codes: StatusCodes) => {
  try {
    return await request
  } catch (error) {
    throw withCode(error, codes)
  }
}

export class RemoteAuthRepository implements AuthRepository {
  readonly method = 'password'
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  async getCurrentUser() {
    try {
      return await this.#api.get<User>(ME_PATH)
    } catch (error) {
      if (isApiError(error) && error.isUnauthorized) return null
      throw error
    }
  }

  login(input: LoginInput) {
    return translateErrors(this.#api.post<User | TwoFactorChallenge>(`${AUTH_PATH}/login`, input), {
      401: 'invalidCredentials',
    })
  }

  completeTwoFactorLogin(input: TwoFactorLoginInput) {
    return translateErrors(this.#api.post<User>(`${AUTH_PATH}/login/two-factor`, input), {
      400: 'invalidTwoFactorCode',
      410: 'twoFactorExpired',
    })
  }

  readonly security: SecurityActions = {
    getTwoFactorState: () => this.#api.get<TwoFactorState>(`${AUTH_PATH}/two-factor`),
    startTwoFactorSetup: (input) =>
      translateErrors(this.#api.post<TwoFactorSetup>(`${AUTH_PATH}/two-factor/setup`, input), {
        403: 'wrongPassword',
      }),
    confirmTwoFactor: async (code) =>
      (
        await translateErrors(
          this.#api.post<{ recoveryCodes: string[] }>(`${AUTH_PATH}/two-factor/confirm`, { code }),
          { 400: 'invalidTwoFactorCode' },
        )
      ).recoveryCodes,
    renewRecoveryCodes: async (input) =>
      (
        await translateErrors(
          this.#api.post<{ recoveryCodes: string[] }>(`${AUTH_PATH}/two-factor/recovery-codes`, input),
          { 403: 'wrongPassword' },
        )
      ).recoveryCodes,
    disableTwoFactor: (input: TwoFactorDisableInput) =>
      translateErrors(this.#api.request<void>('DELETE', `${AUTH_PATH}/two-factor`, { body: input }), {
        400: 'invalidTwoFactorCode',
        403: 'wrongPassword',
      }),
    listSessions: () => this.#api.get<UserSession[]>(`${AUTH_PATH}/sessions`),
    endSession: (id) => this.#api.delete(`${AUTH_PATH}/sessions/${encodePathSegment(id)}`),
    endOtherSessions: () => this.#api.delete(`${AUTH_PATH}/sessions`),
  }

  readonly social: SocialActions = {
    listProviders: async () => parseOAuthProviders(await this.#api.get<unknown>(`${AUTH_PATH}/oauth-providers`)),
    start: async (input: SocialStart) =>
      requireValue(
        parseAuthorizationUrl(
          await translateErrors(this.#api.post<unknown>(`${AUTH_PATH}/oauth`, input), { 403: 'wrongPassword' }),
        ),
      ),
    listIdentities: async () => parseIdentities(await this.#api.get<unknown>(`${AUTH_PATH}/identities`)),
    removeIdentity: (id, input) =>
      translateErrors(
        this.#api.request<void>('DELETE', `${AUTH_PATH}/identities/${encodePathSegment(id)}`, { body: input }),
        { 403: 'wrongPassword' },
      ),
  }

  register(input: RegisterInput) {
    return translateErrors(this.#api.post<User>(`${AUTH_PATH}/register`, input), {
      409: 'emailTaken',
    })
  }

  async logout() {
    await this.#api.post<void>(`${AUTH_PATH}/logout`)
  }

  updateProfile(input: ProfileInput) {
    return this.#api.patch<User>(ME_PATH, input)
  }

  changePassword(input: PasswordChangeInput) {
    return translateErrors(this.#api.post<void>(`${ME_PATH}/password`, input), {
      403: 'wrongCurrentPassword',
    })
  }

  changeEmail(input: EmailChangeInput) {
    return translateErrors(this.#api.post<void>(`${ME_PATH}/email`, input), {
      403: 'wrongPassword',
      409: 'emailTaken',
    })
  }

  deleteAccount(input: AccountDeletionInput) {
    return translateErrors(this.#api.request<void>('DELETE', ME_PATH, { body: input }), {
      403: 'wrongPassword',
      409: 'soleOwner',
    })
  }

  exportData() {
    return this.#api.get<Blob>(`${ME_PATH}/export`, { responseType: 'blob' })
  }

  async requestPasswordReset(input: PasswordResetRequestInput) {
    await this.#api.post<void>(`${AUTH_PATH}/password-reset`, input)
  }

  resetPassword(input: PasswordResetInput) {
    return translateErrors(this.#api.post<void>(`${AUTH_PATH}/password-reset/confirm`, input), {
      410: 'invalidResetLink',
    })
  }

  verifyEmail(token: string) {
    return translateErrors(this.#api.post<void>(`${AUTH_PATH}/verify-email`, { token }), {
      409: 'emailTaken',
      410: 'invalidLink',
    })
  }

  async resendVerificationEmail() {
    await this.#api.post<void>(`${AUTH_PATH}/verify-email/resend`)
  }

  async respondToEvent(token: string, status: EventReply) {
    return parseEventResponse(
      await translateErrors(this.#api.post<unknown>('/events/email-response', { token, status }), {
        410: 'invalidLink',
      }),
    )
  }
}
