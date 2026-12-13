import type { Resource } from './resources.ts'

export const PERSONAL_SCOPE = 'personal'

export const isBookableIn = (
  resource: Pick<Resource, 'bookableTeamIds' | 'bookablePersonally'>,
  scope: string | null,
) =>
  scope === PERSONAL_SCOPE ? resource.bookablePersonally : scope !== null && resource.bookableTeamIds.includes(scope)

export const isUsableIn = (resource: Resource, scope: string | null) =>
  isBookableIn(resource, scope) ||
  (resource.owner.kind === 'team' && resource.owner.teamId === scope && (resource.canApprove || resource.canManage))
