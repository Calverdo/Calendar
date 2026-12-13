import { Suspense } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'
import type { ResourceUsageBarProps, ResourceUsageChooserProps } from './ResourceUsage.tsx'

const ResourceUsageBar = lazyComponent(async () => (await import('./ResourceUsage.tsx')).ResourceUsageBar)
const ResourceUsageChooser = lazyComponent(async () => (await import('./ResourceUsage.tsx')).ResourceUsageChooser)

export function LazyResourceUsageBar(props: ResourceUsageBarProps) {
  return (
    <Suspense fallback={null}>
      <ResourceUsageBar {...props} />
    </Suspense>
  )
}

export function LazyResourceUsageChooser(props: ResourceUsageChooserProps) {
  return (
    <Suspense fallback={null}>
      <ResourceUsageChooser {...props} />
    </Suspense>
  )
}
