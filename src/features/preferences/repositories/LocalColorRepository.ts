import { isHexColor, normalizeHexColor, type HexColor } from '../../../utils/color.ts'
import type { ColorRepository } from '../../storage/index.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'

const STORAGE_KEY = 'calendar.colors.v1'

const parseColor = (value: unknown) => (isHexColor(value) ? normalizeHexColor(value) : null)

export class LocalColorRepository implements ColorRepository {
  readonly #colors: LocalStorageList<HexColor>

  constructor(storageName?: string) {
    this.#colors = new LocalStorageList(scopedKey(STORAGE_KEY, storageName), parseColor, 'saveColorFailed')
    this.#colors.initialize()
  }

  async list() {
    return [...new Set(this.#colors.read())]
  }

  async add(color: HexColor) {
    const normalized = normalizeHexColor(color)
    const colors = await this.list()
    if (colors.includes(normalized)) return colors
    return this.#colors.update(() => [...colors, normalized])
  }

  async clear() {
    this.#colors.write([])
  }

  async remove(color: HexColor) {
    const normalized = normalizeHexColor(color)
    return this.#colors.update((colors) => colors.filter((entry) => entry !== normalized))
  }
}
