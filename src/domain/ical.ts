import { isPresent } from '../utils/parse.ts'
import { createEventUid, NO_SERIES_LINK, type CalendarEvent, type EventInput } from './event.ts'
import { eventLines, overrideDatesOf, parseEvent } from './icalEvent.ts'
import {
  escapeText,
  formatCalendar,
  listComponents,
  parseZones,
  tryParseComponents,
  utcStamp,
  type ICalComponent,
  type ICalZones,
} from './icalText.ts'

export type ICalendarExportOptions = {
  now?: Date
  categoryNames?: ReadonlyMap<string, string>
}

const NO_CATEGORY_NAMES: ReadonlyMap<string, string> = new Map()

export function toICalendar(
  events: readonly CalendarEvent[],
  calendarName: string,
  { now = new Date(), categoryNames = NO_CATEGORY_NAMES }: ICalendarExportOptions = {},
) {
  const byId = new Map(events.map((event) => [event.id, event]))
  const overrides = overrideDatesOf(events)
  const stamp = utcStamp(now)
  return formatCalendar('Calendar', {
    properties: [`X-WR-CALNAME:${escapeText(calendarName)}`],
    items: events,
    body: events.flatMap((event) =>
      eventLines(event, {
        stamp,
        series: event.seriesId ? byId.get(event.seriesId) : undefined,
        reminders: event.reminders,
        categories: event.categoryIds.flatMap((id) => categoryNames.get(id) ?? []),
        overrideDates: overrides.get(event.id),
      }),
    ),
  })
}

export type ImportedEvent = { input: EventInput; recurrenceId: string | null; categoryNames: string[] }

const toImportedEvent = (component: ICalComponent, zones: ICalZones): ImportedEvent | null => {
  const parsed = parseEvent(component, zones)
  if (!parsed) return null
  const { event, recurrenceId, categoryNames, reminders } = parsed
  return {
    recurrenceId: event.recurrence ? null : (recurrenceId?.date ?? null),
    categoryNames,
    input: {
      ...event,
      uid: event.uid || createEventUid(),
      categoryIds: [],
      color: 'blue',
      reminders,
      ...NO_SERIES_LINK,
    },
  }
}

export type ICalendarImport = { events: ImportedEvent[]; skipped: number }

export function parseICalendar(text: string): ICalendarImport | null {
  const root = tryParseComponents(text)
  const calendar = root && listComponents(root, 'VCALENDAR')[0]
  if (!calendar) return null
  const zones = parseZones(calendar)
  const components = listComponents(calendar, 'VEVENT')
  const events = components.map((component) => toImportedEvent(component, zones)).filter(isPresent)
  return { events, skipped: components.length - events.length }
}
