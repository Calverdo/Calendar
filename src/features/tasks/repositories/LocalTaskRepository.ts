import { AppError } from '../../../utils/appError.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'
import type { Task, TaskChecklistItem, TaskInput, TaskQuery, TaskRepository, TaskStatus } from '../types/task.ts'
import {
  isTaskDone,
  MAX_DONE_TASKS,
  nextTaskOccurrence,
  normalizeTaskInput,
  parseTask,
  sortTasks,
} from '../utils/task.ts'

const STORAGE_KEY = 'calendar.tasks.v1'

const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

const completion = (current: Task | null, status: TaskStatus) =>
  status !== 'done' ? null : current && isTaskDone(current) ? current.completedAt : new Date().toISOString()

const taskFields = (input: TaskInput, current: Task | null) => {
  const {
    title,
    notes,
    dueDate,
    dueTime,
    estimateMinutes,
    status,
    priority,
    categoryIds,
    builtinCategories,
    checklist,
    recurrence,
    seriesDate,
    seriesTime,
  } = normalizeTaskInput(input)
  const known = new Set(current?.checklist.map((item) => item.id) ?? [])
  const used = new Set<string>()
  const items: TaskChecklistItem[] = checklist.map(({ id, title: itemTitle, done }) => {
    const kept = id && known.has(id) && !used.has(id) ? id : createId()
    used.add(kept)
    return { id: kept, title: itemTitle, done }
  })
  return {
    title,
    notes,
    dueDate,
    dueTime,
    estimateMinutes,
    status,
    priority,
    categoryIds,
    builtinCategories,
    checklist: items,
    recurrence,
    seriesDate,
    seriesTime,
    completedAt: completion(current, status),
  }
}

const nextInSeries = (task: Task): Task | null => {
  if (!task.recurrence || !task.dueDate) return null
  const next = nextTaskOccurrence(task.seriesDate ?? task.dueDate, task.recurrence)
  if (!next) return null
  const timestamp = new Date().toISOString()
  return {
    ...task,
    id: createId(),
    status: 'open',
    dueDate: next.dueDate,
    dueTime: task.seriesDate ? task.seriesTime : task.dueTime,
    recurrence: next.recurrence,
    seriesDate: null,
    seriesTime: null,
    checklist: task.checklist.map((item) => ({ ...item, id: createId(), done: false })),
    completedAt: null,
    completedBy: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    version: 1,
  }
}

export type TaskBlockStore = { releaseTaskBlocks(taskId: string, unlink: boolean): Promise<void> }

export class LocalTaskRepository implements TaskRepository {
  readonly #tasks: LocalStorageList<Task>
  readonly #blocks: TaskBlockStore | undefined

  constructor(storageName?: string, blocks?: TaskBlockStore) {
    this.#tasks = new LocalStorageList(scopedKey(STORAGE_KEY, storageName), parseTask, 'saveTasksFailed')
    this.#blocks = blocks
  }

  async listAll() {
    return this.#tasks.read()
  }

  async clear() {
    this.#tasks.write([])
  }

  async list({ calendarIds, from, to, completed }: TaskQuery) {
    const hasRange = from !== undefined && to !== undefined
    const matches = this.#tasks
      .read()
      .filter(
        (task) =>
          calendarIds.includes(task.calendarId) &&
          (!hasRange || (task.dueDate !== null && task.dueDate >= from && task.dueDate <= to)),
      )
    const open = completed === true ? [] : matches.filter((task) => !isTaskDone(task))
    const done = completed === false ? [] : sortTasks(matches.filter(isTaskDone))
    return [...open, ...(hasRange ? done : done.slice(0, MAX_DONE_TASKS))]
  }

  async create(calendarId: string, input: TaskInput) {
    const timestamp = new Date().toISOString()
    const task: Task = {
      ...taskFields(input, null),
      id: createId(),
      calendarId,
      assignee: null,
      completedBy: null,
      createdBy: null,
      createdAt: timestamp,
      updatedAt: timestamp,
      version: 1,
    }
    this.#tasks.update((tasks) => [...tasks, task])
    return task
  }

  async update(id: string, input: TaskInput, version?: number) {
    await this.#releaseOnDone(id, version, normalizeTaskInput(input).status)
    return this.#change(id, version, (task) => ({ ...task, ...taskFields(input, task) }))
  }

  async setStatus(id: string, status: TaskStatus, version?: number) {
    await this.#releaseOnDone(id, version, status)
    return this.#change(id, version, (task) =>
      task.status === status ? task : { ...task, status, completedAt: completion(task, status) },
    )
  }

  async setChecklistItem(id: string, itemId: string, done: boolean, version?: number) {
    return this.#change(id, version, (task) => {
      const item = task.checklist.find((entry) => entry.id === itemId)
      if (!item) throw new AppError('taskNotFound')
      if (item.done === done) return task
      return { ...task, checklist: task.checklist.map((entry) => (entry.id === itemId ? { ...entry, done } : entry)) }
    })
  }

  async move(id: string, calendarId: string, version?: number) {
    return this.#change(id, version, (task) =>
      task.calendarId === calendarId ? task : { ...task, calendarId, categoryIds: [] },
    )
  }

  async remove(id: string, version?: number) {
    this.#find(id, version)
    await this.#blocks?.releaseTaskBlocks(id, true)
    this.#tasks.update((tasks) => tasks.filter((task) => task.id !== id))
  }

  async #releaseOnDone(id: string, version: number | undefined, status: TaskStatus) {
    const current = this.#find(id, version)
    if (status === 'done' && !isTaskDone(current)) await this.#blocks?.releaseTaskBlocks(id, false)
  }

  #find(id: string, version?: number) {
    const task = this.#tasks.read().find((entry) => entry.id === id)
    if (!task) throw new AppError('taskNotFound')
    if (version !== undefined && version !== task.version) throw new AppError('taskChanged')
    return task
  }

  #change(id: string, version: number | undefined, change: (task: Task) => Task) {
    const current = this.#find(id, version)
    const next = change(current)
    if (next === current) return current
    const following = !isTaskDone(current) && isTaskDone(next) ? nextInSeries(next) : null
    const saved = {
      ...next,
      recurrence: isTaskDone(next) && !isTaskDone(current) ? null : next.recurrence,
      updatedAt: new Date().toISOString(),
      version: current.version + 1,
    }
    this.#tasks.update((tasks) => [
      ...tasks.map((task) => (task.id === id ? saved : task)),
      ...(following ? [following] : []),
    ])
    return saved
  }
}
