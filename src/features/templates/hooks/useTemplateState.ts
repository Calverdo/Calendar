import { useCallback, useMemo } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import { useNamedItems } from '../../../hooks/useNamedItems.ts'
import { useI18n } from '../../../i18n/index.ts'
import { useStorage } from '../../storage/index.ts'
import type { Template } from '../types/template.ts'
import { sortTemplates } from '../utils/template.ts'

const NO_TEMPLATES: Template[] = []

export function useTemplateState() {
  const { templates: repository, version } = useStorage()
  const { templates: enabled } = useFeatures()
  const { locale } = useI18n()
  const active = enabled ? (repository ?? null) : null

  const load = useCallback(async () => (active ? active.list() : NO_TEMPLATES), [active])
  const { data, ...items } = useNamedItems(active, load, NO_TEMPLATES, version)
  const templates = useMemo(() => sortTemplates(data, locale), [data, locale])

  return { isAvailable: active !== null, templates, ...items }
}
