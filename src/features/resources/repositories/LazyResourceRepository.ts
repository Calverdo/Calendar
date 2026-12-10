import type { ApiClient } from '../../../utils/api.ts'
import type { LiveSocket } from '../../../utils/liveSocket.ts'
import type { ResourceRepository } from '../types/resources.ts'
import { RESOURCES_CHANGED } from '../utils/events.ts'

type Remote = Omit<ResourceRepository, 'subscribe'>

type Method = keyof Remote

const METHODS: readonly Method[] = [
  'list',
  'occupancy',
  'listRequests',
  'decide',
  'listTypes',
  'createType',
  'updateType',
  'deleteType',
  'listManaged',
  'createResource',
  'updateResource',
  'deleteResource',
]

export const createLazyResourceRepository = (api: ApiClient, socket?: LiveSocket): ResourceRepository => {
  let loaded: Promise<Remote> | null = null
  const remote = () =>
    (loaded ??= import('./RemoteResourceRepository.ts').then(
      ({ RemoteResourceRepository }) => new RemoteResourceRepository(api),
    ))
  const forward = Object.fromEntries(
    METHODS.map((method) => [
      method,
      async (...args: unknown[]) => {
        const target = await remote()
        return (target[method] as (...values: unknown[]) => unknown)(...args)
      },
    ]),
  ) as unknown as Remote
  return {
    ...forward,
    subscribe(listener) {
      if (!socket) return () => undefined
      return socket.subscribe((message) => {
        if (message.type === RESOURCES_CHANGED) listener()
      })
    },
  }
}
