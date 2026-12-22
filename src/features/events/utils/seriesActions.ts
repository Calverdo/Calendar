import { addDaysToISODate } from '../../../utils/date.ts'
import {
  NO_SERIES_LINK,
  toEventInput,
  type CalendarEvent,
  type EditScope,
  type EventInput,
} from '../../../domain/event.ts'
import {
  changeWholeSeries,
  continueSeries,
  detachOccurrence,
  excludeOccurrence,
  getShift,
  hasEarlierOccurrences,
  isDetachedFrom,
  truncateSeries,
} from './series.ts'
import { saveTogether } from './eventBatch.ts'
import type { EventOperation, EventRepository } from '../../storage/index.ts'

type ScopePlans = {
  plain: () => EventOperation[]
  single: () => EventOperation[]
  following: (detached: CalendarEvent[]) => EventOperation[]
  all: (detached: CalendarEvent[]) => EventOperation[]
}

const REST_OF_SERIES = 'rest'

async function applyScope(
  repository: EventRepository,
  series: CalendarEvent,
  occurrenceDate: string,
  requestedScope: EditScope,
  plans: ScopePlans,
) {
  if (!series.recurrence) return saveTogether(repository, plans.plain())

  const scope =
    requestedScope === 'following' && !hasEarlierOccurrences(series, occurrenceDate) ? 'all' : requestedScope
  if (scope === 'single') return saveTogether(repository, plans.single())

  const detached = (await repository.listSeries(series.id)).filter((event) => event.seriesId === series.id)
  return saveTogether(repository, plans[scope](detached))
}

const update = ({ id, version }: CalendarEvent, event: EventInput, seriesRef?: string): EventOperation => ({
  type: 'update',
  id,
  version,
  event,
  ...(seriesRef === undefined ? {} : { seriesRef }),
})

const remove = ({ id, version }: CalendarEvent): EventOperation => ({ type: 'delete', id, version })

const moveOriginalDate = (event: CalendarEvent, shift: number): EventInput => ({
  ...toEventInput(event),
  originalDate: event.originalDate === null ? null : addDaysToISODate(event.originalDate, shift),
})

const unlink = (event: CalendarEvent) => update(event, { ...toEventInput(event), ...NO_SERIES_LINK })

export const updateOccurrence = (
  repository: EventRepository,
  series: CalendarEvent,
  occurrenceDate: string,
  input: EventInput,
  scope: EditScope,
) => {
  const shift = getShift(occurrenceDate, input)

  return applyScope(repository, series, occurrenceDate, scope, {
    plain: () => [update(series, input)],
    single: () => [
      update(series, excludeOccurrence(series, occurrenceDate)),
      { type: 'create', calendarId: series.calendarId, event: detachOccurrence(series, occurrenceDate, input) },
    ],
    following: (detached) => {
      const rest = continueSeries(series, occurrenceDate, input)
      const later = detached.filter((event) => isDetachedFrom(event, occurrenceDate))
      return [
        update(series, truncateSeries(series, occurrenceDate)),
        { type: 'create', calendarId: series.calendarId, event: rest, ref: REST_OF_SERIES },
        ...later.map((event) =>
          rest.recurrence ? update(event, moveOriginalDate(event, shift), REST_OF_SERIES) : unlink(event),
        ),
      ]
    },
    all: (detached) => {
      const change = update(series, changeWholeSeries(series, occurrenceDate, input))
      if (!input.recurrence) return [...detached.map(unlink), change]
      if (shift === 0) return [change]
      return [change, ...detached.map((event) => update(event, moveOriginalDate(event, shift)))]
    },
  })
}

export const deleteOccurrence = (
  repository: EventRepository,
  series: CalendarEvent,
  occurrenceDate: string,
  scope: EditScope,
) =>
  applyScope(repository, series, occurrenceDate, scope, {
    plain: () => [remove(series)],
    single: () => [update(series, excludeOccurrence(series, occurrenceDate))],
    following: (detached) => [
      update(series, truncateSeries(series, occurrenceDate)),
      ...detached.filter((event) => isDetachedFrom(event, occurrenceDate)).map(remove),
    ],
    all: (detached) => [...detached.map(remove), remove(series)],
  })
