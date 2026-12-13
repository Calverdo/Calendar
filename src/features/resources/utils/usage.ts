import type { CalendarEvent } from '../../../domain/event.ts'
import { addDaysToISODate, MINUTES_PER_DAY, minutesToTime } from '../../../utils/date.ts'

export const RESOURCE_USAGE_PREFIX = 'resource-usage:'
export const RESOURCE_USAGE_CALENDAR_ID = 'resource-usage'
export const MAX_USAGE_DAYS = 42

export const RESOURCE_USAGE_KINDS = ['busy', 'full', 'closed'] as const
export type ResourceUsageKind = (typeof RESOURCE_USAGE_KINDS)[number]

export type ResourceUsagePeriod = { startDate: string; start: string; endDate: string; end: string }

export type ResourceUsagePick = {
  scope: string
  date: string
  durationMinutes: number
  apply: (period: ResourceUsagePeriod) => void
}

export type ResourceUsageTexts = {
  busy: string
  occupied: (count: number, capacity: number) => string
  closed: string
}

export const isResourceUsageEvent = (event: Pick<CalendarEvent, 'id'>) => event.id.startsWith(RESOURCE_USAGE_PREFIX)

export const resourceUsageKindOf = (event: Pick<CalendarEvent, 'id'>): ResourceUsageKind | null => {
  if (!isResourceUsageEvent(event)) return null
  const kind = event.id.slice(RESOURCE_USAGE_PREFIX.length).split(':')[0]
  return RESOURCE_USAGE_KINDS.find((candidate) => candidate === kind) ?? null
}

export const usagePeriodAt = (date: string, startMinutes: number, durationMinutes: number): ResourceUsagePeriod => {
  const end = startMinutes + durationMinutes
  return {
    startDate: date,
    start: minutesToTime(startMinutes),
    endDate: addDaysToISODate(date, Math.floor(end / MINUTES_PER_DAY)),
    end: minutesToTime(end % MINUTES_PER_DAY),
  }
}
