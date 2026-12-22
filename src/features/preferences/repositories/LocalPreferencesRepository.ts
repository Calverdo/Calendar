import { parsePreferences, type Preferences } from '../../../domain/preferences.ts'
import type { PreferencesRepository } from '../../storage/index.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { LocalStorageValue } from '../../../utils/localStorageValue.ts'

const STORAGE_KEY = 'calendar.preferences.v1'

export class LocalPreferencesRepository implements PreferencesRepository {
  readonly #preferences: LocalStorageValue<Preferences>

  constructor(storageName?: string) {
    this.#preferences = new LocalStorageValue(
      scopedKey(STORAGE_KEY, storageName),
      parsePreferences,
      'savePreferencesFailed',
    )
    this.#preferences.initialize()
  }

  async get() {
    return this.#preferences.read()
  }

  async clear() {
    this.#preferences.write(parsePreferences(null))
  }

  async update(changes: Partial<Preferences>) {
    return this.#preferences.update((current) => ({ ...current, ...changes }))
  }
}
