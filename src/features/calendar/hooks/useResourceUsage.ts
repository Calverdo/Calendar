import { useMemo, useState } from 'react'
import { isUsableIn, useResources, type Resource, type ResourceUsagePick } from '../../resources/index.ts'
import type { CalendarView } from '../types/view.ts'

const USAGE_VIEWS: readonly CalendarView[] = ['day', 'week', 'month']

type UsageState = {
  resourceId: string
  scope: string
  view: CalendarView
  date: string
  pick: ResourceUsagePick | null
}

type ResourceUsageOptions = {
  views: readonly CalendarView[]
  view: CalendarView
  anchor: string
  show: (view: CalendarView, date: string) => void
  scope: string | null
}

const usableIn = (resources: readonly Resource[], scope: string | null) =>
  resources.filter((resource) => isUsableIn(resource, scope)).toSorted((a, b) => a.name.localeCompare(b.name))

export function useResourceUsage({ views, view, anchor, show, scope }: ResourceUsageOptions) {
  const { repository, resources, isLoading } = useResources()
  const [state, setState] = useState<UsageState | null>(null)
  const [isChoosing, setIsChoosing] = useState(false)
  const usageViews = useMemo(() => views.filter((name) => USAGE_VIEWS.includes(name)), [views])
  const choices = useMemo(() => usableIn(resources, scope), [resources, scope])
  const shown = useMemo(() => (state ? usableIn(resources, state.scope) : []), [resources, state])
  const isMissing = state !== null && !isLoading && !shown.some(({ id }) => id === state.resourceId)
  const active = isMissing ? null : state
  const canShow = repository !== null && usageViews.length > 0
  const isAvailable = canShow && scope !== null && choices.length > 0

  const start = (resourceId: string, pick: ResourceUsagePick | null = null) => {
    const usageScope = active?.scope ?? pick?.scope ?? scope
    if (!usageScope) return
    setIsChoosing(false)
    setState({
      resourceId,
      scope: usageScope,
      view: active?.view ?? view,
      date: active?.date ?? anchor,
      pick: active ? active.pick : pick,
    })
    if (active) return
    const date = pick?.date ?? anchor
    const target = usageViews.includes(view) ? view : (usageViews.find((name) => name === 'week') ?? usageViews[0])
    if (target !== view || pick) show(target, date)
  }
  const end = () => {
    setState(null)
    if (active) show(active.view, active.date)
  }
  const finish = () => setState(null)

  return {
    isAvailable,
    canShow,
    choices,
    resources: shown,
    resource: active ? (shown.find(({ id }) => id === active.resourceId) ?? null) : null,
    pick: active?.pick ?? null,
    isActive: active !== null,
    views: active ? usageViews : views,
    isChoosing,
    choose: isAvailable ? () => setIsChoosing(true) : undefined,
    closeChooser: () => setIsChoosing(false),
    start,
    end,
    finish,
  }
}
