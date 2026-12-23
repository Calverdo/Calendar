import { ItemList } from '../../../components/ItemList.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { RenamableRow } from '../../../components/RenamableRow.tsx'
import { useRenamableRows } from '../../../hooks/useRenamableRows.ts'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { useTemplates } from '../context/TemplatesContext.ts'
import { TEMPLATE_KINDS, type Template } from '../types/template.ts'
import { normalizeTemplateName, TEMPLATE_NAME_MAX_LENGTH } from '../utils/template.ts'

export function TemplateSettings() {
  const { m } = useI18n()
  const text = m.templates.section
  const { isAvailable, templates, error: loadError, rename, remove } = useTemplates()
  const rows = useRenamableRows({ rename, remove, normalize: normalizeTemplateName })

  if (!isAvailable) return null

  const row = (template: Template) => (
    <RenamableRow
      key={template.id}
      item={template}
      rows={rows}
      inputName="templateName"
      maxLength={TEMPLATE_NAME_MAX_LENGTH}
      text={text}
    />
  )

  return (
    <PageSection title={text.title} description={text.description}>
      {TEMPLATE_KINDS.map((kind) => (
        <div key={kind} className="templateGroup">
          <h3 className="formSubtitle">{kind === 'event' ? text.events : text.tasks}</h3>
          <ItemList items={templates.filter((template) => template.kind === kind)} empty={text.empty}>
            {row}
          </ItemList>
        </div>
      ))}
      <ErrorMessage message={loadError ?? rows.error} />
    </PageSection>
  )
}
