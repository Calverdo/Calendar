import { FormField } from '../../../components/FormField.tsx'
import { Form } from '../../../components/Form.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { TextArea } from '../../../components/Input.tsx'
import { NumberField } from '../../../components/NumberField.tsx'
import { SelectField } from '../../../components/SelectField.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { Switch } from '../../../components/Switch.tsx'
import { TextField } from '../../../components/TextField.tsx'
import { useForm } from '../../../hooks/useForm.ts'
import { useI18n } from '../../../i18n/index.ts'
import { BookingHoursField, findBookingHoursProblem, TimeZoneSelect } from '../../bookings/index.ts'
import type { ResourceField, ResourceInput, ResourceType } from '../utils/resources.ts'

const NAME_MAX_LENGTH = 80
const DESCRIPTION_MAX_LENGTH = 1000
const VALUE_MAX_LENGTH = 200
const MAX_CAPACITY = 1000
const BUFFER_CHOICES = [0, 5, 10, 15, 30, 45, 60, 90, 120]
const DEFAULT_HOURS = [0, 1, 2, 3, 4].map((weekday) => ({ weekday, start: '08:00', end: '18:00' }))

type ResourceFormProps = {
  types: readonly ResourceType[]
  initialValues: ResourceInput
  submitLabel: string
  pendingLabel: string
  onSubmit: (values: ResourceInput) => Promise<void>
  onCancel?: () => void
}

function ValueField({
  field,
  value,
  onChange,
}: {
  field: ResourceField
  value: ResourceInput['values'][string] | undefined
  onChange: (value: ResourceInput['values'][string] | null) => void
}) {
  const { m } = useI18n()
  const text = m.resources.settings
  if (field.kind === 'boolean')
    return (
      <SelectField
        label={field.name}
        name={`resourceValue-${field.id}`}
        value={value === undefined ? '' : String(value)}
        options={[
          { value: '', label: '–' },
          { value: 'true', label: text.yes },
          { value: 'false', label: text.no },
        ]}
        onChange={(next) => onChange(next === '' ? null : next === 'true')}
      />
    )
  if (field.kind === 'number')
    return (
      <TextField
        label={field.name}
        name={`resourceValue-${field.id}`}
        inputMode="decimal"
        value={value === undefined ? '' : String(value)}
        onChange={(next) => onChange(next.trim() === '' || Number.isNaN(Number(next)) ? null : Number(next))}
      />
    )
  return (
    <TextField
      label={field.name}
      name={`resourceValue-${field.id}`}
      maxLength={VALUE_MAX_LENGTH}
      value={typeof value === 'string' ? value : ''}
      onChange={(next) => onChange(next === '' ? null : next)}
    />
  )
}

export function ResourceForm({
  types,
  initialValues,
  submitLabel,
  pendingLabel,
  onSubmit,
  onCancel,
}: ResourceFormProps) {
  const i18n = useI18n()
  const { m, format } = i18n
  const text = m.resources.settings
  const form = useForm<ResourceInput>({
    initialValues,
    prepare: (values) => ({ ...values, name: values.name.trim(), description: values.description.trim() }),
    validate: (values) => {
      const problem = values.hours.length > 0 ? findBookingHoursProblem(values.hours) : null
      return {
        name: values.name ? undefined : text.nameRequired,
        capacity:
          Number.isInteger(values.capacity) && values.capacity >= 1 && values.capacity <= MAX_CAPACITY
            ? undefined
            : m.validation.integerRange(1, MAX_CAPACITY),
        hours: problem && problem !== 'tooMany' ? m.bookings.form.hoursProblems[problem] : undefined,
      }
    },
    onSubmit,
  })
  const { values, setField } = form
  const type = types.find(({ id }) => id === values.typeId)
  const setValue = (id: string, value: ResourceInput['values'][string] | null) => {
    const rest = Object.fromEntries(Object.entries(values.values).filter(([key]) => key !== id))
    setField('values', value === null ? rest : { ...rest, [id]: value })
  }

  return (
    <Form onSubmit={form.handleSubmit}>
      <div className="formRow">
        <TextField
          label={text.name}
          name="resourceName"
          autoComplete="off"
          maxLength={NAME_MAX_LENGTH}
          {...form.bind('name')}
        />
        <SelectField
          label={text.type}
          name="resourceType"
          value={values.typeId}
          options={types.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(typeId) => setField('typeId', typeId)}
        />
      </div>
      <FormField label={text.descriptionLabel}>
        <TextArea
          name="resourceDescription"
          maxLength={DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
        />
      </FormField>
      {type && type.fields.length > 0 && (
        <div className="formRow resourceValues">
          {type.fields.map((field) => (
            <ValueField
              key={field.id}
              field={field}
              value={values.values[field.id]}
              onChange={(value) => setValue(field.id, value)}
            />
          ))}
        </div>
      )}
      <div className="formRow">
        <NumberField
          label={text.capacity}
          name="resourceCapacity"
          min={1}
          max={MAX_CAPACITY}
          value={values.capacity}
          error={form.errors.capacity}
          onChange={(capacity) => setField('capacity', capacity)}
        />
        <SelectField
          label={text.buffer}
          name="resourceBuffer"
          value={String(values.bufferMinutes)}
          options={[...new Set([...BUFFER_CHOICES, values.bufferMinutes])]
            .sort((a, b) => a - b)
            .map((minutes) => ({
              value: String(minutes),
              label: minutes === 0 ? text.noBuffer : format.duration(minutes),
            }))}
          onChange={(minutes) => setField('bufferMinutes', Number(minutes))}
        />
      </div>
      <Switch label={text.approval} checked={values.approval} onChange={(approval) => setField('approval', approval)} />
      <Switch
        label={text.limitHours}
        checked={values.hours.length > 0}
        onChange={(limited) => setField('hours', limited ? DEFAULT_HOURS : [])}
      />
      {values.hours.length > 0 && (
        <>
          <TimeZoneSelect value={values.timeZone} onChange={(timeZone) => setField('timeZone', timeZone)} />
          <BookingHoursField
            value={values.hours}
            error={form.errors.hours}
            onChange={(hours) => setField('hours', hours)}
          />
        </>
      )}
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
