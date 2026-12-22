import type { PopoverAnchor } from '../../../components/AnchoredPopover.tsx'
import { useHost } from '../../../context/HostContext.ts'
import type { CalendarEvent, EventOccurrence } from '../../../domain/event.ts'
import { getEventActions } from '../utils/editorAccess.ts'
import type { EventAnswer } from '../../events/index.ts'
import { EventPeek } from './EventPeek.tsx'

type CalendarEventPeekProps = {
  occurrence: EventOccurrence
  anchor: PopoverAnchor
  readOnly: boolean
  canCreate: boolean
  supportsMove: boolean
  canEditEvent: (event: CalendarEvent) => boolean
  canMoveEvent: (event: CalendarEvent) => boolean
  onRespond?: (occurrence: EventOccurrence, status: EventAnswer) => Promise<void>
  onOpen: () => void
  onDuplicate: () => void
  onDelete: () => void
  onClose: () => void
}

export function CalendarEventPeek({
  occurrence,
  anchor,
  readOnly,
  canCreate,
  supportsMove,
  canEditEvent,
  canMoveEvent,
  onRespond,
  onOpen,
  onDuplicate,
  onDelete,
  onClose,
}: CalendarEventPeekProps) {
  const { features } = useHost()
  const { canEdit, canDuplicate, canAdopt, canDelete, canAnswer } = getEventActions({
    occurrence,
    readOnly,
    canCreate,
    supportsMove,
    canEditEvent,
    canMoveEvent,
    canDuplicate: features.duplicate,
  })
  return (
    <EventPeek
      occurrence={occurrence}
      anchor={anchor}
      canEdit={canEdit}
      onRespond={canAnswer && onRespond ? (status) => onRespond(occurrence, status) : undefined}
      onOpen={onOpen}
      onDuplicate={canDuplicate ? onDuplicate : undefined}
      onAdopt={canAdopt ? onDuplicate : undefined}
      onDelete={canDelete ? onDelete : undefined}
      onClose={onClose}
    />
  )
}
