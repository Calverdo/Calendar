import { useMemo, useState } from 'react'
import { useHost } from '../../../context/HostContext.ts'
import { GUEST_TOUR_SCOPE, readTourSeen, writeTourSeen } from '../utils/tourSeen.ts'

type UseCalendarTourOptions = {
  tour: { scope: string } | undefined
  readOnly: boolean
  canCreateTasks: boolean
  hasTasks: boolean
  hasPlanner: boolean
}

export function useCalendarTour({ tour, readOnly, canCreateTasks, hasTasks, hasPlanner }: UseCalendarTourOptions) {
  const { features } = useHost()
  const scope = tour && features.tips && !readOnly ? tour.scope : null
  const [start, setStart] = useState<'auto' | 'manual' | null>(() =>
    scope !== null && ![scope, GUEST_TOUR_SCOPE].some(readTourSeen) ? 'auto' : null,
  )
  const options = useMemo(
    () => ({
      isTouch: typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
      hasShortcuts: features.shortcuts,
      canCreateTasks,
      hasTasks,
      hasPlanner,
    }),
    [features.shortcuts, canCreateTasks, hasTasks, hasPlanner],
  )

  return {
    isAvailable: scope !== null,
    start: scope !== null ? start : null,
    options,
    restart: () => setStart('manual'),
    close: () => {
      if (scope !== null) writeTourSeen(scope)
      setStart(null)
    },
  }
}
