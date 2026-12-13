import { useCallback, useEffect, useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { ConfirmModal } from '../../../components/ConfirmModal.tsx'
import { IconButton } from '../../../components/IconButton.tsx'
import { PencilIcon } from '../../../components/Icons.tsx'
import { ItemList } from '../../../components/ItemList.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { RemoveButton } from '../../../components/RemoveButton.tsx'
import { SegmentedControl } from '../../../components/SegmentedControl.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useConfirm } from '../../../hooks/useConfirm.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useStorage } from '../../storage/index.ts'
import type { ResourceRepository } from '../types/resources.ts'
import {
  EMPTY_TYPE,
  type Resource,
  type ResourceInput,
  type ResourceRequest,
  type ResourceType,
} from '../utils/resources.ts'
import { ResourceForm } from './ResourceForm.tsx'
import { ResourceIcon } from './ResourceIcon.tsx'
import { ResourceRequests } from './ResourceRequests.tsx'
import { ResourceTypeForm } from './ResourceTypeForm.tsx'

type Editing<T> = { kind: 'new' } | { kind: 'edit'; item: T } | null

const PANELS = ['resources', 'types'] as const
type Panel = (typeof PANELS)[number]

const EMPTY: { types: ResourceType[]; resources: Resource[]; requests: ResourceRequest[] } = {
  types: [],
  resources: [],
  requests: [],
}

const toInput = (resource: Resource): ResourceInput => ({
  typeId: resource.typeId,
  name: resource.name,
  description: resource.description,
  capacity: resource.capacity,
  bufferMinutes: resource.bufferMinutes,
  approval: resource.approval,
  timeZone: resource.timeZone,
  hours: resource.hours,
  values: resource.values,
})

function useTeamResources(repository: ResourceRepository, teamId: string) {
  const load = useCallback(async () => {
    const [types, resources, requests] = await Promise.all([
      repository.listTypes(teamId),
      repository.listManaged(teamId),
      repository.listRequests(),
    ])
    const own = new Set(resources.map(({ id }) => id))
    return { types, resources, requests: requests.filter(({ resourceId }) => own.has(resourceId)) }
  }, [repository, teamId])
  const state = useAsyncResource(load, EMPTY)
  useEffect(() => repository.subscribe(state.reload), [repository, state.reload])
  return state
}

export function ResourcesSection({ teamId }: { teamId: string }) {
  const { resources: repository } = useStorage()
  return repository ? <TeamResources repository={repository} teamId={teamId} /> : null
}

