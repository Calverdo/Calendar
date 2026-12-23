import { addDaysToISODate, MINUTES_PER_DAY } from '../utils/date.ts'
import { isPresent } from '../utils/parse.ts'
import { isWebUrl } from '../utils/url.ts'
import { CATEGORY_NAME_MAX_LENGTH } from './category.ts'
import type { Attendee, AttendeeStatus, CalendarEvent, EventLink } from './event.ts'
import {
  EVENT_DESCRIPTION_MAX_LENGTH,
  EVENT_LINK_LABEL_MAX_LENGTH,
  EVENT_LINK_URL_MAX_LENGTH,
  EVENT_LOCATION_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
  MAX_ATTENDEES,
  MAX_EVENT_LINKS,
  MAX_REMINDER_MINUTES,
  MAX_REMINDERS,
} from './eventLimits.ts'
import {
  addMinutes,
  escapeText,
  findProperty,
  formatRRule,
  formatTrigger,
  inZoneOf,
  listComponents,
  listProperties,
  NO_ZONES,
  parseDurationMinutes,
  parseRRule,
  parseText,
  parseTextList,
  parseTime,
  textLine,
  textListLine,
  timeLine,
  type ICalComponent,
  type ICalProperty,
  type ICalTime,
  type ICalZones,
} from './icalText.ts'
import { createRecurrence, type Recurrence } from './recurrence.ts'
import { RECURRENCE_DATES_MAX } from './rrule.ts'

const PARTSTATS: Record<AttendeeStatus, string> = {
  needsAction: 'NEEDS-ACTION',
  accepted: 'ACCEPTED',
  tentative: 'TENTATIVE',
  declined: 'DECLINED',
}
const STATUS_BY_PARTSTAT = new Map(
  Object.entries(PARTSTATS).map(([status, partstat]) => [partstat, status as AttendeeStatus]),
)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ATTENDEE_NAME_MAX_LENGTH = 100
const DEFAULT_DURATION_MINUTES = 60

export const UNTITLED = '–'

export type ICalEvent = Pick<
  CalendarEvent,
  | 'uid'
  | 'title'
  | 'location'
  | 'description'
  | 'links'
  | 'startDate'
  | 'start'
  | 'endDate'
  | 'end'
  | 'allDay'
  | 'timeZone'
  | 'recurrence'
  | 'excludedDates'
  | 'attendees'
  | 'visibility'
>

export type WritableICalEvent = ICalEvent & {
  originalDate: string | null
  meeting?: { joinUrl: string } | null
}

export type EventLinesOptions = {
  stamp: string
  series?: Pick<CalendarEvent, 'uid' | 'allDay' | 'timeZone' | 'start'>
  reminders?: readonly number[]
  categories?: readonly string[]
  overrideDates?: ReadonlySet<string>
  extra?: readonly string[]
}

const quoteParam = (name: string, value: string) => (value ? `;${name}="${value.replace(/"/g, "'")}"` : '')

