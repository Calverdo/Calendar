import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SelectField } from '../../../components/SelectField.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { classNames } from '../../../utils/classNames.ts'
import { toInstant } from '../../../utils/timeZone.ts'
import { getEventColorAttributes, type EventOccurrence } from '../../../domain/event.ts'
import { useResources } from '../hooks/useResources.ts'
import { isWithinHours, type Resource, type ResourceOccupancy } from '../utils/resources.ts'
import { ResourceIcon } from './ResourceIcon.tsx'

const MINUTES_PER_DAY = 1440
const MINUTE_MS = 60_000
const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const BATCH = 20
const FIRST_VISIBLE_HOUR = 7

const NO_OCCUPANCY: ReadonlyMap<string, ResourceOccupancy> = new Map()

const percentOf = (minutes: number) => `${(Math.min(Math.max(minutes, 0), MINUTES_PER_DAY) / MINUTES_PER_DAY) * 100}%`

const chunks = <T,>(items: readonly T[], size: number) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size))

export type ResourcesViewProps = {
  anchor: string
  segmentsByDate: ReadonlyMap<string, readonly { event: EventOccurrence; start: number; end: number }[]>
  canCreate: boolean
  onCreate: (date: string, hour: number) => void
  onEventSelect: (event: EventOccurrence) => void
}

export function ResourcesView({ anchor, segmentsByDate, canCreate, onCreate, onEventSelect }: ResourcesViewProps) {
  const { m, format } = useI18n()
  const text = m.resources
  const zone = useViewerTimeZone()
  const { repository, resources } = useResources()
  const [typeId, setTypeId] = useState('')
  const scroller = useRef<HTMLDivElement>(null)
  const visible = useMemo(
    () =>
      resources
        .filter((resource) => resource.canBook || resource.canApprove || resource.canManage)
        .filter((resource) => typeId === '' || resource.typeId === typeId)
        .toSorted((a, b) => a.name.localeCompare(b.name)),
    [resources, typeId],
  )
  const types = useMemo(
    () => [...new Map(resources.flatMap(({ type }) => (type ? [[type.id, type.name] as const] : []))).entries()],
    [resources],
  )
  const dayStart = toInstant({ date: anchor, time: '00:00' }, zone)
  const dayEnd = dayStart + MINUTES_PER_DAY * MINUTE_MS
  const ids = visible.map(({ id }) => id).join(',')
  const load = useCallback(async () => {
    if (!repository || ids === '') return NO_OCCUPANCY
    const lists = await Promise.all(
      chunks(ids.split(','), BATCH).map((resourceIds) =>
        repository.occupancy({ resourceIds, from: dayStart, to: dayEnd }),
      ),
    )
    return new Map(lists.flat().map((entry) => [entry.resourceId, entry]))
  }, [repository, ids, dayStart, dayEnd])
  const { data: occupancy, reload } = useAsyncResource(load, NO_OCCUPANCY)

  useEffect(() => repository?.subscribe(reload), [repository, reload])

  useEffect(() => {
    const element = scroller.current
    if (element) element.scrollTop = (element.scrollHeight / 24) * FIRST_VISIBLE_HOUR
  }, [])

  if (resources.length === 0) return <p className="resourcesEmpty">{text.view.empty}</p>

  const minutesOf = (instant: number) => (instant - dayStart) / MINUTE_MS
  const segments = segmentsByDate.get(anchor) ?? []
  const isClosed = (resource: Resource, hour: number) =>
    !isWithinHours(resource, dayStart + hour * 60 * MINUTE_MS, dayStart + (hour + 1) * 60 * MINUTE_MS)

  return (
    <div className="resourcesView">
      {types.length > 1 && (
        <div className="resourcesToolbar">
          <SelectField
            label={text.view.filter}
            name="resourceType"
            value={typeId}
            options={[
              { value: '', label: text.view.allTypes },
              ...types.map(([id, name]) => ({ value: id, label: name })),
            ]}
            onChange={setTypeId}
          />
        </div>
      )}
      <div className="resourcesScroller" ref={scroller}>
        <div
          className="resourcesGrid"
          style={{ gridTemplateColumns: `4rem repeat(${visible.length}, minmax(9rem, 1fr))` }}
        >
          <div className="resourcesCorner" />
          {visible.map((resource) => (
            <div key={resource.id} className="resourcesHeader">
              <ResourceIcon name={resource.type?.icon ?? 'other'} />
              <span className="resourceName">{resource.name}</span>
              {resource.type && <span className="resourceMeta">{resource.type.name}</span>}
            </div>
          ))}
          <div className="resourcesTimes" aria-hidden="true">
            {HOURS.map((hour) => (
              <span key={hour} className="resourcesTime">
                {format.time(hour * 60)}
              </span>
            ))}
          </div>
          {visible.map((resource) => {
            const entry = occupancy.get(resource.id)
            const own = segments.filter(({ event }) =>
              (event.resources ?? []).some(
                (booking) => booking.resourceId === resource.id && booking.status !== 'declined',
              ),
            )
            return (
              <div key={resource.id} className="resourcesColumn" role="list" aria-label={text.view.grid(resource.name)}>
                {HOURS.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    className={classNames('resourcesCell', isClosed(resource, hour) && 'isClosed')}
                    disabled={!canCreate}
                    onClick={() => onCreate(anchor, hour)}
                  />
                ))}
                {(entry?.segments ?? []).map((segment) => {
                  const full = segment.count >= (entry?.capacity ?? 1)
                  const label =
                    (entry?.capacity ?? 1) > 1 ? text.view.occupied(segment.count, entry!.capacity) : text.view.busy
                  const start = minutesOf(segment.start)
                  const end = minutesOf(segment.end)
                  return (
                    <div
                      key={`${segment.start}-${segment.end}`}
                      role="listitem"
                      className={classNames('resourcesBusy', full && 'isFull')}
                      style={{ top: percentOf(start), height: `calc(${percentOf(end)} - ${percentOf(start)})` }}
                    >
                      <span className="visuallyHidden">
                        {format.time(Math.max(start, 0))} – {format.time(Math.min(end, MINUTES_PER_DAY))}{' '}
                      </span>
                      {label}
                    </div>
                  )
                })}
                {own.map((segment) => {
                  const colors = getEventColorAttributes(segment.event.color, 'resourcesEvent')
                  return (
                    <button
                      key={segment.event.occurrenceKey}
                      type="button"
                      role="listitem"
                      className={colors.className}
                      style={{
                        ...colors.style,
                        top: percentOf(segment.start),
                        height: `calc(${percentOf(segment.end)} - ${percentOf(segment.start)})`,
                      }}
                      onClick={() => onEventSelect(segment.event)}
                    >
                      <span className="resourcesEventTime">{format.time(segment.start)}</span>
                      {segment.event.title}
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
