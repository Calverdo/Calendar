import { useCallback, useMemo } from 'react'
import type { EventResourceBooking } from '../../../domain/resource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useStorage } from '../../storage/index.ts'
import { useResources } from './useResources.ts'
import { busyOf, closedIntervals } from '../utils/resources.ts'

const MAX_IDS = 20

export function useResourceBusy(bookings: readonly EventResourceBooking[], excludeEventId: string | null) {
  const { m } = useI18n()
  const { resources: repository } = useStorage()
  const { resources } = useResources(bookings.length > 0)
  const ids = bookings.map(({ resourceId }) => resourceId).slice(0, MAX_IDS)
  const key = ids.join(',')
  const load = useCallback(
    async (from: number, to: number) => {
      if (!repository || key === '') return []
      const list = await repository.occupancy({ resourceIds: key.split(','), from, to, excludeEventId })
      const byId = new Map(resources.map((resource) => [resource.id, resource]))
      return [
        ...list.flatMap(busyOf),
        ...key.split(',').flatMap((id) => {
          const resource = byId.get(id)
          return resource ? closedIntervals(resource, from, to) : []
        }),
      ].map(({ start, end }) => ({ start, end }))
    },
    [repository, key, excludeEventId, resources],
  )
  const note = useMemo(
    () => (bookings.length > 0 ? m.resources.findTime(bookings.map(({ name }) => name).join(', ')) : null),
    [bookings, m],
  )
  return key === '' ? null : { load, note }
}
