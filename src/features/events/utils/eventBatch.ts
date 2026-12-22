import { errorCodeOf, isUnsupportedEndpoint } from '../../../utils/apiError.ts'
import type { CalendarEvent, EventInput } from '../../../domain/event.ts'
import type { EventOperation, EventRepository } from '../../storage/index.ts'

const MAX_BATCH_SIZE = 500

const withSeries = (input: EventInput, seriesRef: string | undefined, created: ReadonlyMap<string, string>) => {
  if (seriesRef === undefined) return input
  const seriesId = created.get(seriesRef)
  if (seriesId === undefined) throw new Error(`Unknown series reference ${seriesRef}`)
  return { ...input, seriesId }
}

export async function runInOrder(repository: EventRepository, operations: readonly EventOperation[]) {
  const created = new Map<string, string>()
  const results: (CalendarEvent | null)[] = []
  for (const operation of operations) {
    switch (operation.type) {
      case 'create': {
        const input = withSeries(operation.event, operation.seriesRef, created)
        const event = await repository.create(operation.calendarId, input)
        if (operation.ref !== undefined) created.set(operation.ref, event.id)
        results.push(event)
        break
      }
      case 'update':
        results.push(
          await repository.update(
            operation.id,
            withSeries(operation.event, operation.seriesRef, created),
            operation.version,
          ),
        )
        break
      case 'delete':
        await repository.remove(operation.id, operation.version)
        results.push(null)
        break
      case 'restore':
        if (!repository.restore) throw new Error('This repository cannot restore events')
        results.push(await repository.restore(operation.id))
        break
    }
  }
  return results
}

const hasNoBatchEndpoint = (error: unknown) => {
  const code = errorCodeOf(error)
  return isUnsupportedEndpoint(error) && (code === null || code === 'notFound')
}

export const trySaveTogether = async (repository: EventRepository, operations: readonly EventOperation[]) => {
  if (operations.length < 2 || operations.length > MAX_BATCH_SIZE) return null
  try {
    return (await repository.batch?.(operations)) ?? null
  } catch (error) {
    if (hasNoBatchEndpoint(error)) return null
    throw error
  }
}

export const saveTogether = async (repository: EventRepository, operations: readonly EventOperation[]) =>
  (await trySaveTogether(repository, operations)) ?? runInOrder(repository, operations)

export const batchUnless = (repository: EventRepository, isForeign: (id: string) => boolean) =>
  repository.batch &&
  ((operations: readonly EventOperation[]) =>
    operations.some((operation) =>
      operation.type === 'create'
        ? isForeign(operation.calendarId) || (operation.event.seriesId !== null && isForeign(operation.event.seriesId))
        : isForeign(operation.id),
    )
      ? null
      : repository.batch!(operations))