export const eventLines = (
  event: WritableICalEvent,
  { stamp, series, reminders = [], categories = [], overrideDates, extra = [] }: EventLinesOptions,
) => {
  const rule = formatRRule(event)
  return [
    'BEGIN:VEVENT',
    `UID:${series?.uid ?? event.uid}`,
    `DTSTAMP:${stamp}`,
    timeLine('DTSTART', event, event.startDate, event.start),
    timeLine('DTEND', event, event.allDay ? addDaysToISODate(event.endDate, 1) : event.endDate, event.end),
    `SUMMARY:${escapeText(event.title)}`,
    `CLASS:${event.visibility === 'public' ? 'PUBLIC' : 'PRIVATE'}`,
    ...(series && event.originalDate ? [timeLine('RECURRENCE-ID', series, event.originalDate, series.start)] : []),
    ...textLine('LOCATION', event.location),
    ...textLine('DESCRIPTION', event.description),
    ...textListLine('CATEGORIES', categories),
    ...event.links.map(
      ({ url, label }, index) => `${index === 0 ? 'URL' : 'ATTACH'}${quoteParam('LABEL', label)}:${url}`,
    ),
    ...(event.meeting?.joinUrl ? [`CONFERENCE;VALUE=URI;FEATURE=VIDEO:${event.meeting.joinUrl}`] : []),
    ...extra,
    ...(rule ? [`RRULE:${rule}`] : []),
    ...(event.recurrence?.dates ?? []).map((date) => timeLine('RDATE', event, date, event.start)),
    ...event.excludedDates
      .filter((date) => !overrideDates?.has(date))
      .map((date) => timeLine('EXDATE', event, date, event.start)),
    ...event.attendees.map(
      ({ name, status, email }) => `ATTENDEE${quoteParam('CN', name)};PARTSTAT=${PARTSTATS[status]}:mailto:${email}`,
    ),
    ...reminders.flatMap((minutes) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:${formatTrigger(minutes)}`,
      'END:VALARM',
    ]),
    'END:VEVENT',
  ]
}

export const overrideDatesOf = (events: readonly Pick<CalendarEvent, 'seriesId' | 'originalDate'>[]) => {
  const dates = new Map<string, Set<string>>()
  for (const { seriesId, originalDate } of events)
    if (seriesId && originalDate) dates.set(seriesId, (dates.get(seriesId) ?? new Set()).add(originalDate))
  return dates
}

const parseAttendee = ({ params, value }: ICalProperty): Attendee | null => {
  const email = value
    .trim()
    .replace(/^mailto:/i, '')
    .trim()
    .toLowerCase()
  if (!EMAIL_PATTERN.test(email)) return null
  return {
    email,
    name: (params.CN ?? '').trim().slice(0, ATTENDEE_NAME_MAX_LENGTH),
    status: STATUS_BY_PARTSTAT.get(params.PARTSTAT?.toUpperCase() ?? '') ?? 'needsAction',
  }
}

const parseLink = ({ params, value }: ICalProperty): EventLink | null => {
  const url = value.trim()
  if (params.VALUE === 'BINARY' || params.ENCODING || url.length > EVENT_LINK_URL_MAX_LENGTH || !isWebUrl(url))
    return null
  return { url, label: (params.LABEL ?? '').trim().slice(0, EVENT_LINK_LABEL_MAX_LENGTH) }
}

const parseReminder = (alarm: ICalComponent) => {
  const trigger = findProperty(alarm, 'TRIGGER')
  if (!trigger || trigger.params.VALUE === 'DATE-TIME' || trigger.params.RELATED === 'END') return null
  const minutes = parseDurationMinutes(trigger.value)
  return minutes !== null && minutes <= 0 && -minutes <= MAX_REMINDER_MINUTES ? Math.abs(minutes) : null
}

const parseEnd = (component: ICalComponent, start: ICalTime, zones: ICalZones) => {
  const endProperty = findProperty(component, 'DTEND')
  const durationProperty = findProperty(component, 'DURATION')
  const end = endProperty ? parseTime(endProperty, zones) : null
  const duration = durationProperty ? parseDurationMinutes(durationProperty.value) : null
  if (start.allDay) {
    const days = Math.max(Math.round((duration ?? MINUTES_PER_DAY) / MINUTES_PER_DAY), 1)
    const exclusiveEnd = end?.date ?? addDaysToISODate(start.date, days)
    return { date: exclusiveEnd > start.date ? addDaysToISODate(exclusiveEnd, -1) : start.date, time: '00:00' }
  }
  const local = end
    ? inZoneOf(end, start)
    : addMinutes(start, duration && duration > 0 ? duration : DEFAULT_DURATION_MINUTES)
  return `${local.date}T${local.time}` <= `${start.date}T${start.time}`
    ? addMinutes(start, DEFAULT_DURATION_MINUTES)
    : local
}

const parseDates = (component: ICalComponent, name: string, start: ICalTime, zones: ICalZones) =>
  [
    ...new Set(
      listProperties(component, name)
        .filter(({ params }) => params.VALUE !== 'PERIOD')
        .flatMap(({ params, value }) => value.split(',').map((item) => parseTime({ params, value: item }, zones)))
        .filter(isPresent)
        .map((time) => inZoneOf(time, start).date),
    ),
  ].sort()

const parseEventRecurrence = (component: ICalComponent, start: ICalTime, zones: ICalZones): Recurrence | null => {
  const rule = findProperty(component, 'RRULE')
  const recurrence = rule ? parseRRule(rule.value, start) : null
  const dates = parseDates(component, 'RDATE', start, zones)
    .filter((date) => date > start.date)
    .slice(0, RECURRENCE_DATES_MAX)
  if (recurrence) return { ...recurrence, dates }
  return dates.length > 0 ? { ...createRecurrence('daily', start.date), count: 1, dates } : null
}

export type ParsedICalEvent = {
  event: ICalEvent
  start: ICalTime
  recurrenceId: ICalTime | null
  categoryNames: string[]
  color: string | null
  reminders: number[]
}

export const parseEvent = (component: ICalComponent, zones: ICalZones = NO_ZONES): ParsedICalEvent | null => {
  const startProperty = findProperty(component, 'DTSTART')
  const start = startProperty ? parseTime(startProperty, zones) : null
  if (!start) return null
  const end = parseEnd(component, start, zones)
  const recurrence = parseEventRecurrence(component, start, zones)
  const recurrenceId = findProperty(component, 'RECURRENCE-ID')
  const links = [...listProperties(component, 'URL'), ...listProperties(component, 'ATTACH')]
    .map(parseLink)
    .filter(isPresent)
  const reminders = listComponents(component, 'VALARM').map(parseReminder).filter(isPresent)
  return {
    start,
    recurrenceId: recurrenceId ? parseTime(recurrenceId, zones) : null,
    categoryNames: parseTextList(component, 'CATEGORIES', CATEGORY_NAME_MAX_LENGTH),
    color: findProperty(component, 'COLOR')?.value.trim().toLowerCase() || null,
    reminders: [...new Set(reminders)].sort((a, b) => a - b).slice(0, MAX_REMINDERS),
    event: {
      uid: findProperty(component, 'UID')?.value.trim() ?? '',
      title: parseText(component, 'SUMMARY', EVENT_TITLE_MAX_LENGTH) || UNTITLED,
      location: parseText(component, 'LOCATION', EVENT_LOCATION_MAX_LENGTH),
      description: parseText(component, 'DESCRIPTION', EVENT_DESCRIPTION_MAX_LENGTH),
      links: links
        .filter((link, index) => links.findIndex(({ url }) => url === link.url) === index)
        .slice(0, MAX_EVENT_LINKS),
      startDate: start.date,
      start: start.time,
      endDate: end.date,
      end: end.time,
      allDay: start.allDay,
      timeZone: start.timeZone,
      recurrence,
      excludedDates: recurrence ? parseDates(component, 'EXDATE', start, zones) : [],
      attendees: listProperties(component, 'ATTENDEE').map(parseAttendee).filter(isPresent).slice(0, MAX_ATTENDEES),
      visibility: findProperty(component, 'CLASS')?.value.trim().toUpperCase() === 'PUBLIC' ? 'public' : 'private',
    },
  }
}
