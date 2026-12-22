import { FormField } from '../../../components/FormField.tsx'
import { adaptRecurrenceToStart } from '../../../domain/recurrence.ts'
import { useI18n } from '../../../i18n/index.ts'
import { RecurrenceFields } from '../../events/index.ts'
import type { TaskInput } from '../types/task.ts'
import type { TaskErrors } from '../utils/taskForm.ts'
import { DateInput, TimeInput } from '../../../components/DateInput.tsx'

type TaskDueFieldsProps = {
  values: TaskInput
  errors: TaskErrors
  onChange: (changes: Partial<TaskInput>) => void
}

export function TaskDueFields({ values, errors, onChange }: TaskDueFieldsProps) {
  const text = useI18n().m.tasks
  return (
    <>
      <div className="formRow">
        <FormField label={text.dueDate} error={errors.dueDate}>
          <DateInput
            name="dueDate"
            value={values.dueDate ?? ''}
            aria-invalid={Boolean(errors.dueDate)}
            onValueChange={(next) =>
              onChange(
                next
                  ? {
                      dueDate: next,
                      recurrence: values.dueDate
                        ? adaptRecurrenceToStart(values.recurrence, values.dueDate, next)
                        : values.recurrence,
                    }
                  : { dueDate: null, dueTime: null, recurrence: null },
              )
            }
          />
        </FormField>
        {values.dueDate && (
          <FormField label={text.dueTime} error={errors.dueTime}>
            <TimeInput
              name="dueTime"
              value={values.dueTime ?? ''}
              aria-invalid={Boolean(errors.dueTime)}
              onValueChange={(next) => onChange({ dueTime: next || null })}
            />
          </FormField>
        )}
      </div>
      {values.dueDate ? (
        <>
          <RecurrenceFields
            value={values.recurrence}
            startDate={values.dueDate}
            errors={errors.recurrence ?? {}}
            onChange={(recurrence) => onChange({ recurrence })}
          />
          {values.recurrence && <p className="formHint">{text.recurrenceHint}</p>}
        </>
      ) : (
        <p className="formHint">{text.recurrenceNeedsDue}</p>
      )}
    </>
  )
}
