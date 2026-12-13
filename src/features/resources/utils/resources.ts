import { isResourceIcon, type ResourceIconName } from '../../../domain/resource.ts'
import { isISODate } from '../../../utils/date.ts'
import { isOneOf } from '../../../utils/object.ts'
import { asRecord, isRecord, parseList, textOrEmpty } from '../../../utils/parse.ts'
import { fromInstant, toInstant } from '../../../utils/timeZone.ts'

export const RESOURCE_FIELD_KINDS = ['text', 'number', 'boolean'] as const
export type ResourceFieldKind = (typeof RESOURCE_FIELD_KINDS)[number]

export type ResourceField = { id: string; name: string; kind: ResourceFieldKind }
export type ResourceFieldValue = string | number | boolean
export type ResourceHours = { weekday: number; start: string; end: string }
export type ResourceOwner = { kind: 'team'; teamId: string; teamName: string | null } | { kind: 'host' }

export type ResourceType = {
  id: string
  owner: ResourceOwner
  name: string
  icon: ResourceIconName
  fields: ResourceField[]
}

export type Resource = {
  id: string
  typeId: string
  owner: ResourceOwner
  name: string
  description: string
  capacity: number
  bufferMinutes: number
  approval: boolean
  timeZone: string
  hours: ResourceHours[]
  values: Record<string, ResourceFieldValue>
  type: Pick<ResourceType, 'id' | 'name' | 'icon' | 'fields'> | null
  canBook: boolean
  bookableTeamIds: readonly string[]
  bookablePersonally: boolean
  personalBooking: boolean
  canApprove: boolean
  canManage: boolean
  version: number
}

export type ResourceTypeInput = Pick<ResourceType, 'name' | 'icon'> & {
  fields: (Pick<ResourceField, 'name' | 'kind'> & { id?: string })[]
}

export type ResourceInput = Pick<
  Resource,
  'typeId' | 'name' | 'description' | 'capacity' | 'bufferMinutes' | 'approval' | 'timeZone' | 'hours' | 'values'
>

export type OccupancySegment = { start: number; end: number; count: number }

export type ResourceOccupancy = { resourceId: string; capacity: number; segments: OccupancySegment[] }

export type ResourceRequest = {
  eventId: string
  resourceId: string
  resourceName: string
  title: string
  startDate: string
  start: string
  endDate: string
  end: string
  allDay: boolean
  timeZone: string
  recurring: boolean
  bookedBy: { id: string; name: string } | null
}

export type ResourceDecision = 'confirmed' | 'declined'

const parseOwner = (value: unknown): ResourceOwner => {
  const { kind, teamId, teamName } = asRecord(value)
  return kind === 'team' && typeof teamId === 'string'
    ? { kind, teamId, teamName: typeof teamName === 'string' ? teamName : null }
    : { kind: 'host' }
}

const parseField = (value: unknown): ResourceField | null => {
  const { id, name, kind } = asRecord(value)
  return typeof id === 'string' && typeof name === 'string' && isOneOf(RESOURCE_FIELD_KINDS, kind)
    ? { id, name, kind }
    : null
}

const parseHours = (value: unknown): ResourceHours | null => {
  const { weekday, start, end } = asRecord(value)
  return typeof weekday === 'number' && typeof start === 'string' && typeof end === 'string'
    ? { weekday, start, end }
    : null
}

const parseTypeSummary = (value: unknown) => {
  if (!isRecord(value) || typeof value.id !== 'string') return null
  return {
    id: value.id,
    name: textOrEmpty(value.name),
    icon: isResourceIcon(value.icon) ? value.icon : ('other' as const),
    fields: parseList(value.fields, parseField),
  }
}

export const parseResourceType = (value: unknown): ResourceType | null => {
  const summary = parseTypeSummary(value)
  return summary && { ...summary, owner: parseOwner(asRecord(value).owner) }
}

const parseValues = (value: unknown) =>
  Object.fromEntries(
    Object.entries(asRecord(value)).filter((entry): entry is [string, ResourceFieldValue] =>
      ['string', 'number', 'boolean'].includes(typeof entry[1]),
    ),
  )

export const parseResource = (value: unknown): Resource | null => {
  const record = asRecord(value)
  if (typeof record.id !== 'string' || typeof record.typeId !== 'string') return null
  return {
    id: record.id,
    typeId: record.typeId,
    owner: parseOwner(record.owner),
    name: textOrEmpty(record.name),
    description: textOrEmpty(record.description),
    capacity: typeof record.capacity === 'number' ? record.capacity : 1,
    bufferMinutes: typeof record.bufferMinutes === 'number' ? record.bufferMinutes : 0,
    approval: record.approval === true,
    timeZone: textOrEmpty(record.timeZone) || 'UTC',
    hours: parseList(record.hours, parseHours),
    values: parseValues(record.values),
    type: parseTypeSummary(record.type),
    canBook: record.canBook === true,
    bookableTeamIds: Array.isArray(record.bookableTeamIds)
      ? record.bookableTeamIds.filter((id): id is string => typeof id === 'string')
      : [],
    bookablePersonally: record.bookablePersonally === true,
    personalBooking: record.personalBooking === true,
    canApprove: record.canApprove === true,
    canManage: record.canManage === true,
    version: typeof record.version === 'number' ? record.version : 1,
  }
}

const parseSegment = (value: unknown): OccupancySegment | null => {
  const { start, end, count } = asRecord(value)
  const from = typeof start === 'string' ? Date.parse(start) : Number.NaN
  const to = typeof end === 'string' ? Date.parse(end) : Number.NaN
  return Number.isFinite(from) && Number.isFinite(to) && typeof count === 'number'
    ? { start: from, end: to, count }
    : null
}

