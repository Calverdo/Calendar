import { AppError } from '../../../utils/appError.ts'
import {
  isCategoryNameTaken,
  MAX_CATEGORIES,
  normalizeCategoryName,
  parseCategory,
  type Category,
} from '../../../domain/category.ts'
import type { CategoryRepository } from '../../storage/index.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'
import { removeById, replaceById } from '../../../utils/list.ts'

const STORAGE_KEY = 'calendar.categories.v1'

export class LocalCategoryRepository implements CategoryRepository {
  readonly #categories: LocalStorageList<Category>

  constructor(storageName?: string) {
    this.#categories = new LocalStorageList(scopedKey(STORAGE_KEY, storageName), parseCategory, 'saveCategoriesFailed')
  }

  async listAll() {
    return this.#categories.read()
  }

  async clear() {
    this.#categories.write([])
  }

  async list(calendarIds: readonly string[]) {
    return this.#categories.read().filter((category) => calendarIds.includes(category.calendarId))
  }

  async create(calendarId: string, name: string) {
    const categories = this.#categories.read()
    if (isCategoryNameTaken(categories, calendarId, name)) throw new AppError('categoryExists')
    if (categories.filter((category) => category.calendarId === calendarId).length >= MAX_CATEGORIES)
      throw new AppError('tooManyCategories')
    const category: Category = { id: crypto.randomUUID(), calendarId, name: normalizeCategoryName(name) }
    this.#categories.write([...categories, category])
    return category
  }

  async rename(id: string, name: string) {
    const categories = this.#categories.read()
    const current = categories.find((category) => category.id === id)
    if (!current) throw new AppError('categoryNotFound')
    if (isCategoryNameTaken(categories, current.calendarId, name, id)) throw new AppError('categoryExists')
    const renamed = { ...current, name: normalizeCategoryName(name) }
    this.#categories.write(replaceById(categories, renamed))
    return renamed
  }

  async remove(id: string) {
    this.#categories.update((categories) => removeById(categories, id))
  }
}
