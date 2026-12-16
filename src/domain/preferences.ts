import { AUTO_LOCALE, canonicalizeLocale } from '../i18n/locale.ts'
import { isCalendarView, type CalendarView } from './calendarView.ts'
import { timeToMinutes } from '../utils/date.ts'
import { isOneOf } from '../utils/object.ts'
import { HOLIDAYS_AUTO, isHolidaySetting } from './holidays.ts'
import { isTimeZone } from '../utils/timeZone.ts'
import { asRecord } from '../utils/parse.ts'

export const THEMES = ['system', 'light', 'dark', 'black'] as const

export type Theme = (typeof THEMES)[number]

export const AUTO_TIME_ZONE = 'auto'

export const PLANNING_DISTRIBUTIONS = ['even', 'early', 'late'] as const

export type PlanningDistribution = (typeof PLANNING_DISTRIBUTIONS)[number]

export const DAILY_DIGESTS = ['off', 'push', 'email', 'both'] as const

export type DailyDigest = (typeof DAILY_DIGESTS)[number]

export const PLANNING_COUNTRY_AUTO = 'auto'

const PLANNING_COUNTRY_PATTERN = /^[A-Z]{2}$/
const PLANNING_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
export const PLANNING_MIN_WINDOW_MINUTES = 60

export const isPlanningCountry = (value: unknown): value is string =>
  value === PLANNING_COUNTRY_AUTO || (typeof value === 'string' && PLANNING_COUNTRY_PATTERN.test(value))

export const isPlanningTime = (value: unknown): value is string =>
  typeof value === 'string' && PLANNING_TIME_PATTERN.test(value)

export const isPlanningWindow = (start: string, end: string) =>
  isPlanningTime(start) &&
  isPlanningTime(end) &&
  timeToMinutes(end) - timeToMinutes(start) >= PLANNING_MIN_WINDOW_MINUTES

export type Preferences = {
  theme: Theme
  defaultView: CalendarView
  mobileDefaultView: CalendarView
  locale: string
  timeZone: string
  holidays: string
  emailInvites: boolean
  emailChanges: boolean
  emailReminders: boolean
  emailChat: boolean
  emailTaskDue: boolean
  planningDistribution: PlanningDistribution
  planningCountry: string
  planningDayStart: string
  planningDayEnd: string
  shareFreeBusy: boolean
  dailyDigest: DailyDigest
  dailyDigestTime: string
  detectedTimeZone: string | null
  showSecondTimeZone: boolean
  secondTimeZone: string
  showHostEvents: boolean
}

export type PlanningPreferenceKey = 'planningDistribution' | 'planningCountry' | 'planningDayStart' | 'planningDayEnd'

type OptionalPreferenceKey =
  | PlanningPreferenceKey
  | 'shareFreeBusy'
  | 'emailTaskDue'
  | 'dailyDigest'
  | 'dailyDigestTime'
  | 'detectedTimeZone'
  | 'showSecondTimeZone'
  | 'secondTimeZone'
  | 'showHostEvents'

export type StoredPreferences = Omit<Preferences, OptionalPreferenceKey> &
  Partial<Pick<Preferences, OptionalPreferenceKey>>

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'system',
  defaultView: 'week',
  mobileDefaultView: 'day',
  locale: 'auto',
  timeZone: AUTO_TIME_ZONE,
  holidays: HOLIDAYS_AUTO,
  emailInvites: true,
  emailChanges: true,
  emailReminders: false,
  emailChat: true,
  emailTaskDue: true,
  planningDistribution: 'even',
  planningCountry: PLANNING_COUNTRY_AUTO,
  planningDayStart: '08:00',
  planningDayEnd: '20:00',
  shareFreeBusy: true,
  dailyDigest: 'off',
  dailyDigestTime: '07:00',
  detectedTimeZone: null,
  showSecondTimeZone: false,
  secondTimeZone: 'UTC',
  showHostEvents: true,
}

const COMPACT_MAX_WIDTH = 700

