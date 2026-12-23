import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TemplateInput } from '../types/template.ts'
import { LocalTemplateRepository } from './LocalTemplateRepository.ts'
import { codeOf, createStorage } from '../../../test/storage.ts'

const taskTemplate = (name: string): TemplateInput => ({
  kind: 'task',
  name,
  content: {
    title: name,
    notes: '',
    estimateMinutes: null,
    priority: 'normal',
    builtinCategories: [],
    checklist: [],
    dueInDays: null,
  },
})

describe('LocalTemplateRepository', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
  })

  it('creates, renames and removes templates', async () => {
    const repository = new LocalTemplateRepository('test.templates')
    const created = await repository.create(taskTemplate('  Wochen   review '))
    expect(created).toMatchObject({ kind: 'task', name: 'Wochen review' })
    const renamed = await repository.rename(created.id, 'Review')
    expect(renamed.name).toBe('Review')
    expect(await new LocalTemplateRepository('test.templates').list()).toEqual([renamed])
    await repository.remove(created.id)
    expect(await repository.list()).toEqual([])
  })

  it('rejects duplicate names and too many templates', async () => {
    const repository = new LocalTemplateRepository('test.templates')
    const first = await repository.create(taskTemplate('Review'))
    expect(await codeOf(repository.create(taskTemplate('review')))).toBe('templateExists')
    const second = await repository.create(taskTemplate('Planung'))
    expect(await codeOf(repository.rename(second.id, 'REVIEW'))).toBe('templateExists')
    expect(await codeOf(repository.rename('missing', 'X'))).toBe('notFound')
    for (let index = 2; index < 50; index += 1) await repository.create(taskTemplate(`Vorlage ${index}`))
    expect(await codeOf(repository.create(taskTemplate('Eine zu viel')))).toBe('tooManyTemplates')
    expect(first.id).not.toBe(second.id)
  })
})
