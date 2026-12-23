import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TaskInput } from '../types/task.ts'
import { EMPTY_TASK_INPUT } from '../utils/task.ts'
import { LocalEventRepository } from '../../events/index.ts'
import { createEventInput } from '../../../domain/event.ts'
import { createRecurrence } from '../../../domain/recurrence.ts'
import { LocalTaskRepository } from './LocalTaskRepository.ts'
import { codeOf, createStorage } from '../../../test/storage.ts'

const input = (fields: Partial<TaskInput> = {}): TaskInput => ({ ...EMPTY_TASK_INPUT, title: 'Steuer', ...fields })

describe('LocalTaskRepository', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
  })

  it('creates tasks without assignee and lists them by range', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const due = await repository.create('personal', input({ dueDate: '2026-11-25', assigneeId: 'u1' }))
    await repository.create('personal', input({ title: 'Irgendwann' }))
    await repository.create('other', input({ dueDate: '2026-11-25' }))
    expect(due).toMatchObject({ version: 1, assignee: null, completedAt: null })
    expect(await repository.list({ calendarIds: ['personal'] })).toHaveLength(2)
    const ranged = await repository.list({ calendarIds: ['personal'], from: '2026-11-24', to: '2026-11-30' })
    expect(ranged.map(({ id }) => id)).toEqual([due.id])
  })

  it('completes, reopens and counts versions', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const created = await repository.create('personal', input())
    const done = await repository.setStatus(created.id, 'done', 1)
    expect(done.version).toBe(2)
    expect(done.completedAt).not.toBeNull()
    expect(await repository.list({ calendarIds: ['personal'], completed: false })).toHaveLength(0)
    const reopened = await repository.setStatus(created.id, 'inProgress', 2)
    expect(reopened).toMatchObject({ version: 3, status: 'inProgress', completedAt: null })
  })

  it('rejects stale versions and unknown tasks', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const created = await repository.create('personal', input())
    await repository.update(created.id, input({ title: 'Neu' }), 1)
    expect(await codeOf(repository.update(created.id, input({ title: 'Alt' }), 1))).toBe('taskChanged')
    expect(await codeOf(repository.remove('missing'))).toBe('taskNotFound')
  })

  it('keeps checklist ids, ticks items and drops categories when moving', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const created = await repository.create(
      'personal',
      input({ categoryIds: ['k1'], checklist: [{ title: 'Eins', done: false }] }),
    )
    const [item] = created.checklist
    const ticked = await repository.setChecklistItem(created.id, item.id, true, 1)
    expect(ticked.checklist).toEqual([{ id: item.id, title: 'Eins', done: true }])
    const edited = await repository.update(
      created.id,
      input({
        categoryIds: ['k1'],
        checklist: [
          { id: item.id, title: 'Eins!', done: true },
          { title: 'Zwei', done: false },
        ],
      }),
      2,
    )
    expect(edited.checklist[0].id).toBe(item.id)
    expect(edited.checklist).toHaveLength(2)
    expect(await codeOf(repository.setChecklistItem(created.id, 'missing', true))).toBe('taskNotFound')
    const moved = await repository.move(created.id, 'second', edited.version)
    expect(moved.categoryIds).toEqual([])
  })

  it('moves and deletes', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const created = await repository.create('personal', input())
    const moved = await repository.move(created.id, 'second', created.version)
    expect(moved.calendarId).toBe('second')
    await repository.remove(created.id, moved.version)
    expect(await repository.list({ calendarIds: ['personal', 'second'] })).toHaveLength(0)
  })

  it('removes future blocks when a task is done and unlinks the rest when it is deleted', async () => {
    const events = new LocalEventRepository('test.events')
    const repository = new LocalTaskRepository('test.tasks', events)
    const task = await repository.create('personal', input({ estimateMinutes: 120 }))
    const block = (date: string) => ({ ...createEventInput(date, 9, 'UTC'), taskId: task.id })
    const past = await events.create('personal', block('2020-01-06'))
    await events.create('personal', block('2099-01-06'))
    const done = await repository.setStatus(task.id, 'done', task.version)
    expect((await events.listAll()).map(({ id, taskId }) => ({ id, taskId }))).toEqual([
      { id: past.id, taskId: task.id },
    ])
    expect(await events.listTrash('personal')).toHaveLength(1)
    await repository.remove(task.id, done.version)
    expect((await events.listAll()).map(({ taskId }) => taskId)).toEqual([null])
  })

  it('creates the next task of a series when a recurring task is done', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const recurrence = { ...createRecurrence('weekly', '2026-11-30'), weekdays: [0], count: 2 }
    const task = await repository.create(
      'personal',
      input({ dueDate: '2026-11-30', recurrence, checklist: [{ title: 'Punkt', done: false }] }),
    )
    await repository.setChecklistItem(task.id, task.checklist[0].id, true)
    const done = await repository.setStatus(task.id, 'done')
    expect(done.recurrence).toBeNull()
    const [next] = await repository.list({ calendarIds: ['personal'], completed: false })
    expect(next).toMatchObject({ dueDate: '2026-12-07', status: 'open', recurrence: { count: 1 } })
    expect(next.checklist.map((item) => item.done)).toEqual([false])
    await repository.setStatus(done.id, 'open')
    await repository.setStatus(done.id, 'done')
    await repository.setStatus(next.id, 'done')
    expect(await repository.list({ calendarIds: ['personal'], completed: false })).toEqual([])
  })

  it('continues the series from its own date when one occurrence was moved', async () => {
    const repository = new LocalTaskRepository('test.tasks')
    const recurrence = { ...createRecurrence('weekly', '2026-11-30'), weekdays: [0] }
    const task = await repository.create(
      'personal',
      input({ dueDate: '2026-12-02', dueTime: '18:00', recurrence, seriesDate: '2026-11-30', seriesTime: '09:00' }),
    )
    expect(task.seriesDate).toBe('2026-11-30')
    await repository.setStatus(task.id, 'done')
    const [next] = await repository.list({ calendarIds: ['personal'], completed: false })
    expect(next).toMatchObject({ dueDate: '2026-12-07', dueTime: '09:00', seriesDate: null, seriesTime: null })
  })
})
