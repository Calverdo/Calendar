import { classNames } from '../../../utils/classNames.ts'
import { MoreButton } from '../../../components/MoreButton.tsx'
import { withoutPropagation } from '../../../utils/dom.ts'
import { useI18n } from '../../../i18n/index.ts'
import { getDayOfMonth } from '../../../utils/date.ts'
import { DEFAULT_EVENT_HOUR, MAX_EVENTS_PER_MONTH_CELL } from '../constants/grid.ts'
import type { CalendarViewProps } from '../types/view.ts'
import { sortSegments } from '../utils/layoutEvents.ts'
import { EventChip } from './EventChip.tsx'
import { MonthGrid } from '../../../components/MonthGrid.tsx'
import { useHolidayMap } from '../context/HolidaysContext.ts'
import { getDayLabel } from '../utils/eventLabels.ts'
import { DayTasks, useTasksContext } from '../../tasks/index.ts'

const MAX_TASKS_BESIDE_EVENTS = 1

export function MonthView({ anchor, today, segmentsByDate, onCreate, onEventSelect, onShowDay }: CalendarViewProps) {
  const i18n = useI18n()
  const { m, format } = i18n
  const holidays = useHolidayMap()
  const tasks = useTasksContext()
  return (
    <MonthGrid
      month={anchor}
      className="monthView"
      renderDay={(date, isInMonth) => {
        const segments = sortSegments(segmentsByDate.get(date) ?? [])
        const holidayText = holidays.get(date)?.join(' · ')
        const cellCapacity = MAX_EVENTS_PER_MONTH_CELL - (holidayText ? 1 : 0)
        const taskCount = tasks?.byDate.get(date)?.length ?? 0
        const taskSlots = Math.min(taskCount, segments.length > 0 ? MAX_TASKS_BESIDE_EVENTS : cellCapacity)
        const capacity = cellCapacity - taskSlots
        const visibleCount = segments.length > capacity ? capacity - 1 : segments.length
        const moreCount = segments.length - visibleCount
        const showDay = withoutPropagation(() => onShowDay(date))
        return (
          <div
            key={date}
            className={classNames(
              'monthCell',
              !isInMonth && 'outsideMonth',
              date === today && 'today',
              holidayText && 'holiday',
            )}
            data-date={date}
            role="group"
            aria-label={getDayLabel(date, date === today, holidays.get(date) ?? [], i18n)}
            onClick={() => onCreate(date, DEFAULT_EVENT_HOUR)}
          >
            <button
              type="button"
              className="dayNumber"
              title={m.calendar.openDay(format.longDate(date))}
              onClick={showDay}
            >
              {getDayOfMonth(date)}
            </button>
            {holidayText && (
              <span className="holidayLabel" title={m.calendar.holiday(holidayText)}>
                {holidayText}
              </span>
            )}
            <div className="monthCellEvents">
              <DayTasks date={date} limit={taskSlots} onMore={() => onShowDay(date)} />
              {segments.slice(0, visibleCount).map((segment) => (
                <EventChip key={segment.event.occurrenceKey} segment={segment} onSelect={onEventSelect} />
              ))}
              {moreCount > 0 && <MoreButton onClick={showDay}>{m.calendar.moreEvents(moreCount)}</MoreButton>}
            </div>
            {segments.length + taskCount > 0 && (
              <span className="eventDots" aria-hidden="true">
                {segments.length + taskCount}
              </span>
            )}
          </div>
        )
      }}
    />
  )
}