export const parseOccupancy = (value: unknown): ResourceOccupancy | null => {
  const { resourceId, capacity, segments } = asRecord(value)
  return typeof resourceId === 'string' && typeof capacity === 'number'
    ? { resourceId, capacity, segments: parseList(segments, parseSegment) }
    : null
}

export const parseResourceRequest = (value: unknown): ResourceRequest | null => {
  const record = asRecord(value)
  const { eventId, resourceId, startDate, endDate, bookedBy } = record
  if (typeof eventId !== 'string' || typeof resourceId !== 'string' || !isISODate(startDate) || !isISODate(endDate))
    return null
  const booker = asRecord(bookedBy)
  return {
    eventId,
    resourceId,
    resourceName: textOrEmpty(record.resourceName),
    title: textOrEmpty(record.title),
    startDate,
    start: textOrEmpty(record.start),
    endDate,
    end: textOrEmpty(record.end),
    allDay: record.allDay === true,
    timeZone: textOrEmpty(record.timeZone) || 'UTC',
    recurring: record.recurring === true,
    bookedBy:
      typeof booker.id === 'string' && typeof booker.name === 'string' ? { id: booker.id, name: booker.name } : null,
  }
}

export const isFull = (segment: OccupancySegment, capacity: number) => segment.count >= capacity

export const busyOf = (occupancy: ResourceOccupancy) =>
  occupancy.segments.filter((segment) => isFull(segment, occupancy.capacity))

export const isFreeAt = (occupancy: ResourceOccupancy | undefined, start: number, end: number) =>
  !occupancy || !busyOf(occupancy).some((segment) => segment.start < end && segment.end > start)

export const groupByType = (resources: readonly Resource[]) => {
  const groups = new Map<string, { name: string; resources: Resource[] }>()
  for (const resource of resources) {
    const key = resource.type?.id ?? ''
    const group = groups.get(key) ?? { name: resource.type?.name ?? '', resources: [] }
    group.resources.push(resource)
    groups.set(key, group)
  }
  return [...groups.values()]
    .map((group) => ({ ...group, resources: group.resources.toSorted((a, b) => a.name.localeCompare(b.name)) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

const weekdayOf = (date: string) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7

const nextDay = (date: string) => new Date(Date.parse(`${date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)

export const isWithinHours = (resource: Pick<Resource, 'hours' | 'timeZone'>, start: number, end: number) => {
  if (resource.hours.length === 0) return true
  const first = fromInstant(start, resource.timeZone)
  const last = fromInstant(end, resource.timeZone)
  const lastTime = last.date === nextDay(first.date) && last.time === '00:00' ? '24:00' : last.time
  if (last.date !== first.date && lastTime !== '24:00') return false
  return resource.hours.some(
    (entry) =>
      entry.weekday === weekdayOf(first.date) &&
      minutesOf(entry.start) <= minutesOf(first.time) &&
      minutesOf(lastTime) <= minutesOf(entry.end),
  )
}

export type Availability = 'free' | 'busy' | 'closed' | 'unknown'

export const availabilityOf = (
  resource: Resource,
  occupancy: ResourceOccupancy | undefined,
  start: number | null,
  end: number | null,
): Availability => {
  if (start === null || end === null) return 'unknown'
  if (!isWithinHours(resource, start, end)) return 'closed'
  if (!occupancy) return 'unknown'
  return isFreeAt(occupancy, start, end) ? 'free' : 'busy'
}

type Timing = {
  startDate: string
  start: string
  endDate: string
  end: string
  allDay: boolean
  timeZone: string | null
}

export const windowOf = (timing: Timing, viewerZone: string) => {
  const zone = timing.timeZone ?? viewerZone
  try {
    const start = toInstant({ date: timing.startDate, time: timing.allDay ? '00:00' : timing.start }, zone)
    const end = timing.allDay
      ? toInstant({ date: nextDay(timing.endDate), time: '00:00' }, zone)
      : toInstant({ date: timing.endDate, time: timing.end }, zone)
    return Number.isFinite(start) && Number.isFinite(end) && end > start ? { start, end } : { start: null, end: null }
  } catch {
    return { start: null, end: null }
  }
}

const DAY_MS = 86_400_000

export const closedIntervals = (resource: Pick<Resource, 'hours' | 'timeZone'>, from: number, to: number) => {
  if (resource.hours.length === 0) return []
  const zone = resource.timeZone
  const closed: { start: number; end: number }[] = []
  const lastDate = fromInstant(to + DAY_MS, zone).date
  for (let date = fromInstant(from - DAY_MS, zone).date; date <= lastDate; date = nextDay(date)) {
    const dayStart = toInstant({ date, time: '00:00' }, zone)
    const dayEnd = toInstant({ date: nextDay(date), time: '00:00' }, zone)
    const windows = resource.hours
      .filter((entry) => entry.weekday === weekdayOf(date))
      .map((entry) => ({
        start: toInstant({ date, time: entry.start }, zone),
        end: entry.end === '24:00' ? dayEnd : toInstant({ date, time: entry.end }, zone),
      }))
      .sort((a, b) => a.start - b.start)
    let cursor = dayStart
    for (const window of windows) {
      if (window.start > cursor) closed.push({ start: cursor, end: window.start })
      cursor = Math.max(cursor, window.end)
    }
    if (cursor < dayEnd) closed.push({ start: cursor, end: dayEnd })
  }
  return closed.filter((interval) => interval.end > from && interval.start < to)
}

export const EMPTY_TYPE: ResourceTypeInput = { name: '', icon: 'room', fields: [] }
