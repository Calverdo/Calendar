import { useI18n } from '../../../i18n/index.ts'
import { useResources } from '../hooks/useResources.ts'
import { isBookableIn } from '../utils/access.ts'
import { ResourceIcon } from './ResourceIcon.tsx'

type ResourceChoicesProps = {
  scope: string
  value: readonly string[]
  onChange: (resourceIds: string[]) => void
}

export function ResourceChoices({ scope, value, onChange }: ResourceChoicesProps) {
  const { m } = useI18n()
  const text = m.resources.bookingPage
  const { resources } = useResources()
  const choices = resources.filter((resource) => isBookableIn(resource, scope) && !resource.approval)
  if (choices.length === 0) return null
  const chosen = new Set(value)
  return (
    <fieldset className="resourceChoices">
      <legend>{text.label}</legend>
      <p className="formHint">{text.hint}</p>
      {choices.map((resource) => (
        <label key={resource.id} className="resourceChoice">
          <input
            type="checkbox"
            name="bookingResource"
            checked={chosen.has(resource.id)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...value, resource.id]
                  : value.filter((resourceId) => resourceId !== resource.id),
              )
            }
          />
          <ResourceIcon name={resource.type?.icon ?? 'other'} />
          {resource.name}
        </label>
      ))}
    </fieldset>
  )
}
