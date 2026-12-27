import type { EventRepository } from '../features/storage/index.ts'
import type { CalendarEvent } from '../domain/event.ts'

export type DeletedEvent = { id: string }

export type EventCallbacks = {
  onEventCreate?: (event: CalendarEvent) => void
  onEventUpdate?: (event: CalendarEvent) => void
  onEventDelete?: (event: DeletedEvent) => void
}

export const withEventCallbacks = (
  repository: EventRepository,
  getCallbacks: () => EventCallbacks,
): EventRepository => ({
  list: (query) => repository.list(query),
  listSeries: (seriesId) => repository.listSeries(seriesId),
  search: repository.search && ((query) => repository.search!(query)),
  respond:
    repository.respond &&
    (async (id, status) => {
      const event = await repository.respond!(id, status)
      getCallbacks().onEventUpdate?.(event)
      return event
    }),
  subscribe: repository.subscribe && ((listener) => repository.subscribe!(listener)),
  listTrash: repository.listTrash && ((calendarId) => repository.listTrash!(calendarId)),
  purge: repository.purge && ((calendarId, id) => repository.purge!(calendarId, id)),
  emptyTrash: repository.emptyTrash && ((calendarId) => repository.emptyTrash!(calendarId)),
  restore:
    repository.restore &&
    (async (id) => {
      const event = await repository.restore!(id)
      getCallbacks().onEventCreate?.(event)
      return event
    }),
  setReminders: repository.setReminders && ((id, reminders) => repository.setReminders!(id, reminders)),
  async create(calendarId, input, options) {
    const event = await repository.create(calendarId, input, options)
    getCallbacks().onEventCreate?.(event)
    return event
  },
  async update(id, input, version, options) {
    const event = await repository.update(id, input, version, options)
    getCallbacks().onEventUpdate?.(event)
    return event
  },
  batch:
    repository.batch &&
    ((operations) =>
      repository.batch!(operations)?.then((events) => {
        const callbacks = getCallbacks()
        operations.forEach((operation, index) => {
          const event = events[index]
          if (operation.type === 'delete') callbacks.onEventDelete?.({ id: operation.id })
          else if (event && operation.type === 'update') callbacks.onEventUpdate?.(event)
          else if (event) callbacks.onEventCreate?.(event)
        })
        return events
      }) ?? null),
  move:
    repository.move &&
    (async (id, calendarId, version) => {
      const event = await repository.move!(id, calendarId, version)
      getCallbacks().onEventUpdate?.(event)
      return event
    }),
  async remove(id, version) {
    await repository.remove(id, version)
    getCallbacks().onEventDelete?.({ id })
  },
})
