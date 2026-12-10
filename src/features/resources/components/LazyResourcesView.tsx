import { Suspense } from 'react'
import { lazyComponent } from '../../../utils/lazyComponent.ts'
import type { ResourcesViewProps } from './ResourcesView.tsx'

const ResourcesView = lazyComponent(async () => (await import('./ResourcesView.tsx')).ResourcesView)

export function LazyResourcesView(props: ResourcesViewProps) {
  return (
    <Suspense fallback={null}>
      <ResourcesView {...props} />
    </Suspense>
  )
}
