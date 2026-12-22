import { AppError } from '../../../utils/appError.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'
import { removeById, replaceById } from '../../../utils/list.ts'
import type { Template, TemplateInput, TemplateRepository } from '../types/template.ts'
import { isTemplateNameTaken, MAX_TEMPLATES, normalizeTemplateName, parseTemplate } from '../utils/template.ts'

const STORAGE_KEY = 'calendar.templates.v1'

export class LocalTemplateRepository implements TemplateRepository {
  readonly #templates: LocalStorageList<Template>

  constructor(storageName?: string) {
    this.#templates = new LocalStorageList(scopedKey(STORAGE_KEY, storageName), parseTemplate, 'saveTemplatesFailed')
  }

  async list() {
    return this.#templates.read()
  }

  async clear() {
    this.#templates.write([])
  }

  async create(input: TemplateInput) {
    const templates = this.#templates.read()
    if (templates.length >= MAX_TEMPLATES) throw new AppError('tooManyTemplates')
    if (isTemplateNameTaken(templates, input.kind, input.name)) throw new AppError('templateExists')
    const timestamp = new Date().toISOString()
    const template = parseTemplate({
      ...input,
      id: crypto.randomUUID(),
      name: normalizeTemplateName(input.name),
      createdAt: timestamp,
      updatedAt: timestamp,
    })
    if (!template) throw new AppError('unknown')
    this.#templates.write([...templates, template])
    return template
  }

  async rename(id: string, name: string) {
    const templates = this.#templates.read()
    const current = templates.find((template) => template.id === id)
    if (!current) throw new AppError('notFound')
    if (isTemplateNameTaken(templates, current.kind, name, id)) throw new AppError('templateExists')
    const renamed = { ...current, name: normalizeTemplateName(name), updatedAt: new Date().toISOString() }
    this.#templates.write(replaceById(templates, renamed))
    return renamed
  }

  async remove(id: string) {
    this.#templates.update((templates) => removeById(templates, id))
  }
}
