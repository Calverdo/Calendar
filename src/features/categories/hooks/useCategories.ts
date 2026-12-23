import { useCallback, useMemo } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import { useNamedItems } from '../../../hooks/useNamedItems.ts'
import { useI18n } from '../../../i18n/index.ts'
import { sortCategories, type Category } from '../../../domain/category.ts'
import { useStorage } from '../../storage/index.ts'

const NO_CATEGORIES: Category[] = []

export function useCategories(calendarIds: readonly string[]) {
  const { categories: repository, version } = useStorage()
  const { categories: enabled } = useFeatures()
  const { locale } = useI18n()
  const active = enabled ? (repository ?? null) : null
  const key = calendarIds.join('|')

  const load = useCallback(async () => (active && key ? active.list(key.split('|')) : NO_CATEGORIES), [active, key])
  const { data, ...items } = useNamedItems(active, load, NO_CATEGORIES, version)
  const categories = useMemo(() => sortCategories(data, locale), [data, locale])

  return { isAvailable: active !== null, categories, ...items }
}