export const isCompactWidth = (width: number) => width <= COMPACT_MAX_WIDTH

export const parsePreferences = (value: unknown): Preferences => {
  const {
    theme,
    defaultView,
    mobileDefaultView,
    locale,
    timeZone,
    holidays,
    emailInvites,
    emailChanges,
    emailReminders,
    emailChat,
    emailTaskDue,
    planningDistribution,
    planningCountry,
    planningDayStart,
    planningDayEnd,
    shareFreeBusy,
    dailyDigest,
    dailyDigestTime,
    detectedTimeZone,
    showSecondTimeZone,
    secondTimeZone,
    showHostEvents,
  } = asRecord(value)
  const hasWindow =
    typeof planningDayStart === 'string' &&
    typeof planningDayEnd === 'string' &&
    isPlanningWindow(planningDayStart, planningDayEnd)
  return {
    theme: isOneOf(THEMES, theme) ? theme : DEFAULT_PREFERENCES.theme,
    defaultView: isCalendarView(defaultView) ? defaultView : DEFAULT_PREFERENCES.defaultView,
    mobileDefaultView: isCalendarView(mobileDefaultView) ? mobileDefaultView : DEFAULT_PREFERENCES.mobileDefaultView,
    locale: locale === AUTO_LOCALE ? AUTO_LOCALE : (canonicalizeLocale(locale) ?? DEFAULT_PREFERENCES.locale),
    timeZone: isTimeZone(timeZone) ? timeZone : AUTO_TIME_ZONE,
    holidays: isHolidaySetting(holidays) ? holidays : HOLIDAYS_AUTO,
    emailInvites: typeof emailInvites === 'boolean' ? emailInvites : DEFAULT_PREFERENCES.emailInvites,
    emailChanges: typeof emailChanges === 'boolean' ? emailChanges : DEFAULT_PREFERENCES.emailChanges,
    emailReminders: typeof emailReminders === 'boolean' ? emailReminders : DEFAULT_PREFERENCES.emailReminders,
    emailChat: typeof emailChat === 'boolean' ? emailChat : DEFAULT_PREFERENCES.emailChat,
    emailTaskDue: typeof emailTaskDue === 'boolean' ? emailTaskDue : DEFAULT_PREFERENCES.emailTaskDue,
    planningDistribution: isOneOf(PLANNING_DISTRIBUTIONS, planningDistribution)
      ? planningDistribution
      : DEFAULT_PREFERENCES.planningDistribution,
    planningCountry: isPlanningCountry(planningCountry) ? planningCountry : PLANNING_COUNTRY_AUTO,
    planningDayStart: hasWindow ? planningDayStart : DEFAULT_PREFERENCES.planningDayStart,
    planningDayEnd: hasWindow ? planningDayEnd : DEFAULT_PREFERENCES.planningDayEnd,
    shareFreeBusy: typeof shareFreeBusy === 'boolean' ? shareFreeBusy : DEFAULT_PREFERENCES.shareFreeBusy,
    dailyDigest: isOneOf(DAILY_DIGESTS, dailyDigest) ? dailyDigest : DEFAULT_PREFERENCES.dailyDigest,
    dailyDigestTime: isPlanningTime(dailyDigestTime) ? dailyDigestTime : DEFAULT_PREFERENCES.dailyDigestTime,
    detectedTimeZone: isTimeZone(detectedTimeZone) ? detectedTimeZone : null,
    showSecondTimeZone:
      typeof showSecondTimeZone === 'boolean' ? showSecondTimeZone : DEFAULT_PREFERENCES.showSecondTimeZone,
    secondTimeZone: isTimeZone(secondTimeZone) ? secondTimeZone : DEFAULT_PREFERENCES.secondTimeZone,
    showHostEvents: typeof showHostEvents === 'boolean' ? showHostEvents : DEFAULT_PREFERENCES.showHostEvents,
  }
}

export const getStartView = ({ defaultView, mobileDefaultView }: Preferences, isMobile: boolean) =>
  isMobile ? mobileDefaultView : defaultView
