import type { CalendarEvent } from '../../../domain/event.ts'
import { fromInstant } from '../../../utils/timeZone.ts'
import { closedIntervals, isFull, type Resource, type ResourceOccupancy } from './resources.ts'
import {
  RESOURCE_USAGE_CALENDAR_ID,
  RESOURCE_USAGE_PREFIX,
  type ResourceUsageKind,
  type ResourceUsageTexts,
} from './usage.ts'

type Interval = { start: number; end: number }

const merge = (intervals: readonly Interval[]) =>
  intervals
    .toSorted((a, b) => a.start - b.start)
    .reduce<Interval[]>((merged, interval) => {
      const last = merged.at(-1)
      if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end)
      else merged.push({ ...interval })
      return merged
    }, [])

const toUsageEvent = (kind: ResourceUsageKind, index: number, { start, end }: Interval, title: string) => {
  const first = fromInstant(start, 'UTC')
  const last = fromInstant(end, 'UTC')
  const id = `${RESOURCE_USAGE_PREFIX}${kind}:${index}`
  const event: CalendarEvent = {
    id,
    calendarId: RESOURCE_USAGE_CALENDAR_ID,
    uid: id,
    title,
    location: '',
    links: [],
    categoryIds: [],
    startDate: first.date,
    start: first.time,
    endDate: last.date,
    end: last.time,
    allDay: false,
    timeZone: 'UTC',
    description: '',
    color: 'blue',
    recurrence: null,
    excludedDates: [],
    seriesId: null,
    originalDate: null,
    reminders: [],
    attendees: [],
    attachmentCount: 0,
    version: 0,
    createdBy: null,
    createdAt: '',
    updatedAt: '',
  }
  return event
}

export const toResourceUsageEvents = (
  resource: Pick<Resource, 'hours' | 'timeZone'>,
  occupancy: ResourceOccupancy | undefined,
  from: number,
  to: number,
  texts: ResourceUsageTexts,
): CalendarEvent[] => {
  const closed = merge(closedIntervals(resource, from, to)).map((interval, index) =>
    toUsageEvent('closed', index, interval, texts.closed),
  )
  const booked = (occupancy?.segments ?? []).map((segment, index) =>
    isFull(segment, occupancy!.capacity)
      ? toUsageEvent('full', index, segment, texts.busy)
      : toUsageEvent('busy', index, segment, texts.occupied(segment.count, occupancy!.capacity)),
  )
  return [...closed, ...booked]
}
