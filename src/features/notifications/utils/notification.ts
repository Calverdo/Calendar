import { isISODate } from '../../../utils/date.ts'
import { isOneOf } from '../../../utils/object.ts'
import { asRecord, parseList, textOrEmpty } from '../../../utils/parse.ts'

export const NOTIFICATION_KINDS = [
  'teamInvitation',
  'eventInvitation',
  'eventChanged',
  'eventCanceled',
  'attendeeResponse',
  'chatMessage',
  'reminder',
  'bookingCreated',
  'bookingCanceled',
  'calendarShareInvitation',
  'eventRequested',
  'eventRequestAccepted',
  'eventRequestDeclined',
  'eventRequestWithdrawn',
  'taskAssigned',
  'taskDueSoon',
  'taskPlanConflict',
  'pollInvitation',
  'resourceRequested',
  'resourceConfirmed',
  'resourceDeclined',
] as const

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number]

export type AppNotification = {
  id: string
  kind: NotificationKind
  actor: { id: string; name: string } | null
  event: { id: string; calendarId: string; title: string; startDate: string; occurrenceDate: string | null } | null
  team: { id: string; name: string } | null
  task: { id: string; calendarId: string; title: string; dueDate: string | null } | null
  poll: { id: string; title: string } | null
  resource: { id: string; name: string } | null
  invitationId: string | null
  createdAt: string
  readAt: string | null
}

export type NotificationPage = { notifications: AppNotification[]; unread: number; hasMore: boolean }

const named = (value: unknown) => {
  const record = asRecord(value)
  return typeof record.id === 'string' ? { id: record.id, name: textOrEmpty(record.name) } : null
}

const titled = (value: unknown) => {
  const record = asRecord(value)
  return typeof record.id === 'string' ? { id: record.id, title: textOrEmpty(record.title) } : null
}

export const parseNotification = (value: unknown): AppNotification | null => {
  const record = asRecord(value)
  if (
    typeof record.id !== 'string' ||
    !isOneOf(NOTIFICATION_KINDS, record.kind) ||
    typeof record.createdAt !== 'string'
  )
    return null
  const event = asRecord(record.event)
  const task = asRecord(record.task)
  return {
    id: record.id,
    kind: record.kind,
    actor: named(record.actor),
    event:
      typeof event.id === 'string' && typeof event.calendarId === 'string' && isISODate(event.startDate)
        ? {
            id: event.id,
            calendarId: event.calendarId,
            title: textOrEmpty(event.title),
            startDate: event.startDate,
            occurrenceDate: isISODate(event.occurrenceDate) ? event.occurrenceDate : null,
          }
        : null,
    team: named(record.team),
    task:
      typeof task.id === 'string' && typeof task.calendarId === 'string'
        ? {
            id: task.id,
            calendarId: task.calendarId,
            title: textOrEmpty(task.title),
            dueDate: isISODate(task.dueDate) ? task.dueDate : null,
          }
        : null,
    poll: titled(record.poll),
    resource: named(record.resource),
    invitationId: typeof record.invitationId === 'string' ? record.invitationId : null,
    createdAt: record.createdAt,
    readAt: typeof record.readAt === 'string' ? record.readAt : null,
  }
}

export const parseNotificationPage = (value: unknown): NotificationPage => {
  const record = asRecord(value)
  const notifications = parseList(record.notifications, parseNotification)
  return {
    notifications,
    unread: typeof record.unread === 'number' && record.unread >= 0 ? Math.floor(record.unread) : 0,
    hasMore: record.hasMore === true,
  }
}
