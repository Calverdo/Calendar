import { addDaysToISODate, isISODate, isTime, MINUTES_PER_DAY, minutesToTime, timeToMinutes } from '../utils/date.ts'
import { convertWallTime, isTimeZone, toInstant, type WallTime } from '../utils/timeZone.ts'
import {
  createRecurrence,
  getISODateWeekday,
  getWeekdayOrdinal,
  RECURRENCE_COUNT_MAX,
  type Recurrence,
} from './recurrence.ts'
import { isRule, normalizeRule, splitRuleParts, toSimpleRecurrence } from './rrule.ts'
import { timeZonesOf, vtimezoneLines } from './vtimezone.ts'

const LINE_LIMIT = 75
const MAX_DEPTH = 8
const WEEKDAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']

export class CalendarDataError extends Error {}

export type ICalProperty = { name: string; params: Record<string, string>; value: string }

export type ICalComponent = { name: string; properties: ICalProperty[]; children: ICalComponent[] }

export type ICalTime = WallTime & { allDay: boolean; timeZone: string | null }

export type ICalZones = ReadonlyMap<string, string>

type TimedItem = { allDay: boolean; timeZone: string | null; startDate: string }

export const NO_ZONES: ICalZones = new Map()

export const escapeText = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

export const textLine = (name: string, value: string) => (value ? [`${name}:${escapeText(value)}`] : [])

export const textListLine = (name: string, values: readonly string[]) =>
  values.length > 0 ? [`${name}:${values.map(escapeText).join(',')}`] : []

export const unescapeText = (value: string) =>
  value.replace(/\\([\\;,nN])/g, (_, char: string) => (char === 'n' || char === 'N' ? '\n' : char))

export const splitTextList = (value: string) => {
  const items: string[] = []
  let current = ''
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if (char === '\\' && index + 1 < value.length) {
      current += char + value[index + 1]
      index += 1
    } else if (char === ',') {
      items.push(current)
      current = ''
    } else current += char
  }
  items.push(current)
  return items
}

export const foldLine = (line: string) => {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let current = ''
  let bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > (parts.length === 0 ? LINE_LIMIT : LINE_LIMIT - 1)) {
      parts.push(current)
      current = char
      bytes = size
    } else {
      current += char
      bytes += size
    }
  }
  parts.push(current)
  return parts.join('\r\n ')
}

