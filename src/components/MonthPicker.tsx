import { useI18n } from '../i18n/index.ts'
import { addMonthsToISODate } from '../utils/date.ts'
import { Button } from './Button.tsx'
import { IconButton } from './IconButton.tsx'
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.tsx'
import { MiniMonth } from './MiniMonth.tsx'

type MonthPickerProps = {
  month: string
  today: string
  isSelected: (date: string) => boolean
  hasEvents?: (date: string) => boolean
  isDisabled?: (date: string) => boolean
  onMonthChange: (month: string) => void
  onSelect: (date: string) => void
}

export function MonthPicker({
  month,
  today,
  isSelected,
  hasEvents,
  isDisabled,
  onMonthChange,
  onSelect,
}: MonthPickerProps) {
  const { m, format } = useI18n()
  const text = m.calendar.jump
  return (
    <>
      <div className="dateJumpHeader">
        <IconButton label={text.previousMonth} plain onClick={() => onMonthChange(addMonthsToISODate(month, -1))}>
          <ChevronLeftIcon size={18} />
        </IconButton>
        <span className="dateJumpMonth" aria-live="polite">
          {format.monthYear(month)}
        </span>
        <IconButton label={text.nextMonth} plain onClick={() => onMonthChange(addMonthsToISODate(month, 1))}>
          <ChevronRightIcon size={18} />
        </IconButton>
      </div>
      <MiniMonth
        month={month}
        today={today}
        className="dateJumpMonthGrid"
        isSelected={isSelected}
        hasEvents={hasEvents}
        isDisabled={isDisabled}
        onSelectDay={onSelect}
      />
      <Button variant="outline" block disabled={isDisabled?.(today)} onClick={() => onSelect(today)}>
        {m.calendar.today}
      </Button>
    </>
  )
}
