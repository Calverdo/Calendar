import { isCaldavEvent } from '../../caldav/index.ts'
import type { CalendarEvent, EventOccurrence } from '../../../domain/event.ts'
import { isExternalEvent } from '../../external/index.ts'
import { isPeerCalendarId, isPeerEvent } from '../../peers/index.ts'
import type { CalendarChoice } from '../../events/index.ts'

type EditorAccessOptions = {
  occurrence: EventOccurrence | null
  readOnly: boolean
  canCreate: boolean
  supportsMove: boolean
  canEditEvent: (event: CalendarEvent) => boolean
  canMoveEvent: (event: CalendarEvent) => boolean
}

export const getEditorAccess = ({
  occurrence,
  readOnly,
  canCreate,
  supportsMove,
  canEditEvent,
  canMoveEvent,
}: EditorAccessOptions) => {
  const isExternal = occurrence ? isExternalEvent(occurrence) : false
  const isCaldav = occurrence ? isCaldavEvent(occurrence) : false
  const isPeer = occurrence ? isPeerEvent(occurrence) : false
  const isLocked = occurrence !== null && !isExternal && !canEditEvent(occurrence)
  const canChooseCalendar =
    !readOnly &&
    !isExternal &&
    !isPeer &&
    !isLocked &&
    (occurrence === null
      ? canCreate
      : occurrence.seriesId === null && supportsMove && canEditEvent(occurrence) && canMoveEvent(occurrence))
  return { isExternal, isCaldav, isPeer, isLocked, canChooseCalendar }
}

export const getEventActions = (
  options: EditorAccessOptions & { occurrence: EventOccurrence; canDuplicate: boolean },
) => {
  const { isExternal, isCaldav, isPeer, isLocked } = getEditorAccess(options)
  const canEdit = !options.readOnly && !isExternal && !isLocked
  const isOwnRequest = isPeer && options.occurrence.request?.mine === true
  return {
    canEdit,
    canDuplicate: options.canDuplicate && options.canCreate && !isPeer && !isExternal,
    canAdopt: options.canCreate && !options.readOnly && isExternal,
    canDelete: canEdit && (isPeer ? isOwnRequest : options.canMoveEvent(options.occurrence)),
    canAnswer: !options.readOnly && !isExternal && !isPeer && !(isCaldav && isLocked),
  }
}

export const withCurrentCalendar = (
  choices: readonly CalendarChoice[],
  occurrence: EventOccurrence | null,
  currentName: string,
): readonly CalendarChoice[] => {
  if (!occurrence) return choices
  const movable = choices.filter((choice) => !isPeerCalendarId(choice.id))
  return movable.some((choice) => choice.id === occurrence.calendarId)
    ? movable
    : [{ id: occurrence.calendarId, name: currentName }, ...movable]
}
