import { useCallback } from 'react'
import { AppError } from '../utils/appError.ts'
import { removeById, replaceById } from '../utils/list.ts'
import { useAsyncResource } from './useAsyncResource.ts'

type NamedItemRepository<T, Input extends unknown[]> = {
  create: (...input: Input) => Promise<T>
  rename: (id: string, name: string) => Promise<T>
  remove: (id: string) => Promise<void>
}

export function useNamedItems<T extends { id: string }, Input extends unknown[]>(
  repository: NamedItemRepository<T, Input> | null,
  load: () => Promise<T[]>,
  empty: T[],
  version: number,
) {
  const { data, error, update } = useAsyncResource(load, empty, version)

  const create = useCallback(
    async (...input: Input) => {
      if (!repository) throw new AppError('featureDisabled')
      const created = await repository.create(...input)
      update((current) => [...current, created])
      return created
    },
    [repository, update],
  )

  const rename = useCallback(
    async (id: string, name: string) => {
      if (!repository) return
      const renamed = await repository.rename(id, name)
      update((current) => replaceById(current, renamed))
    },
    [repository, update],
  )

  const remove = useCallback(
    async (id: string) => {
      if (!repository) return
      await repository.remove(id)
      update((current) => removeById(current, id))
    },
    [repository, update],
  )

  return { data, error, create, rename, remove }
}