function TeamResources({ repository, teamId }: { repository: ResourceRepository; teamId: string }) {
  const { m } = useI18n()
  const text = m.resources.settings
  const zone = useViewerTimeZone()
  const { data, error, reload } = useTeamResources(repository, teamId)
  const [type, setType] = useState<Editing<ResourceType>>(null)
  const [resource, setResource] = useState<Editing<Resource>>(null)
  const removeType = useConfirm<ResourceType>()
  const removeResource = useConfirm<Resource>()
  const [chosenPanel, setPanel] = useState<Panel | null>(null)
  const panel = chosenPanel ?? (data.types.length > 0 ? 'resources' : 'types')

  const after = async (action: Promise<unknown>) => {
    await action
    reload()
  }

  return (
    <>
      <ErrorMessage message={error} />
      {data.requests.length > 0 && (
        <ResourceRequests
          requests={data.requests}
          onDecide={(request, decision) => after(repository.decide(request.eventId, request.resourceId, decision))}
        />
      )}
      <div className="resourcesSwitch">
        <SegmentedControl
          label={text.show}
          value={panel}
          options={PANELS.map((value) => ({ value, label: value === 'types' ? text.types : text.list }))}
          onChange={setPanel}
        />
      </div>
      {panel === 'types' && (
        <PageSection title={text.types} description={text.typesDescription}>
          <ItemList items={data.types} empty={text.noTypes} className="resourceTypeList">
            {(item) => (
              <li key={item.id} className="resourceListItem">
                <ResourceIcon name={item.icon} />
                <span className="resourceName">{item.name}</span>
                <span className="resourceMeta">{item.fields.map(({ name }) => name).join(', ')}</span>
                <IconButton label={text.editType(item.name)} plain onClick={() => setType({ kind: 'edit', item })}>
                  <PencilIcon size={16} />
                </IconButton>
                <RemoveButton label={text.deleteType(item.name)} onClick={() => removeType.ask(item)} />
              </li>
            )}
          </ItemList>
          {type ? (
            <ResourceTypeForm
              key={type.kind === 'edit' ? type.item.id : 'new'}
              initialValues={type.kind === 'edit' ? type.item : EMPTY_TYPE}
              submitLabel={type.kind === 'edit' ? text.save : text.create}
              pendingLabel={type.kind === 'edit' ? text.saving : text.creating}
              onCancel={() => setType(null)}
              onSubmit={async (values) => {
                await after(
                  type.kind === 'edit'
                    ? repository.updateType(teamId, type.item.id, values)
                    : repository.createType(teamId, values),
                )
                setType(null)
                setPanel('types')
              }}
            />
          ) : (
            <Button variant="outline" onClick={() => setType({ kind: 'new' })}>
              {text.addType}
            </Button>
          )}
        </PageSection>
      )}
      {panel === 'resources' && (
        <PageSection title={text.list} description={text.description}>
          {data.types.length === 0 ? (
            <>
              <p className="emptyHint">{text.noTypes}</p>
              <Button
                variant="outline"
                onClick={() => {
                  setPanel('types')
                  setType({ kind: 'new' })
                }}
              >
                {text.addType}
              </Button>
            </>
          ) : (
            <>
              <ItemList items={data.resources} empty={text.noResources} className="resourceList">
                {(item) => (
                  <li key={item.id} className="resourceListItem">
                    <ResourceIcon name={item.type?.icon ?? 'other'} />
                    <span className="resourceName">{item.name}</span>
                    <span className="resourceMeta">
                      {[item.type?.name, text.summary(item.capacity, item.approval)].filter(Boolean).join(' · ')}
                    </span>
                    <IconButton
                      label={text.editResource(item.name)}
                      plain
                      onClick={() => setResource({ kind: 'edit', item })}
                    >
                      <PencilIcon size={16} />
                    </IconButton>
                    <RemoveButton label={text.deleteResource(item.name)} onClick={() => removeResource.ask(item)} />
                  </li>
                )}
              </ItemList>
              {resource ? (
                <ResourceForm
                  key={resource.kind === 'edit' ? resource.item.id : 'new'}
                  types={data.types}
                  initialValues={
                    resource.kind === 'edit'
                      ? toInput(resource.item)
                      : {
                          typeId: data.types[0].id,
                          name: '',
                          description: '',
                          capacity: 1,
                          bufferMinutes: 0,
                          approval: false,
                          timeZone: zone,
                          hours: [],
                          values: {},
                        }
                  }
                  submitLabel={resource.kind === 'edit' ? text.save : text.create}
                  pendingLabel={resource.kind === 'edit' ? text.saving : text.creating}
                  onCancel={() => setResource(null)}
                  onSubmit={async (values) => {
                    await after(
                      resource.kind === 'edit'
                        ? repository.updateResource(teamId, resource.item.id, values)
                        : repository.createResource(teamId, values),
                    )
                    setResource(null)
                  }}
                />
              ) : (
                <Button variant="outline" onClick={() => setResource({ kind: 'new' })}>
                  {text.addResource}
                </Button>
              )}
            </>
          )}
        </PageSection>
      )}
      {removeType.target && (
        <ConfirmModal
          title={text.deleteType(removeType.target.name)}
          confirmLabel={m.common.delete}
          pendingLabel={m.common.deleting}
          tone="danger"
          onClose={removeType.close}
          onConfirm={() => after(repository.deleteType(teamId, removeType.target!.id))}
        >
          <p>{text.deleteTypeConfirm(removeType.target.name)}</p>
        </ConfirmModal>
      )}
      {removeResource.target && (
        <ConfirmModal
          title={text.deleteResource(removeResource.target.name)}
          confirmLabel={m.common.delete}
          pendingLabel={m.common.deleting}
          tone="danger"
          onClose={removeResource.close}
          onConfirm={() => after(repository.deleteResource(teamId, removeResource.target!.id))}
        >
          <p>{text.deleteResourceConfirm(removeResource.target.name)}</p>
        </ConfirmModal>
      )}
    </>
  )
}
