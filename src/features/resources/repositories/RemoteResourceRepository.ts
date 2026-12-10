import type { ApiClient } from '../../../utils/api.ts'
import { parseList, requireValue } from '../../../utils/parse.ts'
import type { OccupancyQuery, ResourceRepository } from '../types/resources.ts'
import {
  parseOccupancy,
  parseResource,
  parseResourceRequest,
  parseResourceType,
  type ResourceDecision,
  type ResourceInput,
  type ResourceTypeInput,
} from '../utils/resources.ts'

const teamPath = (teamId: string, rest: string) => `/teams/${encodeURIComponent(teamId)}/${rest}`

export class RemoteResourceRepository implements Omit<ResourceRepository, 'subscribe'> {
  readonly #api: ApiClient

  constructor(api: ApiClient) {
    this.#api = api
  }

  async list() {
    return parseList(await this.#api.get<unknown>('/resources'), parseResource)
  }

  async occupancy({ resourceIds, from, to, excludeEventId = null }: OccupancyQuery) {
    if (resourceIds.length === 0) return []
    const body = {
      resourceIds,
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString(),
      excludeEventId,
    }
    return parseList(await this.#api.post<unknown>('/resources/occupancy', body), parseOccupancy)
  }

  async listRequests() {
    return parseList(await this.#api.get<unknown>('/resource-requests'), parseResourceRequest)
  }

  async decide(eventId: string, resourceId: string, decision: ResourceDecision) {
    await this.#api.post('/resource-requests/decide', { eventId, resourceId, decision })
  }

  async listTypes(teamId: string) {
    return parseList(await this.#api.get<unknown>(teamPath(teamId, 'resource-types')), parseResourceType)
  }

  async createType(teamId: string, input: ResourceTypeInput) {
    return requireValue(parseResourceType(await this.#api.post<unknown>(teamPath(teamId, 'resource-types'), input)))
  }

  async updateType(teamId: string, typeId: string, input: ResourceTypeInput) {
    const path = teamPath(teamId, `resource-types/${encodeURIComponent(typeId)}`)
    return requireValue(parseResourceType(await this.#api.put<unknown>(path, input)))
  }

  async deleteType(teamId: string, typeId: string) {
    await this.#api.delete(teamPath(teamId, `resource-types/${encodeURIComponent(typeId)}`))
  }

  async listManaged(teamId: string) {
    return parseList(await this.#api.get<unknown>(teamPath(teamId, 'resources')), parseResource)
  }

  async createResource(teamId: string, input: ResourceInput) {
    return requireValue(parseResource(await this.#api.post<unknown>(teamPath(teamId, 'resources'), input)))
  }

  async updateResource(teamId: string, resourceId: string, input: ResourceInput) {
    const path = teamPath(teamId, `resources/${encodeURIComponent(resourceId)}`)
    return requireValue(parseResource(await this.#api.put<unknown>(path, input)))
  }

  async deleteResource(teamId: string, resourceId: string) {
    await this.#api.delete(teamPath(teamId, `resources/${encodeURIComponent(resourceId)}`))
  }
}
