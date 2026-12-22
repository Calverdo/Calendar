import { useId, useRef, useState, type ToggleEvent } from 'react'
import { ChevronDownIcon } from '../../../components/Icons.tsx'
import { MonthPicker } from '../../../components/MonthPicker.tsx'
import { focusSelectedDay } from '../../../components/monthPickerFocus.ts'
import { useHost } from '../../../context/HostContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { startOfMonthISO } from '../../../utils/date.ts'
import { placeBelowTriggerCenter } from '../../../utils/popover.ts'
import { withShortcut } from '../../../utils/shortcutLabel.ts'

type DateJumpProps = {
  title: string
  anchor: string
  today: string
  range: { from: string; to: string }
  onSelect: (date: string) => void
  shortcut?: boolean
  hasEvents?: (date: string) => boolean
  isDisabled?: (date: string) => boolean
  onMonthChange?: (month: string) => void
}

export function DateJump({
  title,
  anchor,
  today,
  range,
  onSelect,
  shortcut = true,
  hasEvents,
  isDisabled,
  onMonthChange,
}: DateJumpProps) {
  const { m } = useI18n()
  const { features } = useHost()
  const popoverId = useId()
  const popoverRef = useRef<HTMLDivElement>(null)
  const [month, setShownMonth] = useState(() => startOfMonthISO(anchor))
  const setMonth = (next: string) => {
    setShownMonth(next)
    onMonthChange?.(next)
  }
  const hasShortcut = features.shortcuts && shortcut
  const text = m.calendar.jump
  const select = (date: string) => {
    onSelect(date)
    popoverRef.current?.hidePopover()
  }
  const handleBeforeToggle = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState === 'open') setMonth(startOfMonthISO(anchor))
    placeBelowTriggerCenter(event)
  }
  return (
    <>
      <button
        type="button"
        className="headerTitleButton"
        popoverTarget={popoverId}
        title={hasShortcut ? withShortcut(text.open, 'g') : text.open}
        aria-keyshortcuts={hasShortcut ? 'G' : undefined}
      >
        {title}
        <span className="headerTitleChevron" aria-hidden="true">
          <ChevronDownIcon size={16} />
        </span>
        <span className="visuallyHidden">{`, ${text.open}`}</span>
      </button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        className="dateJump surface"
        onBeforeToggle={handleBeforeToggle}
        onToggle={focusSelectedDay}
      >
        <MonthPicker
          month={month}
          today={today}
          isSelected={(date) => date >= range.from && date <= range.to}
          hasEvents={hasEvents}
          isDisabled={isDisabled}
          onMonthChange={setMonth}
          onSelect={select}
        />
      </div>
    </>
  )
}
