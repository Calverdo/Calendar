import { useCallback, useMemo } from 'react'
import type { EventInput } from '../../../domain/event.ts'
import type { OverlapQuery } from '../../../domain/overlap.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue.ts'
import { isISODate, isTime } from '../../../utils/date.ts'

const DELAY_MS = 400

const toQuery = ({ uid, startDate, start, endDate, end, allDay, timeZone }: EventInput): OverlapQuery | null =>
  !allDay && isISODate(startDate) && isISODate(endDate) && isTime(start) && isTime(end)
    ? { uid, startDate, start, endDate, end, allDay, timeZone }
    : null

export function useOverlapQuery<T>(
  values: EventInput,
  check: (query: OverlapQuery) => Promise<readonly T[]>,
  none: readonly T[],
) {
  const key = useDebouncedValue(JSON.stringify(toQuery(values)), DELAY_MS)
  const query = useMemo(() => JSON.parse(key) as OverlapQuery | null, [key])
  const load = useCallback(() => (query ? check(query) : Promise.resolve(none)), [query, check, none])
  return useAsyncResource(load, none).data
}
