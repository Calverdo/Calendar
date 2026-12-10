import { useNavigate } from 'react-router'
import { CloseIcon } from '../../../components/Icons.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { calendarSettingsPath, ROUTES, SETTINGS_INVITATIONS_PATH } from '../../../config/routes.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { classNames } from '../../../utils/classNames.ts'
import type { AppNotification } from '../utils/notification.ts'
import { formatTimestamp } from '../../../utils/timestamp.ts'
import { useCalendars, type CalendarSummary } from '../../calendars/index.ts'
import type { useNotifications } from '../hooks/useNotifications.ts'
import { ItemList } from '../../../components/ItemList.tsx'
import { IconButton } from '../../../components/IconButton.tsx'
import { TextButton } from '../../../components/TextButton.tsx'

const NO_TARGET_KINDS: ReadonlySet<AppNotification['kind']> = new Set([
  'eventRequestAccepted',
  'eventRequestDeclined',
  'eventRequestWithdrawn',
])

const TASK_KINDS: ReadonlySet<AppNotification['kind']> = new Set(['taskAssigned', 'taskDueSoon', 'taskPlanConflict'])

const targetOf = (notification: AppNotification, calendars: readonly CalendarSummary[]) => {
  const calendarIds = new Set(calendars.map(({ id }) => id))
  if (notification.kind === 'teamInvitation' || notification.kind === 'calendarShareInvitation')
    return SETTINGS_INVITATIONS_PATH
  if (notification.kind === 'resourceRequested') {
    const calendar = calendars.find(({ teamId }) => teamId === notification.team?.id)
    return calendar ? `${calendarSettingsPath(calendar.id)}?tab=resources` : null
  }
  if (NO_TARGET_KINDS.has(notification.kind)) return null
  if (notification.kind === 'pollInvitation')
    return notification.poll ? `${ROUTES.calendar}?${new URLSearchParams({ poll: notification.poll.id })}` : null
  if (TASK_KINDS.has(notification.kind)) {
    const { task } = notification
    if (!task || !calendarIds.has(task.calendarId)) return null
    const params = new URLSearchParams({ calendar: task.calendarId, task: task.id })
    if (notification.kind !== 'taskAssigned') params.set('plan', '1')
    return `${ROUTES.calendar}?${params}`
  }
  const { event } = notification
  if (!event || !calendarIds.has(event.calendarId)) return null
  const params = new URLSearchParams({ calendar: event.calendarId, event: event.id, date: event.startDate })
  if (notification.kind === 'chatMessage') params.set('tab', 'chat')
  return `${ROUTES.calendar}?${params}`
}

export type NotificationPanelProps = Omit<ReturnType<typeof useNotifications>, 'error'> & { error: string | null }

export function NotificationPanel({
  notifications,
  unread,
  hasMore,
  error,
  markRead,
  remove,
  loadMore,
}: NotificationPanelProps) {
  const { m, locale } = useI18n()
  const text = m.inbox
  const timeZone = useViewerTimeZone()
  const navigate = useNavigate()
  const { calendars } = useCalendars()

  const describe = (notification: AppNotification) => {
    const actor = notification.actor?.name || text.someone
    const title = notification.event?.title ?? notification.task?.title ?? ''
    switch (notification.kind) {
      case 'teamInvitation':
        return text.kinds.teamInvitation(actor, notification.team?.name ?? '')
      case 'calendarShareInvitation':
        return text.kinds.calendarShareInvitation(actor)
      case 'reminder':
      case 'bookingCreated':
      case 'bookingCanceled':
        return text.kinds[notification.kind](title)
      case 'pollInvitation':
        return text.kinds.pollInvitation(actor, notification.poll?.title ?? '')
      case 'taskDueSoon':
        return text.kinds.taskDueSoon(notification.task?.title ?? '')
      case 'taskPlanConflict':
        return text.kinds.taskPlanConflict(actor, notification.event?.title ?? '', notification.task?.title ?? '')
      case 'resourceRequested':
      case 'resourceConfirmed':
      case 'resourceDeclined':
        return text.kinds[notification.kind](actor, title, notification.resource?.name ?? '')
      default:
        return text.kinds[notification.kind](actor, title)
    }
  }

  const open = (notification: AppNotification, menu: HTMLElement | null) => {
    if (!notification.readAt) void markRead([notification.id])
    const target = targetOf(notification, calendars)
    menu?.hidePopover()
    if (target) void navigate(target)
  }

  return (
    <>
      <div className="notificationHeader">
        <h2 className="notificationTitle">{text.title}</h2>
        {unread > 0 && <TextButton onClick={() => void markRead()}>{text.markAllRead}</TextButton>}
      </div>
      <ErrorMessage message={error} />
      <ItemList items={notifications} empty={text.empty} className="notificationList">
        {(notification) => (
          <li key={notification.id} className={classNames('notificationItem', !notification.readAt && 'isUnread')}>
            <button
              type="button"
              className="notificationOpen"
              onClick={(event) => open(notification, event.currentTarget.closest<HTMLElement>('[popover]'))}
            >
              <span className="notificationText">{describe(notification)}</span>
              <time className="notificationTime" dateTime={notification.createdAt}>
                {formatTimestamp(notification.createdAt, locale, timeZone)}
              </time>
            </button>
            <IconButton
              label={text.remove}
              plain
              className="notificationRemove"
              onClick={() => void remove(notification.id)}
            >
              <CloseIcon size={16} />
            </IconButton>
          </li>
        )}
      </ItemList>
      {hasMore && <TextButton onClick={() => void loadMore()}>{text.loadMore}</TextButton>}
    </>
  )
}
