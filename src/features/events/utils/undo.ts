import { isUnsupportedEndpoint } from '../../../utils/apiError.ts'
import { isAppError } from '../../../utils/appError.ts'
import { toEventInput, type CalendarEvent } from '../../../domain/event.ts'
import type { EventOperation, EventRepository } from '../../storage/index.ts'
import { trySaveTogether } from './eventBatch.ts'

type Change =
  | { type: 'created'; event: CalendarEvent }
  | { type: 'updated'; before: CalendarEvent }
  | { type: 'removed'; before: CalendarEvent }

const isMissing = (error: unknown) =>
  isUnsupportedEndpoint(error) || (isAppError(error) && error.code === 'eventNotFound')

const restoreFromTrash = async (repository: EventRepository, id: string) => {
  if (!repository.restore) return null
  try {
    return await repository.restore(id)
  } catch (error) {
    if (isMissing(error)) return null
    throw error
  }
}

export type Undo = () => Promise<void>

export function recordChanges(repository: EventRepository, known: readonly CalendarEvent[]) {
  const byId = new Map(known.map((event) => [event.id, event]))
  const changes: Change[] = []
  let complete = true

  const previous = (id: string) => {
    const before = byId.get(id)
    if (!before) complete = false
    return before
  }

  const recordBatch = (
    saved: ReturnType<NonNullable<EventRepository['batch']>>,
    operations: readonly EventOperation[],
  ) =>
    saved &&
    saved.then((events) => {
      operations.forEach((operation, index) => {
        const event = events[index]
        if (operation.type === 'create' && event) changes.push({ type: 'created', event })
        if (operation.type === 'update' || operation.type === 'delete') {
          const before = previous(operation.id)
          if (before) changes.push({ type: operation.type === 'update' ? 'updated' : 'removed', before })
        }
        if (event) byId.set(event.id, event)
        else if (operation.type === 'delete') byId.delete(operation.id)
      })
      return events
    })

  const recording: EventRepository = {
    list: (query) => repository.list(query),
    listSeries: async (seriesId) => {
      const events = await repository.listSeries(seriesId)
      for (const event of events) byId.set(event.id, event)
      return events
    },
    create: async (calendarId, input, options) => {
      const created = await repository.create(calendarId, input, options)
      changes.push({ type: 'created', event: created })
      byId.set(created.id, created)
      return created
    },
    update: async (id, input, version, options) => {
      const before = previous(id)
      const updated = await repository.update(id, input, version, options)
      if (before) changes.push({ type: 'updated', before })
      byId.set(id, updated)
      return updated
    },
    remove: async (id, version) => {
      const before = previous(id)
      await repository.remove(id, version)
      if (before) changes.push({ type: 'removed', before })
      byId.delete(id)
    },
    batch: repository.batch && ((operations) => recordBatch(repository.batch!(operations), operations)),
  }

  const undo = (): Undo | null => {
    if (!complete || changes.length === 0) return null
    const versions = new Map([...byId].map(([id, event]) => [id, event.version]))
    return () => undoChanges(repository, changes, versions)
  }

  return { repository: recording, undo }
}

const toUndoOperation = (change: Change, versions: ReadonlyMap<string, number>): EventOperation => {
  switch (change.type) {
    case 'created':
      return { type: 'delete', id: change.event.id, version: versions.get(change.event.id) }
    case 'updated':
      return {
        type: 'update',
        id: change.before.id,
        version: versions.get(change.before.id),
        event: toEventInput(change.before),
      }
    case 'removed':
      return { type: 'restore', id: change.before.id }
  }
}

const undoTogether = async (
  repository: EventRepository,
  changes: readonly Change[],
  versions: ReadonlyMap<string, number>,
) => {
  const reverted = changes.toReversed().map((change) => toUndoOperation(change, versions))
  try {
    return (await trySaveTogether(repository, reverted)) !== null
  } catch (error) {
    if (isMissing(error)) return false
    throw error
  }
}

async function undoChanges(repository: EventRepository, changes: readonly Change[], versions: Map<string, number>) {
  if (await undoTogether(repository, changes, versions)) return
  const replacedIds = new Map<string, string>()
  const currentId = (id: string) => replacedIds.get(id) ?? id
  const restore = (event: CalendarEvent) => ({
    ...toEventInput(event),
    seriesId: event.seriesId === null ? null : currentId(event.seriesId),
  })

  for (const change of changes.toReversed()) {
    if (change.type === 'created') {
      const id = currentId(change.event.id)
      await repository.remove(id, versions.get(id))
    } else if (change.type === 'updated') {
      const id = currentId(change.before.id)
      const restored = await repository.update(id, restore(change.before), versions.get(id))
      versions.set(id, restored.version)
    } else {
      const restored = await restoreFromTrash(repository, change.before.id)
      if (restored) {
        versions.set(restored.id, restored.version)
        continue
      }
      const recreated = await repository.create(change.before.calendarId, restore(change.before))
      replacedIds.set(change.before.id, recreated.id)
      versions.set(recreated.id, recreated.version)
    }
  }
}
