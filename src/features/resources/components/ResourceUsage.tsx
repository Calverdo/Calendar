import { Button } from '../../../components/Button.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { SelectField } from '../../../components/SelectField.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { groupByType, type Resource } from '../utils/resources.ts'
import { ResourceIcon } from './ResourceIcon.tsx'

export type ResourceUsageBarProps = {
  resources: readonly Resource[]
  resource: Resource
  isPicking: boolean
  onSelect: (resourceId: string) => void
  onClose: () => void
}

const labelOf = (resource: Resource) => (resource.type ? `${resource.name} (${resource.type.name})` : resource.name)

export function ResourceUsageBar({ resources, resource, isPicking, onSelect, onClose }: ResourceUsageBarProps) {
  const { m } = useI18n()
  const text = m.resources.usage
  return (
    <section className="resourceUsageBar" aria-label={text.title(resource.name)}>
      <ResourceIcon name={resource.type?.icon ?? 'other'} size={20} />
      <div className="resourceUsageText">
        <strong>{text.title(resource.name)}</strong>
        <span className="resourceUsageHint">{isPicking ? text.hintPick : text.hintCreate}</span>
      </div>
      {resources.length > 1 && (
        <SelectField
          label={text.resource}
          name="usageResource"
          value={resource.id}
          options={groupByType(resources).flatMap((group) =>
            group.resources.map((entry) => ({ value: entry.id, label: labelOf(entry) })),
          )}
          onChange={onSelect}
        />
      )}
      <Button variant="outline" onClick={onClose}>
        {isPicking ? text.back : m.common.close}
      </Button>
    </section>
  )
}

export type ResourceUsageChooserProps = {
  resources: readonly Resource[]
  onSelect: (resourceId: string) => void
  onClose: () => void
}

export function ResourceUsageChooser({ resources, onSelect, onClose }: ResourceUsageChooserProps) {
  const { m } = useI18n()
  const text = m.resources.usage
  return (
    <Modal title={text.choose} onClose={onClose}>
      {resources.length === 0 ? (
        <p className="emptyHint">{text.empty}</p>
      ) : (
        groupByType(resources).map((group) => (
          <section key={group.name} className="resourceUsageGroup">
            {group.name && <h3 className="resourceUsageGroupTitle">{group.name}</h3>}
            <ul className="resourceUsageList">
              {group.resources.map((resource) => (
                <li key={resource.id}>
                  <button type="button" className="resourceUsageChoice" onClick={() => onSelect(resource.id)}>
                    <ResourceIcon name={resource.type?.icon ?? 'other'} />
                    <span className="resourceName">{resource.name}</span>
                    {resource.owner.kind === 'team' && resource.owner.teamName && (
                      <span className="resourceMeta">{m.resources.owner.team(resource.owner.teamName)}</span>
                    )}
                    {resource.owner.kind === 'host' && <span className="resourceMeta">{m.resources.owner.host}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Modal>
  )
}
