import { Button } from '../../../components/Button.tsx'
import { Form } from '../../../components/Form.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { RemoveButton } from '../../../components/RemoveButton.tsx'
import { SelectField } from '../../../components/SelectField.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { TextField } from '../../../components/TextField.tsx'
import { RESOURCE_ICONS } from '../../../domain/resource.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { useI18n } from '../../../i18n/index.ts'
import { RESOURCE_FIELD_KINDS, type ResourceFieldKind, type ResourceTypeInput } from '../utils/resources.ts'

const NAME_MAX_LENGTH = 80
const FIELD_NAME_MAX_LENGTH = 40
const MAX_FIELDS = 10

type ResourceTypeFormProps = {
  initialValues: ResourceTypeInput
  submitLabel: string
  pendingLabel: string
  onSubmit: (values: ResourceTypeInput) => Promise<void>
  onCancel?: () => void
}

export function ResourceTypeForm({
  initialValues,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
}: ResourceTypeFormProps) {
  const { m } = useI18n()
  const text = m.resources.settings
  const form = useForm<ResourceTypeInput>({
    initialValues,
    prepare: (values) => ({
      ...values,
      name: values.name.trim(),
      fields: values.fields.map((field) => ({ ...field, name: field.name.trim() })).filter(({ name }) => name !== ''),
    }),
    validate: (values) => ({ name: values.name ? undefined : text.nameRequired }),
    onSubmit,
  })
  const { values, setField } = form
  const updateField = (index: number, changes: Partial<ResourceTypeInput['fields'][number]>) =>
    setField(
      'fields',
      values.fields.map((field, position) => (position === index ? { ...field, ...changes } : field)),
    )

  return (
    <Form onSubmit={form.handleSubmit}>
      <div className="formRow">
        <TextField
          label={text.typeName}
          name="resourceTypeName"
          autoComplete="off"
          maxLength={NAME_MAX_LENGTH}
          {...form.bind('name')}
        />
        <SelectField
          label={text.icon}
          name="resourceTypeIcon"
          value={values.icon}
          options={RESOURCE_ICONS.map((icon) => ({ value: icon, label: m.resources.icons[icon] }))}
          onChange={(icon) => setField('icon', icon)}
        />
      </div>
      <fieldset className="resourceFields">
        <legend>{text.fields}</legend>
        {values.fields.map((field, index) => (
          <div key={field.id ?? `new-${index}`} className="formRow resourceFieldRow">
            <TextField
              label={text.fieldName}
              name={`resourceField${index}`}
              autoComplete="off"
              maxLength={FIELD_NAME_MAX_LENGTH}
              value={field.name}
              onChange={(name) => updateField(index, { name })}
            />
            <SelectField
              label={text.fieldKind}
              name={`resourceFieldKind${index}`}
              value={field.kind}
              options={RESOURCE_FIELD_KINDS.map((kind) => ({ value: kind, label: text.kinds[kind] }))}
              onChange={(kind) => updateField(index, { kind: kind as ResourceFieldKind })}
            />
            <RemoveButton
              label={text.removeField(field.name)}
              onClick={() =>
                setField(
                  'fields',
                  values.fields.filter((_, position) => position !== index),
                )
              }
            />
          </div>
        ))}
        {values.fields.length < MAX_FIELDS && (
          <Button variant="outline" onClick={() => setField('fields', [...values.fields, { name: '', kind: 'text' }])}>
            {text.addField}
          </Button>
        )}
      </fieldset>
      <ActionFeedback error={form.error} />
      <FormActions
        isPending={form.isPending}
        submitLabel={submitLabel}
        pendingLabel={pendingLabel}
        onCancel={onCancel}
      />
    </Form>
  )
}
