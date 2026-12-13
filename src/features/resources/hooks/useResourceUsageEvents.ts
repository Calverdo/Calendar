import { useCallback, useEffect } from 'react'
import type { CalendarEvent } from '../../../domain/event.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate } from '../../../utils/date.ts'
import { toInstant } from '../../../utils/timeZone.ts'
import { useStorage } from '../../storage/index.ts'
import type { Resource } from '../utils/resources.ts'
import { MAX_USAGE_DAYS } from '../utils/usage.ts'

const NO_EVENTS: readonly CalendarEvent[] = []

type DayRange = { from: string; to: string }

export function useResourceUsageEvents(resource: Resource | null, range: DayRange, viewerTimeZone: string) {
  const { m } = useI18n()
  const { resources: repository } = useStorage()
  const limit = addDaysToISODate(range.from, MAX_USAGE_DAYS - 1)
  const lastDay = range.to < limit ? range.to : limit
  const from = toInstant({ date: range.from, time: '00:00' }, viewerTimeZone)
  const to = toInstant({ date: addDaysToISODate(lastDay, 1), time: '00:00' }, viewerTimeZone)
  const texts = m.resources.usage
  const load = useCallback(async (): Promise<readonly CalendarEvent[]> => {
    if (!repository || !resource) return NO_EVENTS
    const [{ toResourceUsageEvents }, [occupancy]] = await Promise.all([
      import('../utils/usageEvents.ts'),
      repository.occupancy({ resourceIds: [resource.id], from, to }),
    ])
    return toResourceUsageEvents(resource, occupancy, from, to, texts)
  }, [repository, resource, from, to, texts])
  const { data, reload } = useAsyncResource(load, NO_EVENTS)
  const id = resource?.id ?? null

  useEffect(() => (id ? repository?.subscribe(reload) : undefined), [repository, id, reload])

  return resource ? data : NO_EVENTS
}
