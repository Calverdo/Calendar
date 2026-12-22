import { PERSONAL_SCOPE } from '../features/resources/index.ts'
import { useCallback, useMemo, useState } from 'react'
import { AccountMenu, EmailVerificationBanner, useAuth } from '../features/authorization/index.ts'
import { Calendar, GUEST_TOUR_SCOPE } from '../features/calendar/index.ts'
import type { ChatAccess } from '../features/chat/index.ts'
import {
  ActiveCalendarIndicator,
  CalendarSwitcher,
  canManageCategories,
  getDistinctTeamName,
  getSharedCalendars,
  hasPermission,
  isPersonalCalendar,
  useCalendars,
} from '../features/calendars/index.ts'
import { usePreferences } from '../features/preferences/index.ts'
import { LazyLocalImportPrompt, useStorage } from '../features/storage/index.ts'
import { LazyPollAnswerModal, LazyPollsModal } from '../features/polls/index.ts'
import { LazyTimeStatsModal } from '../features/timeStats/index.ts'
import { useI18n } from '../i18n/index.ts'
import { useHost } from '../context/HostContext.ts'
import { useRootElement } from '../context/RootElementContext.ts'
import { nearestView } from '../domain/calendarView.ts'
import { getStartView, isCompactWidth } from '../domain/preferences.ts'
import { useExternalCalendars, externalCalendarId } from '../features/external/index.ts'
import { HOST_EVENTS_CALENDAR_ID, HOST_EVENTS_COLOR, useHostEvents } from '../features/hostEvents/index.ts'
import { NotificationBell } from '../features/notifications/index.ts'
import { AbsenceBanner } from '../features/absence/index.ts'
import { useCaldav, caldavCalendarId } from '../features/caldav/index.ts'
import { usePeerCalendars, peerCalendarId } from '../features/peers/index.ts'
import { useCalendarLink } from './calendar/useCalendarLink.ts'
import { useCalendarMenu } from './calendar/useCalendarMenu.tsx'
import { useEventPermissions } from './calendar/useEventPermissions.ts'
import { useTaskSetup } from './calendar/useTaskSetup.ts'

