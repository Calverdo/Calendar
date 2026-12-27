import type { EventRepository, EventSaveOptions } from '../features/storage/index.ts'
import { newEventMeta, type CalendarEvent } from '../domain/event.ts'

export function createMemoryEventRepository(initial: CalendarEvent[] = []) {
  const events = new Map(initial.map((event) => [event.id, event]))
  const calls: string[] = []
  const saveOptions: (EventSaveOptions | undefined)[] = []
  let nextId = 1

  const repository: EventRepository = {
    list: async ({ calendarIds }) => [...events.values()].filter((event) => calendarIds.includes(event.calendarId)),
    listSeries: async (seriesId) =>
      [...events.values()].filter((event) => event.id === seriesId || event.seriesId === seriesId),
    create: async (calendarId, input, options) => {
      saveOptions.push(options)
      const event: CalendarEvent = {
        ...input,
        id: `new-${nextId++}`,
        calendarId,
        ...newEventMeta(),
      }
      events.set(event.id, event)
      calls.push(`create ${event.id}`)
      return event
    },
    update: async (id, input, _version, options) => {
      saveOptions.push(options)
      const existing = events.get(id)
      if (!existing) throw new Error(`missing ${id}`)
      const event = { ...existing, ...input }
      events.set(id, event)
      calls.push(`update ${id}`)
      return event
    },
    remove: async (id) => {
      events.delete(id)
      calls.push(`remove ${id}`)
    },
  }

  return { repository, events, calls, saveOptions }
}
