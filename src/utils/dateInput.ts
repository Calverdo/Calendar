import { daysInMonth, isTime, minutesToTime, MINUTES_PER_DAY, timeToMinutes, toISODate } from './date.ts'

type DatePart = 'day' | 'month' | 'year'

const LATIN_DIGITS = { calendar: 'gregory', numberingSystem: 'latn' } as const
const DATE_PARTS: readonly string[] = ['day', 'month', 'year'] satisfies DatePart[]
const REFERENCE_DATE = new Date(2000, 10, 22, 13, 5)

const dateFormat = (locale: string) =>
  new Intl.DateTimeFormat(locale, { ...LATIN_DIGITS, day: '2-digit', month: '2-digit', year: 'numeric' })

const timeFormat = (locale: string) => {
  const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
  const is12Hours = hourCycle === 'h11' || hourCycle === 'h12'
  return new Intl.DateTimeFormat(locale, {
    ...LATIN_DIGITS,
    hour: is12Hours ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: is12Hours ? 'h12' : 'h23',
  })
}

const partOrder = (locale: string) =>
  dateFormat(locale)
    .formatToParts(REFERENCE_DATE)
    .map(({ type }) => type)
    .filter((type): type is DatePart => DATE_PARTS.includes(type))

const languageOf = (locale: string) => locale.split('-')[0].toLowerCase()

export const usesFormatOf = (locale: string, browserLocale: string) => {
  try {
    return (
      languageOf(locale) === languageOf(browserLocale) &&
      dateFormat(locale).format(REFERENCE_DATE) === dateFormat(browserLocale).format(REFERENCE_DATE) &&
      timeFormat(locale).format(REFERENCE_DATE) === timeFormat(browserLocale).format(REFERENCE_DATE)
    )
  } catch {
    return true
  }
}

export const formatDateInput = (isoDate: string, locale: string) => {
  const [year, month, day] = isoDate.split('-').map(Number)
  return year && month && day ? dateFormat(locale).format(new Date(year, month - 1, day)) : ''
}

export const formatTimeInput = (time: string, locale: string) => {
  if (!isTime(time)) return ''
  const minutes = timeToMinutes(time)
  return timeFormat(locale).format(new Date(2000, 0, 3, Math.floor(minutes / 60), minutes % 60))
}

const toDate = (year: number, month: number, day: number) =>
  month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month - 1)
    ? toISODate(new Date(year, month - 1, day))
    : null

const splitDigits = (digits: string, order: readonly DatePart[]) => {
  if (digits.length !== 6 && digits.length !== 8) return [digits]
  const parts: string[] = []
  let start = 0
  for (const part of order) {
    const length = part === 'year' ? digits.length - 4 : 2
    parts.push(digits.slice(start, start + length))
    start += length
  }
  return parts
}

export const parseDateInput = (text: string, locale: string, today: string, { complete = false } = {}) => {
  const iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(text)
  if (iso) return toDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const order = partOrder(locale)
  const found = text.match(/\d+/g) ?? []
  const numbers = found.length === 1 ? splitDigits(found[0], order) : found
  if (numbers.length !== 3 && (complete || numbers.length !== 2)) return null
  const used = numbers.length === 3 ? order : order.filter((part) => part !== 'year')
  const valueOf = (part: DatePart) => numbers[used.indexOf(part)]
  const yearText = numbers.length === 3 ? valueOf('year') : today.slice(0, 4)
  if (yearText.length !== 4 && (complete || yearText.length !== 2)) return null
  const year = Number(yearText) + (yearText.length === 2 ? 2000 : 0)
  return toDate(year, Number(valueOf('month')), Number(valueOf('day')))
}

const TIME_TEXT = /^\s*(\d{1,2})(?:\s*[:.,h]\s*(\d{2})|(\d{2}))?\s*(?:h|uhr)?\s*([ap])?[\s.]*m?\.?\s*$/i

export const parseTimeInput = (text: string, { complete = false } = {}) => {
  const match = TIME_TEXT.exec(text)
  if (!match) return null
  const minuteText = match[2] ?? match[3]
  if (complete && minuteText === undefined) return null
  const half = match[4]?.toLowerCase()
  const hour = Number(match[1])
  const minute = Number(minuteText ?? 0)
  if (minute > 59 || hour > 23 || (half && (hour < 1 || hour > 12))) return null
  return minutesToTime((half ? (hour % 12) + (half === 'p' ? 12 : 0) : hour) * 60 + minute)
}

export const shiftTime = (time: string, minutes: number) =>
  minutesToTime((timeToMinutes(time) + minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY)
