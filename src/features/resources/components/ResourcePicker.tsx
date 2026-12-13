import { useEffect, useMemo, useState } from 'react'
import { FormField } from '../../../components/FormField.tsx'
import { IconButton } from '../../../components/IconButton.tsx'
import { CalendarIcon, PlusIcon } from '../../../components/Icons.tsx'
import { Input } from '../../../components/Input.tsx'
import { RemoveButton } from '../../../components/RemoveButton.tsx'
import type { EventResourceBooking } from '../../../domain/resource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { classNames } from '../../../utils/classNames.ts'
import { useResources } from '../hooks/useResources.ts'
import { useStorage } from '../../storage/index.ts'
import { isBookableIn, PERSONAL_SCOPE } from '../utils/access.ts'
import { availabilityOf, type Availability, type Resource, type ResourceOccupancy } from '../utils/resources.ts'
import { ResourceIcon } from './ResourceIcon.tsx'

const MAX_SUGGESTIONS = 6
const REFRESH_DELAY_MS = 300

export type ResourceWindow = { start: number | null; end: number | null }

type ResourcePickerProps = {
  value: readonly EventResourceBooking[]
  saved: readonly EventResourceBooking[]
  window: ResourceWindow
  excludeEventId: string | null
  onChange: (resources: EventResourceBooking[]) => void
  onShowUsage?: (booking: EventResourceBooking) => void
  scope: string | null
}

const useOccupancy = (resourceIds: readonly string[], window: ResourceWindow, excludeEventId: string | null) => {
  const { resources: active } = useStorage()
  const key = resourceIds.join(',')
  const [occupancy, setOccupancy] = useState<ReadonlyMap<string, ResourceOccupancy>>(new Map())
  const { start, end } = window
  useEffect(() => {
    if (!active || key === '' || start === null || end === null || end <= start) return
    let current = true
    const timer = setTimeout(() => {
      active
        .occupancy({ resourceIds: key.split(','), from: start, to: end, excludeEventId })
        .then((list) => {
          if (current) setOccupancy(new Map(list.map((entry) => [entry.resourceId, entry])))
        })
        .catch(() => undefined)
    }, REFRESH_DELAY_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [active, key, start, end, excludeEventId])
  return occupancy
}

function AvailabilityBadge({ availability }: { availability: Availability }) {
  const { m } = useI18n()
  const label = m.resources.availability[availability]
  return label ? <span className={classNames('resourceAvailability', `is-${availability}`)}>{label}</span> : null
}

const toBooking = (resource: Resource): EventResourceBooking => ({
  resourceId: resource.id,
  name: resource.name,
  icon: resource.type?.icon ?? 'other',
  status: null,
})

function UsageButton({ name, onClick }: { name: string; onClick: () => void }) {
  const { m } = useI18n()
  return (
    <IconButton label={m.resources.usage.show(name)} plain onClick={onClick}>
      <CalendarIcon size={16} />
    </IconButton>
  )
}

export function ResourcePicker({
  scope,
  value,
  saved,
  window,
  excludeEventId,
  onChange,
  onShowUsage,
}: ResourcePickerProps) {
  const { m } = useI18n()
  const text = m.resources
  const { resources } = useResources()
  const [query, setQuery] = useState('')
  const bookable = useMemo(() => resources.filter((resource) => isBookableIn(resource, scope)), [resources, scope])
  const selected = new Set(value.map(({ resourceId }) => resourceId))
  const needle = query.trim().toLocaleLowerCase()
  const candidates = bookable
    .filter((resource) => !selected.has(resource.id))
    .filter(
      (resource) =>
        needle === '' || `${resource.name} ${resource.type?.name ?? ''}`.toLocaleLowerCase().includes(needle),
    )
  const shown = candidates.slice(0, MAX_SUGGESTIONS)
  const ids = [...new Set([...value.map(({ resourceId }) => resourceId), ...shown.map(({ id }) => id)])].sort()
  const occupancy = useOccupancy(ids, window, excludeEventId)
  const byId = new Map(resources.map((resource) => [resource.id, resource]))

  if (bookable.length === 0 && value.length === 0)
    return scope === PERSONAL_SCOPE ? null : <p className="formHint">{text.field.empty}</p>

  const add = (resource: Resource) => onChange([...value, toBooking(resource)])

  const availability = (resourceId: string) => {
    const resource = byId.get(resourceId)
    return resource ? availabilityOf(resource, occupancy.get(resourceId), window.start, window.end) : 'unknown'
  }

  const isElsewhere = (resourceId: string) => {
    const resource = byId.get(resourceId)
    return resource !== undefined && !isBookableIn(resource, scope)
  }

  const statusOf = (booking: EventResourceBooking) => {
    const stored = saved.find(({ resourceId }) => resourceId === booking.resourceId)
    return stored?.status ? text.status[stored.status] : text.status.new
  }

  return (
    <FormField label={text.field.label}>
      <div className="resourcePicker">
        {value.length > 0 && (
          <ul className="resourceChosen">
            {value.map((booking) => (
              <li key={booking.resourceId} className="resourceChosenItem">
                <ResourceIcon name={booking.icon} />
                <span className="resourceName">{booking.name}</span>
                <span className="resourceStatus">{statusOf(booking)}</span>
                {isElsewhere(booking.resourceId) ? (
                  <span className="resourceAvailability is-closed">{text.field.otherCalendar}</span>
                ) : (
                  !saved.some(({ resourceId }) => resourceId === booking.resourceId) && (
                    <AvailabilityBadge availability={availability(booking.resourceId)} />
                  )
                )}
                {onShowUsage && <UsageButton name={booking.name} onClick={() => onShowUsage(booking)} />}
                <RemoveButton
                  label={text.field.remove(booking.name)}
                  onClick={() => onChange(value.filter(({ resourceId }) => resourceId !== booking.resourceId))}
                />
              </li>
            ))}
          </ul>
        )}
        {bookable.length > value.length && (
          <>
            <Input
              type="search"
              name="resourceSearch"
              aria-label={text.field.search}
              placeholder={text.field.search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {shown.length === 0 ? (
              <p className="formHint">{text.field.noMatch}</p>
            ) : (
              <ul className="resourceSuggestions">
                {shown.map((resource) => (
                  <li key={resource.id} className="resourceSuggestion">
                    <ResourceIcon name={resource.type?.icon ?? 'other'} />
                    <span className="resourceName">
                      {resource.name}
                      <span className="resourceMeta">
                        {[resource.type?.name, resource.approval && text.field.needsApproval]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <AvailabilityBadge availability={availability(resource.id)} />
                    {onShowUsage && (
                      <UsageButton name={resource.name} onClick={() => onShowUsage(toBooking(resource))} />
                    )}
                    <IconButton label={text.field.add(resource.name)} plain onClick={() => add(resource)}>
                      <PlusIcon size={16} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </FormField>
  )
}