export function CalendarPage() {
  const root = useRootElement()
  const host = useHost()
  const { enabled, user } = useAuth()
  const hasAccountMenu = enabled && user !== null
  const { preferences } = usePreferences()
  const { m } = useI18n()
  const { calendars, activeCalendar, activeId, visibleCalendarIds, repository, selectCalendar } = useCalendars()
  const peers = usePeerCalendars()
  const activePeer = peers.calendars.find(({ id }) => peerCalendarId(id) === activeId) ?? null
  const { mode, polls } = useStorage()
  const [panel, setPanel] = useState<'polls' | 'timeStats' | null>(null)
  const answerRepository = host.features.polls && mode === 'remote' && user ? polls : undefined
  const pollRepository = !host.readOnly && activePeer === null ? answerRepository : undefined
  const canCreatePolls = Boolean(pollRepository) && hasPermission(activeCalendar, 'create_entry')
  const openPolls = useCallback(() => setPanel('polls'), [])
  const loadPollMembers = useMemo(() => {
    if (isPersonalCalendar(activeCalendar)) return undefined
    const { teamId } = activeCalendar
    return async () => (await repository.listMembers(teamId)).map(({ email, name }) => ({ email, name }))
  }, [activeCalendar, repository])
  const openTimeStats = useCallback(() => setPanel('timeStats'), [])
  const menuItems = useCalendarMenu({
    activeCalendar,
    isPeer: activePeer !== null,
    hasAccountMenu,
    onOpenPolls: canCreatePolls ? openPolls : undefined,
    onOpenTimeStats: host.features.timeStats ? openTimeStats : undefined,
  })
  const link = useCalendarLink(calendars, selectCalendar)

  const calendarById = useMemo(() => new Map(calendars.map((calendar) => [calendar.id, calendar])), [calendars])
  const isTeamCalendar = useCallback(
    (calendarId: string) => {
      const calendar = calendarById.get(calendarId)
      return Boolean(calendar && !isPersonalCalendar(calendar))
    },
    [calendarById],
  )
  const userId = user?.id ?? null
  const chatAccess = useMemo<ChatAccess | undefined>(() => {
    if (!host.features.chat || !user) return undefined
    return {
      currentUserId: user.id,
      isAvailable: isTeamCalendar,
      canModerate: (calendarId) => {
        const calendar = calendarById.get(calendarId)
        return Boolean(calendar && hasPermission(calendar, 'manage_calendars'))
      },
    }
  }, [host.features.chat, user, isTeamCalendar, calendarById])
  const loadAttendeeCandidates = useMemo(() => {
    if (!host.features.attendees || !user) return undefined
    return async (calendarId: string) => {
      const calendar = calendarById.get(calendarId)
      if (!calendar || isPersonalCalendar(calendar)) return []
      const members = await repository.listMembers(calendar.teamId)
      return members.map(({ email, name, absence }) => ({ email, name, absence }))
    }
  }, [host.features.attendees, user, calendarById, repository])
  const external = useExternalCalendars()
  const hostEvents = useHostEvents()
  const caldav = useCaldav()
  const caldavById = useMemo(
    () => new Map(caldav.calendars.map((calendar) => [caldavCalendarId(calendar.id), calendar])),
    [caldav.calendars],
  )
  const resourceScopes = useMemo(
    () =>
      new Map(
        calendars.map((calendar) => [calendar.id, isPersonalCalendar(calendar) ? PERSONAL_SCOPE : calendar.teamId]),
      ),
    [calendars],
  )
  const showsPeers = isPersonalCalendar(activeCalendar)
  const shownPeers = useMemo(
    () => (showsPeers ? peers.calendars.filter((calendar) => calendar.shown) : []),
    [showsPeers, peers.calendars],
  )
  const shownCaldav = useMemo(
    () => (showsPeers ? caldav.calendars.filter((calendar) => calendar.shown) : []),
    [showsPeers, caldav.calendars],
  )
  const calendarIds = useMemo(() => {
    const shown = [
      ...shownCaldav.map(({ id }) => caldavCalendarId(id)),
      ...shownPeers.map(({ id }) => peerCalendarId(id)),
    ]
    if (activePeer) return [peerCalendarId(activePeer.id)]
    return shown.length > 0 ? [...visibleCalendarIds, ...shown] : visibleCalendarIds
  }, [visibleCalendarIds, shownCaldav, shownPeers, activePeer])
  const eventSources = useMemo(
    () =>
      new Map([
        ...getSharedCalendars(calendars, activeCalendar).map(({ id, name, color }) => [id, { name, color }] as const),
        ...external.calendars.map(({ id, name, color }) => [externalCalendarId(id), { name, color }] as const),
        [HOST_EVENTS_CALENDAR_ID, { name: m.hostEvents.source, color: HOST_EVENTS_COLOR }] as const,
        ...[...caldavById].map(([id, { name, color }]) => [id, { name, color }] as const),
        ...peers.calendars.map(
          ({ id, ownerName, color }) => [peerCalendarId(id), { name: m.peers.calendarName(ownerName), color }] as const,
        ),
      ]),
    [calendars, activeCalendar, external.calendars, caldavById, peers.calendars, m],
  )

  const showsHostEvents = showsPeers && !activePeer && preferences.showHostEvents && hostEvents.events.length > 0
  const shownExternalEvents = useMemo(() => {
    if (!showsPeers || activePeer) return []
    return showsHostEvents ? [...external.events, ...hostEvents.events] : external.events
  }, [showsPeers, activePeer, showsHostEvents, external.events, hostEvents.events])

  const initialView =
    host.initialView ?? nearestView(getStartView(preferences, isCompactWidth(root.clientWidth)), host.views)

  const { canEditEvent: mayEditEvent, canMoveEvent: mayMoveEvent } = useEventPermissions(
    calendarById,
    caldavById,
    userId,
  )
  const mayManageCategories = useCallback(
    (calendarId: string) => {
      const calendar = calendarById.get(calendarId)
      return calendar !== undefined && canManageCategories(calendar)
    },
    [calendarById],
  )
  const calendarNames = useMemo(() => new Map(calendars.map((calendar) => [calendar.id, calendar.name])), [calendars])
  const statsCalendars = useMemo(
    () =>
      visibleCalendarIds.flatMap((id) => {
        const calendar = calendarById.get(id)
        return calendar ? [{ id, name: calendar.name, color: calendar.color }] : []
      }),
    [visibleCalendarIds, calendarById],
  )
  const ownChoices = useMemo(
    () =>
      calendars
        .filter((calendar) => hasPermission(calendar, 'create_entry'))
        .toSorted((a, b) => Number(b.id === activeCalendar.id) - Number(a.id === activeCalendar.id))
        .map((calendar) => {
          const team = getDistinctTeamName(calendar)
          return {
            id: calendar.id,
            name: team ? `${calendar.name} (${team})` : calendar.name,
            color: calendar.color,
          }
        }),
    [calendars, activeCalendar],
  )
  const calendarChoices = useMemo(() => {
    const remote = shownCaldav
      .filter((calendar) => !calendar.readOnly)
      .map((calendar) => ({
        id: caldavCalendarId(calendar.id),
        name: `${calendar.name} (${calendar.accountName})`,
        color: calendar.color,
      }))
    const requests = shownPeers.map((calendar) => ({
      id: peerCalendarId(calendar.id),
      name: m.peers.requestChoice(calendar.ownerName),
    }))
    if (activePeer) return [{ id: peerCalendarId(activePeer.id), name: m.peers.requestChoice(activePeer.ownerName) }]
    return [...ownChoices, ...remote, ...requests]
  }, [ownChoices, shownCaldav, shownPeers, activePeer, m])
  const canSetVisibility = useCallback(
    (calendarId: string) => {
      const calendar = calendarById.get(calendarId)
      return Boolean(calendar && isPersonalCalendar(calendar))
    },
    [calendarById],
  )

  const busyCalendarIds = useMemo(
    () => [
      ...caldav.calendars.map(({ id }) => caldavCalendarId(id)),
      ...peers.calendars.map(({ id }) => peerCalendarId(id)),
    ],
    [caldav.calendars, peers.calendars],
  )
  const isLinkedCalendarShown = !link.calendarId || visibleCalendarIds.includes(link.calendarId)
  const tasks = useTaskSetup({
    calendarById,
    choices: ownChoices,
    calendarNames,
    busyCalendarIds,
    externalEvents: external.events,
    openTaskId: isLinkedCalendarShown ? link.taskId : null,
    openTaskPlan: link.plan,
    onOpenTaskDone: link.clear,
  })

  return (
    <div className="app">
      <EmailVerificationBanner />
      <AbsenceBanner />
      <Calendar
        resourceScopes={resourceScopes}
        calendarIds={calendarIds}
        targetCalendarId={activePeer ? peerCalendarId(activePeer.id) : activeCalendar.id}
        canCreate={activePeer !== null || hasPermission(activeCalendar, 'create_entry')}
        calendarChoices={calendarChoices}
        canMoveEvent={mayMoveEvent}
        eventSources={eventSources}
        calendarNames={calendarNames}
        canManageCategories={mayManageCategories}
        canEditEvent={mayEditEvent}
        currentUserId={userId}
        initialView={initialView}
        tour={{ scope: user?.id ?? GUEST_TOUR_SCOPE }}
        headerContext={
          <ActiveCalendarIndicator
            shared={
              activePeer ? { name: m.peers.calendarName(activePeer.ownerName), color: activePeer.color } : undefined
            }
          />
        }
        currentUserEmail={user?.email ?? null}
        loadAttendeeCandidates={loadAttendeeCandidates}
        chat={chatAccess}
        externalEvents={shownExternalEvents}
        isHistoryAvailable={isTeamCalendar}
        canSetVisibility={canSetVisibility}
        openEvent={link.openEvent}
        onOpenEventDone={link.clear}
        openDate={link.openDate}
        onOpenDateDone={link.clear}
        menuItems={menuItems}
        tasks={activePeer ? undefined : tasks}
        headerAccessory={
          <>
            <NotificationBell />
            <AccountMenu
              menuItems={host.features.teams || peers.calendars.length > 0 ? <CalendarSwitcher /> : undefined}
            />
          </>
        }
      />
      {user && <LazyLocalImportPrompt userId={user.id} />}
      {panel === 'polls' && pollRepository && (
        <LazyPollsModal
          calendarId={activeCalendar.id}
          repository={pollRepository}
          loadMembers={loadPollMembers}
          currentUserEmail={user?.email ?? null}
          onClose={() => setPanel(null)}
        />
      )}
      {link.pollId && answerRepository && (
        <LazyPollAnswerModal pollId={link.pollId} repository={answerRepository} onClose={link.clear} />
      )}
      {panel === 'timeStats' && <LazyTimeStatsModal calendars={statsCalendars} onClose={() => setPanel(null)} />}
    </div>
  )
}
