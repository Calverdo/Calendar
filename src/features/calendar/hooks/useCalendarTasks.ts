import { useCallback, useEffect, useMemo, useState } from 'react'
import { useHost } from '../../../context/HostContext.ts'
import { nearestView } from '../../../domain/calendarView.ts'
import { useStorage } from '../../storage/index.ts'
import { useResources } from '../../resources/index.ts'
import type { TaskAccess, TaskSetup } from '../../tasks/index.ts'
import type { CalendarView } from '../types/view.ts'

const NEVER = () => false
const READ_ONLY_TASKS: TaskAccess = { canCreateIn: NEVER, canEdit: NEVER, canProgress: NEVER, canDelete: NEVER }

type UseCalendarTasksOptions = {
  tasks: TaskSetup | undefined
  readOnly: boolean
  view: CalendarView
  setView: (view: CalendarView) => void
}

export function useCalendarTasks({ tasks, readOnly, view, setView }: UseCalendarTasksOptions) {
  const { features, views: hostViews } = useHost()
  const { tasks: taskRepository } = useStorage()
  const [isUnsupported, setIsUnsupported] = useState(false)
  const markUnsupported = useCallback(() => setIsUnsupported(true), [])
  const taskSetup = useMemo(
    () =>
      !tasks || !features.tasks || isUnsupported ? undefined : readOnly ? { ...tasks, access: READ_ONLY_TASKS } : tasks,
    [tasks, features.tasks, isUnsupported, readOnly],
  )
  const hasTasks = taskSetup !== undefined && taskRepository !== undefined
  const canCreateTasks =
    hasTasks &&
    (taskSetup.access.canCreateIn(taskSetup.targetCalendarId) ||
      taskSetup.choices.some((choice) => taskSetup.access.canCreateIn(choice.id)))
  const { repository: resourceRepository, resources, isLoading: isLoadingResources } = useResources()
  const hasResources = resourceRepository !== null && (resources.length > 0 || isLoadingResources)
  const views = useMemo(
    () => hostViews.filter((name) => (name !== 'tasks' || hasTasks) && (name !== 'resources' || hasResources)),
    [hasTasks, hasResources, hostViews],
  )
  useEffect(() => {
    if (views.length > 0 && !views.includes(view)) setView(nearestView(view, views))
  }, [views, view, setView])

  return {
    taskSetup,
    taskRepository,
    hasTasks,
    canCreateTasks,
    hasPlanner: taskSetup?.planning !== undefined,
    views,
    markUnsupported,
  }
}
