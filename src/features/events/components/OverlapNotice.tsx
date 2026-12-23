import { useI18n } from '../../../i18n/index.ts'
import { timeToMinutes } from '../../../utils/date.ts'
import type { EventInput, EventOccurrence } from '../../../domain/event.ts'
import { useOverlapQuery } from '../hooks/useOverlapQuery.ts'
import { OVERLAPS_SHOWN, type OverlapQuery } from '../../../domain/overlap.ts'

export type OverlapCheck = (query: OverlapQuery) => Promise<readonly EventOccurrence[]>

const NONE: readonly EventOccurrence[] = []

export function OverlapNotice({ values, check }: { values: EventInput; check: OverlapCheck }) {
  const { m, format } = useI18n()
  const overlaps = useOverlapQuery(values, check, NONE)

  if (overlaps.length === 0) return null
  const names = overlaps
    .slice(0, OVERLAPS_SHOWN)
    .map(({ title, start, end }) =>
      m.events.overlapItem(title, format.time(timeToMinutes(start)), format.time(timeToMinutes(end))),
    )
  const more = overlaps.length - names.length
  return (
    <p className="overlapNotice formHint" role="status">
      {m.events.overlap(names.join(', '), more)}
    </p>
  )
}
