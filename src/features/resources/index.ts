export { createLazyResourceRepository } from './repositories/LazyResourceRepository.ts'
export type { OccupancyQuery, ResourceRepository } from './types/resources.ts'
export { useResources } from './hooks/useResources.ts'
export { ResourcePicker } from './components/ResourcePicker.tsx'
export { windowOf } from './utils/resources.ts'
export { EventResourceList } from './components/EventResourceList.tsx'
export { ResourcesSection } from './components/ResourcesSection.tsx'
export { ResourceChoices } from './components/ResourceChoices.tsx'
export { useResourceBusy } from './hooks/useResourceBusy.ts'
export { ResourceIcon } from './components/ResourceIcon.tsx'
export { useResourceUsageEvents } from './hooks/useResourceUsageEvents.ts'
export { LazyResourceUsageBar, LazyResourceUsageChooser } from './components/LazyResourceUsage.tsx'
export {
  isResourceUsageEvent,
  resourceUsageKindOf,
  usagePeriodAt,
  type ResourceUsagePick,
  type ResourceUsagePeriod,
} from './utils/usage.ts'
export { isBookableIn, isUsableIn, PERSONAL_SCOPE } from './utils/access.ts'
export type { Resource } from './utils/resources.ts'
