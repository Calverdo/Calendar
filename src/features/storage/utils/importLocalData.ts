import { PERSONAL_CALENDAR_ID } from '../../../config/calendars.ts'
import { normalizeCategoryName, type Category } from '../../../domain/category.ts'
import { NO_SERIES_LINK, toEventInput, type CalendarEvent } from '../../../domain/event.ts'
import { hasErrorCode } from '../../../utils/apiError.ts'
import type { HexColor } from '../../../utils/color.ts'
import { isRecord } from '../../../utils/parse.ts'
import type { Task, TaskInput, TaskRepository } from '../../tasks/index.ts'
import type { Template, TemplateRepository } from '../../templates/index.ts'
import type { CategoryRepository, ColorRepository, EventRepository } from '../types/storage.ts'

const MAX_NAME_ATTEMPTS = 20
const TEMPLATE_NAME_MAX_LENGTH = 60

export type LocalData = {
  events: readonly CalendarEvent[]
  tasks: readonly Task[]
  categories: readonly Category[]
  templates: readonly Template[]
  colors: readonly HexColor[]
}

export type ImportTarget = {
  events: EventRepository
  colors: ColorRepository
  tasks?: TaskRepository
  categories?: CategoryRepository
  templates?: TemplateRepository
}

export type ImportProgress = {
  userId: string
  categories: Record<string, string>
  tasks: Record<string, string>
  events: Record<string, string>
  templates: string[]
  colors: string[]
}

const isStringRecord = (value: unknown): value is Record<string, string> =>
  isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string')

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string')

export const emptyProgress = (userId: string): ImportProgress => ({
  userId,
  categories: {},
  tasks: {},
  events: {},
  templates: [],
  colors: [],
})

export const parseProgress = (value: unknown, userId: string): ImportProgress =>
  isRecord(value) &&
  value.userId === userId &&
  isStringRecord(value.categories) &&
  isStringRecord(value.tasks) &&
  isStringRecord(value.events) &&
  isStringList(value.templates) &&
  isStringList(value.colors)
    ? {
        userId,
        categories: value.categories,
        tasks: value.tasks,
        events: value.events,
        templates: value.templates,
        colors: value.colors,
      }
    : emptyProgress(userId)

export const importableData = (data: LocalData, target: ImportTarget): LocalData => ({
  events: data.events,
  tasks: target.tasks ? data.tasks : [],
  categories: target.categories ? data.categories : [],
  templates: target.templates ? data.templates : [],
  colors: data.colors,
})

export const countImportable = ({ events, tasks, templates }: LocalData) => ({
  events: events.length,
  tasks: tasks.length,
  templates: templates.length,
})

const isDetached = (event: CalendarEvent) => event.seriesId !== null

const withNumber = (name: string, number: number) => {
  const suffix = ` (${number})`
  return `${name.slice(0, TEMPLATE_NAME_MAX_LENGTH - suffix.length)}${suffix}`
}

export async function importLocalData(
  data: LocalData,
  target: ImportTarget,
  progress: ImportProgress,
  save: (progress: ImportProgress) => void,
) {
  const record = (change: (current: ImportProgress) => void) => {
    change(progress)
    save(progress)
  }

  if (target.categories && data.categories.length > 0) {
    const existing = await target.categories.list([PERSONAL_CALENDAR_ID])
    for (const category of data.categories) {
      if (progress.categories[category.id]) continue
      const name = normalizeCategoryName(category.name)
      const match = existing.find((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())
      const created = match ?? (await target.categories.create(PERSONAL_CALENDAR_ID, name))
      if (!match) existing.push(created)
      record((current) => {
        current.categories[category.id] = created.id
      })
    }
  }

  const categoryIds = (ids: readonly string[]) =>
    ids.map((id) => progress.categories[id]).filter((id): id is string => id !== undefined)

  if (target.tasks) {
    for (const task of data.tasks) {
      if (progress.tasks[task.id]) continue
      const isDone = task.status === 'done'
      const input: TaskInput = {
        title: task.title,
        notes: task.notes,
        dueDate: task.dueDate,
        dueTime: task.dueTime,
        estimateMinutes: task.estimateMinutes,
        status: task.status,
        priority: task.priority,
        categoryIds: categoryIds(task.categoryIds),
        builtinCategories: task.builtinCategories,
        checklist: task.checklist.map(({ title, done }) => ({ title, done })),
        assigneeId: null,
        recurrence: isDone ? null : task.recurrence,
        seriesDate: isDone ? null : task.seriesDate,
        seriesTime: isDone ? null : task.seriesTime,
      }
      const created = await target.tasks.create(PERSONAL_CALENDAR_ID, input)
      record((current) => {
        current.tasks[task.id] = created.id
      })
    }
  }

  const ordered = data.events.toSorted((a, b) => Number(isDetached(a)) - Number(isDetached(b)))
  for (const event of ordered) {
    if (progress.events[event.id]) continue
    const seriesId = event.seriesId === null ? undefined : progress.events[event.seriesId]
    const input = {
      ...toEventInput(event),
      categoryIds: categoryIds(event.categoryIds),
      taskId: event.taskId ? (progress.tasks[event.taskId] ?? null) : null,
      ...(seriesId ? { seriesId, originalDate: event.originalDate } : NO_SERIES_LINK),
    }
    const created = await target.events.create(PERSONAL_CALENDAR_ID, input, { notify: false })
    record((current) => {
      current.events[event.id] = created.id
    })
  }

  if (target.templates) {
    for (const template of data.templates) {
      if (progress.templates.includes(template.id)) continue
      for (let attempt = 1; ; attempt += 1) {
        try {
          const name = attempt === 1 ? template.name : withNumber(template.name, attempt)
          await target.templates.create(
            template.kind === 'event'
              ? { kind: 'event', name, content: template.content }
              : { kind: 'task', name, content: template.content },
          )
          break
        } catch (error) {
          if (!hasErrorCode(error, 'templateExists') || attempt >= MAX_NAME_ATTEMPTS) throw error
        }
      }
      record((current) => {
        current.templates.push(template.id)
      })
    }
  }

  for (const color of data.colors) {
    if (progress.colors.includes(color)) continue
    try {
      await target.colors.add(color)
    } catch (error) {
      if (!hasErrorCode(error, 'tooManyColors')) throw error
      break
    }
    record((current) => {
      current.colors.push(color)
    })
  }
}
