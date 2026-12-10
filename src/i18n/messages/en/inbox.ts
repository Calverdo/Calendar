export const inbox = {
  open: 'Notifications',
  openUnread: (count: number) => `Notifications, ${count} unread`,
  title: 'Notifications',
  empty: 'No notifications.',
  markAllRead: 'Mark all as read',
  remove: 'Remove notification',
  loadMore: 'Show older',
  someone: 'Someone',
  kinds: {
    teamInvitation: (actor: string, team: string) => `${actor} invited you to the calendar “${team}”`,
    eventInvitation: (actor: string, title: string) => `${actor} invited you to “${title}”`,
    eventChanged: (actor: string, title: string) => `${actor} changed “${title}”`,
    eventCanceled: (actor: string, title: string) => `${actor} cancelled “${title}”`,
    attendeeResponse: (actor: string, title: string) => `${actor} replied to “${title}”`,
    chatMessage: (actor: string, title: string) => `${actor} wrote about “${title}”`,
    reminder: (title: string) => `Reminder: “${title}”`,
    bookingCreated: (title: string) => `New booking: “${title}”`,
    bookingCanceled: (title: string) => `Booking cancelled: “${title}”`,
    calendarShareInvitation: (actor: string) => `${actor} wants to show you their calendar`,
    eventRequested: (actor: string, title: string) => `${actor} requested “${title}”`,
    eventRequestAccepted: (actor: string, title: string) => `${actor} accepted your request “${title}”`,
    eventRequestDeclined: (actor: string, title: string) => `${actor} declined your request “${title}”`,
    eventRequestWithdrawn: (actor: string, title: string) => `${actor} withdrew the request “${title}”`,
    taskAssigned: (actor: string, title: string) => `${actor} assigned you the task “${title}”`,
    taskDueSoon: (title: string) => `The task “${title}” is due soon and not fully planned yet`,
    taskPlanConflict: (actor: string, event: string, task: string) =>
      `“${event}” by ${actor} overlaps planned time for “${task}”`,
    pollInvitation: (actor: string, title: string) => `${actor} asks when “${title}” suits you`,
    resourceRequested: (actor: string, title: string, resource: string) =>
      `${actor} asks to book “${resource}” for “${title}”`,
    resourceConfirmed: (actor: string, title: string, resource: string) =>
      `${actor} confirmed “${resource}” for “${title}”`,
    resourceDeclined: (actor: string, title: string, resource: string) =>
      `${actor} declined “${resource}” for “${title}”`,
  },
}
