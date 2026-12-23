import { useState, type SubmitEventHandler } from 'react'
import { useAsyncAction } from './useAsyncAction.ts'

export type NamedItem = { id: string; name: string }

type RenamableRowsOptions = {
  rename: (id: string, name: string) => Promise<void>
  remove: (id: string) => Promise<void>
  normalize: (name: string) => string
}

export function useRenamableRows({ rename, remove, normalize }: RenamableRowsOptions) {
  const [editing, setEditing] = useState<NamedItem | null>(null)
  const renaming = useAsyncAction(async () => {
    if (!editing) return
    await rename(editing.id, normalize(editing.name))
    setEditing(null)
  })
  const removing = useAsyncAction(remove)

  const submit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (editing && normalize(editing.name)) void renaming.run()
  }

  return { editing, setEditing, renaming, removing, submit, error: renaming.error ?? removing.error }
}
