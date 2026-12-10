import type {
  Resource,
  ResourceDecision,
  ResourceInput,
  ResourceOccupancy,
  ResourceRequest,
  ResourceType,
  ResourceTypeInput,
} from '../utils/resources.ts'

export type OccupancyQuery = {
  resourceIds: readonly string[]
  from: number
  to: number
  excludeEventId?: string | null
}

export interface ResourceRepository {
  list(): Promise<Resource[]>
  occupancy(query: OccupancyQuery): Promise<ResourceOccupancy[]>
  listRequests(): Promise<ResourceRequest[]>
  decide(eventId: string, resourceId: string, decision: ResourceDecision): Promise<void>
  listTypes(teamId: string): Promise<ResourceType[]>
  createType(teamId: string, input: ResourceTypeInput): Promise<ResourceType>
  updateType(teamId: string, typeId: string, input: ResourceTypeInput): Promise<ResourceType>
  deleteType(teamId: string, typeId: string): Promise<void>
  listManaged(teamId: string): Promise<Resource[]>
  createResource(teamId: string, input: ResourceInput): Promise<Resource>
  updateResource(teamId: string, resourceId: string, input: ResourceInput): Promise<Resource>
  deleteResource(teamId: string, resourceId: string): Promise<void>
  subscribe(listener: () => void): () => void
}
