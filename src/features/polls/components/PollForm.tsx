import { Button } from '../../../components/Button.tsx'
import { Form } from '../../../components/Form.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { FormField } from '../../../components/FormField.tsx'
import { IconButton } from '../../../components/IconButton.tsx'
import { CloseIcon, PlusIcon } from '../../../components/Icons.tsx'
import { DateInput, TimeInput } from '../../../components/DateInput.tsx'
import { TextArea } from '../../../components/Input.tsx'
import { NumberField } from '../../../components/NumberField.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { Switch } from '../../../components/Switch.tsx'
import { TextField } from '../../../components/TextField.tsx'
import { useForm } from '../../../hooks/useForm.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate } from '../../../utils/date.ts'
import { formatTimeZoneLabel } from '../../../utils/timeZone.ts'
import {
  findDuplicateOption,
  MAX_POLL_OPTIONS,
  MIN_POLL_OPTIONS,
  POLL_DESCRIPTION_MAX_LENGTH,
  POLL_DURATION,
  POLL_LOCATION_MAX_LENGTH,
  POLL_TITLE_MAX_LENGTH,
  sortPollOptions,
  type PollOptionInput,
  type PollSettings,
} from '../utils/poll.ts'

type PollFormProps = {
  initialValues: PollSettings
  isEditing: boolean
  onSubmit: (values: PollSettings) => Promise<void>
  onCancel: () => void
}

const fitsDuration = (value: number) =>
  Number.isInteger(value) &&
  value >= POLL_DURATION.min &&
  value <= POLL_DURATION.max &&
  value % POLL_DURATION.step === 0

const nextOption = (options: readonly PollOptionInput[]): PollOptionInput => {
  const last = options.at(-1)
  return last ? { date: addDaysToISODate(last.date, 1), start: last.start } : { date: '', start: '10:00' }
}

export function PollForm({ initialValues, isEditing, onSubmit, onCancel }: PollFormProps) {
  const { m } = useI18n()
  const text = m.polls.form
  const form = useForm<PollSettings>({
    initialValues,
    prepare: (values) => ({
      ...values,
      title: values.title.trim(),
      description: values.description.trim(),
      location: values.location.trim(),
      options: sortPollOptions(values.options),
    }),
    validate: (values) => ({
      title: values.title ? undefined : text.titleRequired,
      durationMinutes: fitsDuration(values.durationMinutes) ? undefined : text.durationInvalid(POLL_DURATION.max),
      options:
        values.options.length < MIN_POLL_OPTIONS || values.options.some((option) => !option.date || !option.start)
          ? text.optionsTooFew(MIN_POLL_OPTIONS)
          : values.options.length > MAX_POLL_OPTIONS
            ? text.optionsTooMany(MAX_POLL_OPTIONS)
            : findDuplicateOption(values.options)
              ? text.optionDuplicate
              : undefined,
    }),
    onSubmit,
  })
  const { values, setField } = form
  const options = values.options

  const changeOption = (index: number, changes: Partial<PollOptionInput>) =>
    setField(
      'options',
      options.map((option, position) => (position === index ? { ...option, ...changes } : option)),
    )

  return (
    <Form onSubmit={form.handleSubmit}>
      <TextField
        label={text.title}
        name="pollTitle"
        autoComplete="off"
        maxLength={POLL_TITLE_MAX_LENGTH}
        placeholder={text.titlePlaceholder}
        data-autofocus
        {...form.bind('title')}
      />
      <div className="formRow">
        <NumberField
          label={text.duration}
          name="pollDuration"
          min={POLL_DURATION.min}
          max={POLL_DURATION.max}
          unit={text.minutes}
          value={values.durationMinutes}
          error={form.errors.durationMinutes}
          onChange={(minutes) => setField('durationMinutes', minutes)}
        />
        <TextField
          label={text.location}
          name="pollLocation"
          autoComplete="off"
          maxLength={POLL_LOCATION_MAX_LENGTH}
          {...form.bind('location')}
        />
      </div>
      <FormField label={text.description}>
        <TextArea
          name="pollDescription"
          maxLength={POLL_DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
        />
      </FormField>
      <FormField label={text.options} as="fieldset" error={form.errors.options}>
        <p className="formHint">{text.optionsHint(formatTimeZoneLabel(values.timeZone))}</p>
        <ol className="pollOptionInputs">
          {options.map((option, index) => (
            <li key={index} className="pollOptionInput">
              <DateInput
                aria-label={text.date(index + 1)}
                value={option.date}
                onValueChange={(next) => changeOption(index, { date: next })}
              />
              <TimeInput
                step={300}
                aria-label={text.start(index + 1)}
                value={option.start}
                onValueChange={(next) => changeOption(index, { start: next })}
              />
              <IconButton
                plain
                label={text.removeOption(index + 1)}
                disabled={options.length <= MIN_POLL_OPTIONS}
                onClick={() =>
                  setField(
                    'options',
                    options.filter((_, position) => position !== index),
                  )
                }
              >
                <CloseIcon size={16} />
              </IconButton>
            </li>
          ))}
        </ol>
        <div className="buttonRow">
          <Button
            variant="outline"
            disabled={options.length >= MAX_POLL_OPTIONS}
            onClick={() => setField('options', [...options, nextOption(options)])}
          >
            <PlusIcon size={16} />
            {text.addOption}
          </Button>
        </div>
        {isEditing && <p className="formHint">{text.changeHint}</p>}
      </FormField>
      <Switch
        label={text.showResults}
        checked={values.showResults}
        onChange={(checked) => setField('showResults', checked)}
      />
      <ActionFeedback error={form.error} />
      <FormActions
        isPending={form.isPending}
        submitLabel={isEditing ? text.save : text.create}
        pendingLabel={isEditing ? text.saving : text.creating}
        onCancel={onCancel}
      />
    </Form>
  )
}
