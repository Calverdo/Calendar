import { useState, type SubmitEventHandler } from 'react'
import { Button } from '../../../components/Button.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { CATEGORY_NAME_MAX_LENGTH, MAX_CATEGORIES, normalizeCategoryName } from '../../../domain/category.ts'
import { useCategories } from '../hooks/useCategories.ts'
import { ItemList } from '../../../components/ItemList.tsx'
import { RenamableRow } from '../../../components/RenamableRow.tsx'
import { useRenamableRows } from '../../../hooks/useRenamableRows.ts'
import { Input } from '../../../components/Input.tsx'

type CategoriesSectionProps = {
  calendarId: string
  canManage: boolean
}

export function CategoriesSection({ calendarId, canManage }: CategoriesSectionProps) {
  const { m } = useI18n()
  const text = m.calendars.categories
  const calendarIds = [calendarId]
  const { isAvailable, categories, error: loadError, create, rename, remove } = useCategories(calendarIds)
  const [name, setName] = useState('')
  const rows = useRenamableRows({ rename, remove, normalize: normalizeCategoryName })
  const adding = useAsyncAction(async () => {
    await create(calendarId, normalizeCategoryName(name))
    setName('')
  })

  if (!isAvailable || (!canManage && categories.length === 0)) return null

  const submitNew: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (normalizeCategoryName(name)) void adding.run()
  }

  return (
    <PageSection title={text.title} description={text.description}>
      <ItemList items={categories} empty={text.empty}>
        {(category) => (
          <RenamableRow
            key={category.id}
            item={category}
            rows={rows}
            inputName="categoryName"
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            text={text}
            isEditable={canManage}
          />
        )}
      </ItemList>
      {canManage && categories.length < MAX_CATEGORIES && (
        <form className="inlineForm" onSubmit={submitNew}>
          <Input
            name="newCategory"
            aria-label={text.newLabel}
            placeholder={text.newLabel}
            maxLength={CATEGORY_NAME_MAX_LENGTH}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" isPending={adding.isPending}>
            {text.add}
          </Button>
        </form>
      )}
      <ErrorMessage message={loadError ?? adding.error ?? rows.error} />
    </PageSection>
  )
}
