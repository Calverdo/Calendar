import type { NamedItem, useRenamableRows } from '../hooks/useRenamableRows.ts'
import { useI18n } from '../i18n/index.ts'
import { Button } from './Button.tsx'
import { Input } from './Input.tsx'
import { RemoveButton } from './RemoveButton.tsx'

type RenamableRowProps = {
  item: NamedItem
  rows: ReturnType<typeof useRenamableRows>
  inputName: string
  maxLength: number
  text: { nameLabel: string; rename: string; remove: (name: string) => string }
  isEditable?: boolean
}

export function RenamableRow({ item, rows, inputName, maxLength, text, isEditable = true }: RenamableRowProps) {
  const { m } = useI18n()
  const { editing, setEditing, renaming, removing, submit } = rows
  return (
    <li className="itemRow">
      {editing?.id === item.id ? (
        <form className="inlineForm" onSubmit={submit}>
          <Input
            name={inputName}
            aria-label={text.nameLabel}
            maxLength={maxLength}
            value={editing.name}
            onChange={(event) => setEditing({ id: item.id, name: event.target.value })}
            autoFocus
          />
          <Button type="submit" isPending={renaming.isPending}>
            {m.common.save}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(null)}>
            {m.common.cancel}
          </Button>
        </form>
      ) : (
        <>
          <span className="itemRowMain">{item.name}</span>
          {isEditable && (
            <>
              <Button variant="outline" onClick={() => setEditing({ id: item.id, name: item.name })}>
                {text.rename}
              </Button>
              <RemoveButton
                label={text.remove(item.name)}
                disabled={removing.isPending}
                onClick={() => void removing.run(item.id)}
              />
            </>
          )}
        </>
      )}
    </li>
  )
}
