import { AppError } from '../../../utils/appError.ts'
import { NO_SERIES_LINK, toEventInput, type EventInput } from '../../../domain/event.ts'
import { batchUnless } from '../../events/index.ts'
import type { EventRepository } from '../../storage/index.ts'
import { isCaldavCalendarId } from '../utils/caldav.ts'
import type { CaldavEventRepository } from './CaldavEventRepository.ts'

export type CaldavEventOperations = Pick<
  CaldavEventRepository,
  'list' | 'listSeries' | 'create' | 'update' | 'remove' | 'setReminders' | 'respond'
>

export const withCaldavEvents = (main: EventRepository, caldav: CaldavEventOperations): EventRepository => {
  const create = (calendarId: string, input: EventInput) =>
    isCaldavCalendarId(calendarId) || (input.seriesId !== null && isCaldavCalendarId(input.seriesId))
      ? caldav.create(calendarId, input)
      : main.create(calendarId, input)
  const remove = (id: string, version?: number) =>
    isCaldavCalendarId(id) ? caldav.remove(id) : main.remove(id, version)
  const copyAcross = async (id: string, calendarId: string, version?: number) => {
    const group = isCaldavCalendarId(id) ? await caldav.listSeries(id) : await main.listSeries(id)
    const root = group.find((event) => event.id === id)
    if (!root || root.seriesId !== null) throw new AppError('eventNotFound')
    if (root.calendarId === calendarId) return root
    const created = await create(calendarId, { ...toEventInput(root), categoryIds: [], ...NO_SERIES_LINK })
    try {
      for (const detached of group.filter((event) => event.seriesId === root.id))
        await create(calendarId, { ...toEventInput(detached), categoryIds: [], seriesId: created.id })
      await remove(id, version)
    } catch (error) {
      await remove(created.id).catch(() => undefined)
      throw error
    }
    return created
  }
  return {
    move: (id, calendarId, version) =>
      !isCaldavCalendarId(id) && !isCaldavCalendarId(calendarId)
        ? main.move
          ? main.move(id, calendarId, version)
          : Promise.reject(new AppError('forbidden'))
        : copyAcross(id, calendarId, version),
    async list(query) {
      const own = query.calendarIds.filter((id) => !isCaldavCalendarId(id))
      const [mainEvents, caldavEvents] = await Promise.all([
        own.length > 0 || query.calendarIds.length === 0 ? main.list({ ...query, calendarIds: own }) : [],
        own.length < query.calendarIds.length ? caldav.list(query) : [],
      ])
      return caldavEvents.length > 0 ? [...mainEvents, ...caldavEvents] : mainEvents
    },
    listSeries: (seriesId) => (isCaldavCalendarId(seriesId) ? caldav.listSeries(seriesId) : main.listSeries(seriesId)),
    create: (calendarId, input) =>
      isCaldavCalendarId(calendarId) || (input.seriesId !== null && isCaldavCalendarId(input.seriesId))
        ? caldav.create(calendarId, input)
        : main.create(calendarId, input),
    update: (id, input, version) =>
      isCaldavCalendarId(id) ? caldav.update(id, input) : main.update(id, input, version),
    remove: (id, version) => (isCaldavCalendarId(id) ? caldav.remove(id) : main.remove(id, version)),
    batch: batchUnless(main, isCaldavCalendarId),
    search:
      main.search &&
      ((query) => {
        const calendarIds = query.calendarIds.filter((id) => !isCaldavCalendarId(id))
        return calendarIds.length > 0 ? main.search!({ ...query, calendarIds }) : Promise.resolve([])
      }),
    respond:
      main.respond &&
      ((id, status) => (isCaldavCalendarId(id) ? caldav.respond(id, status) : main.respond!(id, status))),
    setReminders:
      main.setReminders &&
      ((id, reminders) =>
        isCaldavCalendarId(id) ? caldav.setReminders(id, reminders) : main.setReminders!(id, reminders)),
    subscribe: main.subscribe && ((listener) => main.subscribe!(listener)),
    listTrash: main.listTrash && ((calendarId) => main.listTrash!(calendarId)),
    restore: main.restore && ((id) => main.restore!(id)),
    purge: main.purge && ((calendarId, id) => main.purge!(calendarId, id)),
    emptyTrash: main.emptyTrash && ((calendarId) => main.emptyTrash!(calendarId)),
  }
}
