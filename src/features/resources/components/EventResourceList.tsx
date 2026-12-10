import type { EventResourceBooking } from '../../../domain/resource.ts'
import { useI18n } from '../../../i18n/index.ts'
import { classNames } from '../../../utils/classNames.ts'
import { ResourceIcon } from './ResourceIcon.tsx'

export function EventResourceList({ resources }: { resources: readonly EventResourceBooking[] }) {
  const { m } = useI18n()
  if (resources.length === 0) return null
  return (
    <ul className="eventResources" aria-label={m.resources.field.label}>
      {resources.map(({ resourceId, name, icon, status }) => (
        <li key={resourceId} className={classNames('eventResource', status && `is-${status}`)}>
          <ResourceIcon name={icon} size={14} />
          <span>{name}</span>
          {status && status !== 'confirmed' && (
            <span className="eventResourceStatus">{m.resources.status[status]}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
