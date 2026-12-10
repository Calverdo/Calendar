import { useCallback, useEffect } from 'react'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { useStorage } from '../../storage/index.ts'
import type { Resource } from '../utils/resources.ts'

const NO_RESOURCES: Resource[] = []

const noResources = async () => NO_RESOURCES

export function useResources(active = true) {
  const { resources: repository, version } = useStorage()
  const source = active ? (repository ?? null) : null
  const load = useCallback(() => (source ? source.list() : noResources()), [source])
  const { data, error, isLoading, reload } = useAsyncResource(load, NO_RESOURCES, version)

  useEffect(() => source?.subscribe(reload), [source, reload])

  return { repository: source, resources: error ? NO_RESOURCES : data, isLoading, error, reload }
}