export const unfoldLines = (text: string) =>
  text
    .replace(/\r?\n[ \t]/g, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')

const compactDate = (isoDate: string) => isoDate.replaceAll('-', '')

const compactDateTime = (isoDate: string, time: string) => `${compactDate(isoDate)}T${time.replace(':', '')}00`

export const utcStamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')

const formatTime = ({ allDay, timeZone }: Omit<TimedItem, 'startDate'>, date: string, time: string) => {
  if (allDay) return { params: ';VALUE=DATE', value: compactDate(date) }
  if (timeZone === 'UTC') return { params: '', value: `${compactDateTime(date, time)}Z` }
  return { params: timeZone ? `;TZID=${timeZone}` : '', value: compactDateTime(date, time) }
}

export const timeLine = (name: string, item: Omit<TimedItem, 'startDate'>, date: string, time: string) => {
  const { params, value } = formatTime(item, date, time)
  return `${name}${params}:${value}`
}

const formatUntil = ({ allDay, timeZone }: TimedItem, until: string) => {
  if (allDay) return compactDate(until)
  if (!timeZone) return compactDateTime(until, '23:59')
  return utcStamp(new Date(toInstant({ date: until, time: '23:59' }, timeZone)))
}

export const formatRRule = (item: TimedItem & { recurrence: Recurrence | null }) => {
  const { recurrence, startDate } = item
  if (!recurrence) return null
  const { rule, frequency, interval, weekdays, monthlyMode, until, count } = recurrence
  const parts = rule !== null ? [rule] : [`FREQ=${frequency.toUpperCase()}`]
  if (rule === null) {
    if (interval > 1) parts.push(`INTERVAL=${interval}`)
    if (frequency === 'weekly' && weekdays.length > 0)
      parts.push(`BYDAY=${weekdays.map((day) => WEEKDAY_CODES[day]).join(',')}`)
    if (frequency === 'monthly' && monthlyMode !== 'dayOfMonth') {
      const ordinal = monthlyMode === 'lastWeekdayOfMonth' ? -1 : getWeekdayOrdinal(startDate)
      parts.push(`BYDAY=${ordinal}${WEEKDAY_CODES[getISODateWeekday(startDate)]}`)
    }
  }
  if (until) parts.push(`UNTIL=${formatUntil(item, until)}`)
  else if (count) parts.push(`COUNT=${count}`)
  return parts.join(';')
}

export const formatTrigger = (minutes: number) => {
  if (minutes === 0) return 'PT0M'
  return minutes % MINUTES_PER_DAY === 0 ? `-P${minutes / MINUTES_PER_DAY}D` : `-PT${minutes}M`
}

export const formatCalendar = (
  product: string,
  {
    properties = [],
    items = [],
    body,
  }: { properties?: readonly string[]; items?: readonly TimedItem[]; body: string[] },
) =>
  `${[
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Rokoyfa//${product}//EN`,
    'CALSCALE:GREGORIAN',
    ...properties,
    ...[...timeZonesOf(items)].flatMap(([timeZone, year]) => vtimezoneLines(timeZone, year)),
    ...body,
    'END:VCALENDAR',
  ]
    .map(foldLine)
    .join('\r\n')}\r\n`

const PROPERTY_HEAD = /^([^:;]+)((?:;[^=;:]+=(?:"[^"]*"|[^";:]*))*):(.*)$/
const PARAM = /;([^=;:]+)=("[^"]*"|[^";:]*)/g

const parseProperty = (line: string): ICalProperty | null => {
  const match = PROPERTY_HEAD.exec(line)
  if (!match) return null
  const params: Record<string, string> = {}
  for (const [, name, value] of match[2].matchAll(PARAM)) params[name.toUpperCase()] = value.replace(/^"|"$/g, '')
  return { name: match[1].toUpperCase(), params, value: match[3] }
}

export const parseComponents = (text: string) => {
  const root: ICalComponent = { name: 'ROOT', properties: [], children: [] }
  const stack = [root]
  for (const line of unfoldLines(text)) {
    const property = parseProperty(line)
    if (!property) continue
    const current = stack[stack.length - 1]
    if (property.name === 'BEGIN') {
      if (stack.length > MAX_DEPTH) throw new CalendarDataError('Too deeply nested')
      const child: ICalComponent = { name: property.value.trim().toUpperCase(), properties: [], children: [] }
      current.children.push(child)
      stack.push(child)
    } else if (property.name === 'END') {
      if (stack.length > 1) stack.pop()
    } else current.properties.push(property)
  }
  return root
}

export const tryParseComponents = (text: string) => {
  try {
    return parseComponents(text)
  } catch (error) {
    if (error instanceof CalendarDataError) return null
    throw error
  }
}

export const findProperty = ({ properties }: ICalComponent, name: string) =>
  properties.find((property) => property.name === name)

export const listProperties = ({ properties }: ICalComponent, name: string) =>
  properties.filter((property) => property.name === name)

export const listComponents = ({ children }: ICalComponent, name: string) =>
  children.filter((component) => component.name === name)

export const parseText = (component: ICalComponent, name: string, maxLength: number) =>
  unescapeText(findProperty(component, name)?.value ?? '')
    .trim()
    .slice(0, maxLength)

export const parseTextList = (component: ICalComponent, name: string, maxLength: number) => {
  const items = listProperties(component, name)
    .flatMap(({ value }) => splitTextList(value))
    .map((item) => unescapeText(item).trim().replace(/\s+/g, ' ').slice(0, maxLength))
    .filter((item) => item !== '')
  const keys = items.map((item) => item.toLocaleLowerCase())
  return items.filter((_, index) => keys.indexOf(keys[index]) === index)
}

export const parseZones = (calendar: ICalComponent): ICalZones =>
  new Map(
    listComponents(calendar, 'VTIMEZONE').flatMap((component) => {
      const tzid = findProperty(component, 'TZID')?.value.trim()
      const location = findProperty(component, 'X-LIC-LOCATION')?.value.trim()
      return tzid && location && isTimeZone(location) ? [[tzid, location] as const] : []
    }),
  )

const DATE_TIME = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/

export const parseTime = (
  { params, value }: Pick<ICalProperty, 'params' | 'value'>,
  zones: ICalZones = NO_ZONES,
): ICalTime | null => {
  const match = DATE_TIME.exec(value.trim())
  if (!match) return null
  const [, year, month, day, hours, minutes, , utc] = match
  const date = `${year}-${month}-${day}`
  if (!isISODate(date)) return null
  if (params.VALUE === 'DATE' || hours === undefined) return { date, time: '00:00', allDay: true, timeZone: null }
  const time = `${hours}:${minutes}`
  if (!isTime(time)) return null
  const timeZone = utc ? 'UTC' : isTimeZone(params.TZID) ? params.TZID : (zones.get(params.TZID) ?? null)
  return { date, time, allDay: false, timeZone }
}

export const inZoneOf = (value: ICalTime, target: ICalTime): ICalTime =>
  value.allDay || target.allDay || !value.timeZone || !target.timeZone || value.timeZone === target.timeZone
    ? value
    : { ...value, ...convertWallTime(value, value.timeZone, target.timeZone), timeZone: target.timeZone }

const DURATION = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/

export const parseDurationMinutes = (value: string) => {
  const match = DURATION.exec(value.trim())
  if (!match) return null
  const [weeks, days, hours, minutes] = match.slice(2).map((part) => Number(part ?? 0))
  const total = (weeks * 7 + days) * MINUTES_PER_DAY + hours * 60 + minutes
  return match[1] === '-' ? -total : total
}

export const addMinutes = ({ date, time }: WallTime, minutes: number): WallTime => {
  const total = timeToMinutes(time) + minutes
  const days = Math.floor(total / MINUTES_PER_DAY)
  return { date: addDaysToISODate(date, days), time: minutesToTime(total - days * MINUTES_PER_DAY) }
}

const parseUntil = (value: string, start: ICalTime) => {
  const parsed = parseTime({ params: {}, value })
  if (!parsed) return null
  if (parsed.allDay || start.allDay) return parsed.date
  const local = inZoneOf(parsed, start)
  return local.time < start.time ? addDaysToISODate(local.date, -1) : local.date
}

export const parseRRule = (value: string, start: ICalTime): Recurrence | null => {
  const rule = normalizeRule(value)
  const result = toSimpleRecurrence(rule, start.date)
  if (!result) return null
  const parts = splitRuleParts(value)
  const countValue = parts.get('COUNT')
  const untilValue = parts.get('UNTIL')
  const count = countValue ? Math.min(Math.max(Number(countValue) || 1, 1), RECURRENCE_COUNT_MAX) : null
  const until = untilValue && count === null ? parseUntil(untilValue, start) : null
  return {
    ...createRecurrence('daily', start.date),
    ...result.simple,
    until: until && until >= start.date ? until : null,
    count,
    rule: result.exact || !isRule(rule) ? null : rule,
  }
}
