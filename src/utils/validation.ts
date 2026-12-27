import type { Messages } from '../i18n/index.ts'
import { isEmailAddress } from './email.ts'

export { EMAIL_MAX_LENGTH } from './email.ts'

export type FieldErrors<T> = Partial<Record<keyof T, string>>

export const hasFieldErrors = (errors: object) => Object.values(errors).some(Boolean)

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

export const validateEmail = (email: string, m: Messages) => {
  if (!email) return m.validation.emailRequired
  if (!isEmailAddress(email)) return m.validation.emailInvalid
  return undefined
}
