import { FormField } from './FormField.tsx'
import { DateInput, TimeInput } from './DateInput.tsx'

type DateTimeFieldProps = {
  name: string
  dateLabel: string
  timeLabel: string
  date: string
  time: string
  minDate?: string
  showTime?: boolean
  dateError?: string
  timeError?: string
  onDateChange: (date: string) => void
  onTimeChange: (time: string) => void
}

export function DateTimeField({
  name,
  dateLabel,
  timeLabel,
  date,
  time,
  minDate,
  showTime = true,
  dateError,
  timeError,
  onDateChange,
  onTimeChange,
}: DateTimeFieldProps) {
  return (
    <div className="formRow">
      <FormField label={dateLabel} error={dateError}>
        <DateInput
          name={`${name}Date`}
          min={minDate}
          value={date}
          aria-invalid={Boolean(dateError)}
          onValueChange={(next) => onDateChange(next)}
        />
      </FormField>
      {showTime && (
        <FormField label={timeLabel} error={timeError}>
          <TimeInput
            name={name}
            value={time}
            aria-invalid={Boolean(timeError)}
            onValueChange={(next) => onTimeChange(next)}
          />
        </FormField>
      )}
    </div>
  )
}
