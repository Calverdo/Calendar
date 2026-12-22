import { useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type ToggleEvent } from 'react'
import { useFieldLabel } from '../context/FieldLabelContext.ts'
import { useNativeDateFields } from '../hooks/useNativeDateFields.ts'
import { useI18n } from '../i18n/index.ts'
import { startOfMonthISO, toISODate } from '../utils/date.ts'
import { formatDateInput, formatTimeInput, parseDateInput, parseTimeInput, shiftTime } from '../utils/dateInput.ts'
import { placeUnderField } from '../utils/popover.ts'
import { CalendarIcon } from './Icons.tsx'
import { Input } from './Input.tsx'
import { MonthPicker } from './MonthPicker.tsx'
import { focusSelectedDay } from './monthPickerFocus.ts'

type FieldProps = Pick<InputHTMLAttributes<HTMLInputElement>, 'name' | 'disabled' | 'aria-label' | 'aria-invalid'> & {
  value: string
  onValueChange: (value: string) => void
}

type DateInputProps = FieldProps & { min?: string; max?: string }

type TimeInputProps = FieldProps & { step?: number }

type LocalizedTextProps = FieldProps & {
  shown: string
  readTyped: (text: string) => string | null
  readFinal: (text: string) => string | null
  onArrow?: (direction: 1 | -1) => void
}

const DEFAULT_STEP_SECONDS = 900

function LocalizedText({
  shown,
  value,
  readTyped,
  readFinal,
  onArrow,
  onValueChange,
  ...inputProps
}: LocalizedTextProps) {
  const labelId = useFieldLabel()
  const [draft, setDraft] = useState<string | null>(null)

  const change = (next: string) => {
    if (next !== value) onValueChange(next)
  }
  const finish = () => {
    if (draft === null) return
    const read = draft.trim() === '' ? '' : readFinal(draft)
    setDraft(null)
    if (read !== null) change(read)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') finish()
    if (!onArrow || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    setDraft(null)
    onArrow(event.key === 'ArrowUp' ? 1 : -1)
  }

  return (
    <Input
      {...inputProps}
      type="text"
      inputMode="text"
      autoComplete="off"
      aria-labelledby={inputProps['aria-label'] ? undefined : labelId}
      value={draft ?? shown}
      onChange={(event) => {
        setDraft(event.target.value)
        const read = readTyped(event.target.value)
        if (read !== null) change(read)
      }}
      onKeyDown={handleKeyDown}
      onBlur={finish}
    />
  )
}

function LocalizedDateInput({ min, max, ...field }: DateInputProps) {
  const { m, format } = useI18n()
  const popoverId = useId()
  const popoverRef = useRef<HTMLDivElement>(null)
  const today = toISODate(new Date())
  const [month, setMonth] = useState(() => startOfMonthISO(field.value || today))
  const isDisabled = (date: string) => (min !== undefined && date < min) || (max !== undefined && date > max)

  const handleBeforeToggle = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState === 'open') setMonth(startOfMonthISO(field.value || today))
  }
  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    placeUnderField(event)
    focusSelectedDay(event)
  }

  return (
    <span className="dateInput">
      <LocalizedText
        {...field}
        shown={formatDateInput(field.value, format.locale)}
        readTyped={(text) => parseDateInput(text, format.locale, today, { complete: true })}
        readFinal={(text) => parseDateInput(text, format.locale, today)}
      />
      <button
        type="button"
        className="dateInputButton"
        popoverTarget={popoverId}
        disabled={field.disabled}
        aria-label={m.calendar.jump.choose}
        title={m.calendar.jump.choose}
      >
        <CalendarIcon size={18} />
      </button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        className="dateJump dateInputPopover surface"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
      >
        <MonthPicker
          month={month}
          today={today}
          isSelected={(date) => date === field.value}
          isDisabled={isDisabled}
          onMonthChange={setMonth}
          onSelect={(date) => {
            field.onValueChange(date)
            popoverRef.current?.hidePopover()
          }}
        />
      </div>
    </span>
  )
}

function LocalizedTimeInput({ step = DEFAULT_STEP_SECONDS, ...field }: TimeInputProps) {
  const { format } = useI18n()
  return (
    <LocalizedText
      {...field}
      shown={formatTimeInput(field.value, format.locale)}
      readTyped={(text) => parseTimeInput(text, { complete: true })}
      readFinal={parseTimeInput}
      onArrow={(direction) => field.onValueChange(shiftTime(field.value || '00:00', (direction * step) / 60))}
    />
  )
}

export function DateInput(props: DateInputProps) {
  const isNative = useNativeDateFields()
  if (!isNative) return <LocalizedDateInput {...props} />
  const { onValueChange, ...inputProps } = props
  return <Input {...inputProps} type="date" onChange={(event) => onValueChange(event.target.value)} />
}

export function TimeInput(props: TimeInputProps) {
  const isNative = useNativeDateFields()
  if (!isNative) return <LocalizedTimeInput {...props} />
  const { onValueChange, ...inputProps } = props
  return <Input {...inputProps} type="time" onChange={(event) => onValueChange(event.target.value)} />
}
