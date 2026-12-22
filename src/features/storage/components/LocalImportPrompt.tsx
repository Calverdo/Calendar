import { useCallback, useMemo, useState } from 'react'
import { useI18n } from '../../../i18n/index.ts'
import { Button } from '../../../components/Button.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useAsyncResource } from '../../../hooks/useAsyncResource.ts'
import { LocalStorageList } from '../../../utils/localStorageList.ts'
import { LocalStorageValue } from '../../../utils/localStorageValue.ts'
import { compact } from '../../../utils/list.ts'
import { LocalCategoryRepository } from '../../categories/index.ts'
import { LocalEventRepository } from '../../events/index.ts'
import { LocalColorRepository, LocalPreferencesRepository, usePreferences } from '../../preferences/index.ts'
import { LocalTaskRepository } from '../../tasks/index.ts'
import { LocalTemplateRepository } from '../../templates/index.ts'
import { useHost } from '../../../context/HostContext.ts'
import type { Preferences } from '../../../domain/preferences.ts'
import { scopedKey } from '../../../utils/storageKey.ts'
import { settingsToTransfer } from '../utils/localSettings.ts'
import { useStorage } from '../hooks/useStorage.ts'
import {
  countImportable,
  importableData,
  importLocalData,
  parseProgress,
  type ImportProgress,
  type LocalData,
} from '../utils/importLocalData.ts'

const createDecisionStore = (storageName: string | undefined) => ({
  declinedUsers: new LocalStorageList<string>(
    scopedKey('calendar.localImportDeclined.v1', storageName),
    (value) => (typeof value === 'string' ? value : null),
    'saveDecisionFailed',
  ),
  progress: new LocalStorageValue<unknown>(
    scopedKey('calendar.localImportProgress.v1', storageName),
    (value) => value,
    'unknown',
  ),
})

type PendingData = { data: LocalData; settings: Partial<Preferences> }

const NO_DATA: PendingData = {
  data: { events: [], tasks: [], categories: [], templates: [], colors: [] },
  settings: {},
}

type LocalImportPromptProps = {
  userId: string
}

export function LocalImportPrompt({ userId }: LocalImportPromptProps) {
  const { m, format } = useI18n()
  const { storageName } = useHost()
  const { preferences, updatePreferences } = usePreferences()
  const [accountSettings] = useState(preferences)
  const storage = useStorage()
  const { mode, invalidate } = storage
  const local = useMemo(
    () => ({
      events: new LocalEventRepository(storageName),
      tasks: new LocalTaskRepository(storageName),
      categories: new LocalCategoryRepository(storageName),
      templates: new LocalTemplateRepository(storageName),
      colors: new LocalColorRepository(storageName),
      preferences: new LocalPreferencesRepository(storageName),
      decisions: createDecisionStore(storageName),
    }),
    [storageName],
  )
  const target = useMemo(
    () => ({
      events: storage.events,
      colors: storage.colors,
      tasks: storage.tasks,
      categories: storage.categories,
      templates: storage.templates,
    }),
    [storage.events, storage.colors, storage.tasks, storage.categories, storage.templates],
  )
  const load = useCallback(
    async (): Promise<PendingData> => ({
      data: importableData(
        {
          events: await local.events.listAll(),
          tasks: await local.tasks.listAll(),
          categories: await local.categories.listAll(),
          templates: await local.templates.list(),
          colors: await local.colors.list(),
        },
        target,
      ),
      settings: settingsToTransfer(await local.preferences.get(), accountSettings),
    }),
    [local, target, accountSettings],
  )
  const { data: pending, isLoading } = useAsyncResource(load, NO_DATA)
  const [isDismissed, setIsDismissed] = useState(() => local.decisions.declinedUsers.read().includes(userId))

  const hasSettings = Object.keys(pending.settings).length > 0
  const {
    run: importAll,
    isPending,
    error,
  } = useAsyncAction(async () => {
    const progress = parseProgress(local.decisions.progress.read(), userId)
    await importLocalData(pending.data, target, progress, (next: ImportProgress) =>
      local.decisions.progress.write(next),
    )
    if (hasSettings) {
      await updatePreferences(pending.settings)
      await local.preferences.clear()
    }
    await local.events.clear()
    if (target.tasks) await local.tasks.clear()
    if (target.categories) await local.categories.clear()
    if (target.templates) await local.templates.clear()
    await local.colors.clear()
    local.decisions.progress.write(null)
    invalidate()
    setIsDismissed(true)
  })

  const keepLocal = () => {
    local.decisions.declinedUsers.update((users) => [...new Set([...users, userId])])
    setIsDismissed(true)
  }

  const counts = countImportable(pending.data)
  const total = counts.events + counts.tasks + counts.templates
  if (mode !== 'remote' || isLoading || isDismissed || (total === 0 && !hasSettings)) return null

  const summary = format.list(
    compact([
      counts.events > 0 && m.storage.counts.events(counts.events),
      counts.tasks > 0 && m.storage.counts.tasks(counts.tasks),
      counts.templates > 0 && m.storage.counts.templates(counts.templates),
      hasSettings && m.storage.counts.settings,
    ]),
  )

  return (
    <Modal title={m.storage.importTitle} onClose={keepLocal}>
      <p className="modalMessage">{m.storage.importMessage(summary)}</p>
      <ErrorMessage message={error} />
      <div className="modalActions modalActions--stacked">
        <Button
          block
          isPending={isPending}
          pendingLabel={m.storage.importing}
          onClick={() => void importAll()}
          data-autofocus
        >
          {m.storage.importConfirm}
        </Button>
        <Button variant="secondary" block disabled={isPending} onClick={keepLocal}>
          {m.storage.keepLocal}
        </Button>
      </div>
    </Modal>
  )
}
