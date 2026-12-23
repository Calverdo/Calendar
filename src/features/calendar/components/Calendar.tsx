import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import type { PopoverAnchor } from '../../../components/AnchoredPopover.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useHost } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import type { CategoryFilter } from '../../../domain/category.ts'
import {
  createAllDayEventInput,
  createEventInput,
  createEventInputForSlots,
  expandEvents,
  toDuplicateInput,
  toOccurrenceInput,
  ZONE_SHIFT_DAYS,
  type CalendarEvent,
  type EventInput,
  type EventOccurrence,
} from '../../../domain/event.ts'
import { useActionError } from '../../../hooks/useActionError.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate, MINUTES_PER_HOUR, nextFullHour, timeToMinutes, toISODate } from '../../../utils/date.ts'
import { isCaldavCalendarId } from '../../caldav/index.ts'
import { isExternalEvent } from '../../external/index.ts'
import { CategoryFilterModal, useCategories } from '../../categories/index.ts'
import { ChatProvider, type ChatAccess } from '../../chat/index.ts'
import {
  DeleteEventModal,
  preloadEventModal,
  RecurrenceScopeModal,
  useEvents,
  type CalendarChoice,
} from '../../events/index.ts'
import { useHolidays } from '../../holidays/index.ts'
import { isPeerCalendarId } from '../../peers/index.ts'
import { usePreferences } from '../../preferences/index.ts'
import {
  isResourceUsageEvent,
  LazyResourceUsageBar,
  LazyResourceUsageChooser,
  ResourceIcon,
  resourceUsageKindOf,
  usagePeriodAt,
  useResourceUsageEvents,
} from '../../resources/index.ts'
import { useStorage } from '../../storage/index.ts'
import {
  isPlanPreviewEvent,
  TaskPlanPreviewActions,
  TaskPlanPreviewBar,
  TasksProvider,
  LazyTasksView,
  preloadTaskModal,
  useTaskEditor,
  type TaskSetup,
  toPlacedBlockInput,
} from '../../tasks/index.ts'
import { applyEventTemplate } from '../../templates/index.ts'
import { CurrentUserEmailContext } from '../context/CurrentUserContext.ts'
import { DraggingEventContext } from '../context/DragContext.ts'
import { EventSourcesContext, NO_EVENT_SOURCES } from '../context/EventSourcesContext.ts'
import { HolidaysContext } from '../context/HolidaysContext.ts'
import { SlotLabelContext } from '../context/SlotLabelContext.ts'
import { useAttendeeCandidates, type AttendeeCandidateLoader } from '../hooks/useAttendeeCandidates.ts'
import { useCalendarController } from '../hooks/useCalendarController.ts'
import { useCalendarShortcuts } from '../hooks/useCalendarShortcuts.ts'
import { useCalendarTasks } from '../hooks/useCalendarTasks.ts'
import { useCalendarTour } from '../hooks/useCalendarTour.ts'
import { useCalendarOccurrences } from '../hooks/useCalendarOccurrences.ts'
import { useCalendarView } from '../hooks/useCalendarView.ts'
import { useEventDrag, type DragPreview } from '../hooks/useEventDrag.ts'
import { useEventEditor, type OpenEventRequest } from '../hooks/useEventEditor.ts'
import { useEventActions } from '../hooks/useEventActions.ts'
import { useEventNavigation } from '../hooks/useEventNavigation.ts'
import { useLiveEvents } from '../hooks/useLiveEvents.ts'
import { useNow } from '../hooks/useNow.ts'
import { useShowView } from '../hooks/useShowView.ts'
import { useSwipeNavigation } from '../hooks/useSwipeNavigation.ts'
import { usePointerAnchor } from '../hooks/usePointerAnchor.ts'
import { useOverlapChecks } from '../hooks/useOverlapChecks.ts'
import { useResourceUsage } from '../hooks/useResourceUsage.ts'
import { insertBefore } from '../utils/menuItems.ts'
import { usePlanPreview } from '../hooks/usePlanPreview.ts'
import { useUndo } from '../hooks/useUndo.ts'
import { useTaskPlacement } from '../hooks/useTaskPlacement.tsx'
import type { EventSources } from '../types/eventSource.ts'
import type { CalendarView, CalendarViewProps } from '../types/view.ts'
import { isDraftEvent, toDraftEvent } from '../utils/draftEvent.ts'
import { CalendarEventEditor } from './CalendarEventEditor.tsx'
import { CalendarEventPeek } from './CalendarEventPeek.tsx'
import { CalendarHeader } from './CalendarHeader.tsx'
import type { CalendarMenuItem } from './CalendarMenu.tsx'
import { MonthView } from './MonthView.tsx'
import { QuickCreate } from './QuickCreate.tsx'
import { TaskDeadlineConfirm } from './TaskDeadlineConfirm.tsx'
import { TimeGridView } from './TimeGridView.tsx'
import { UndoNotice } from './UndoNotice.tsx'
import { lazyComponent } from '../../../utils/lazyComponent.ts'

const AgendaView = lazyComponent(async () => (await import('./AgendaView.tsx')).AgendaView)
const YearView = lazyComponent(async () => (await import('./YearView.tsx')).YearView)
const CalendarTaskTray = lazyComponent(async () => (await import('./CalendarTaskTray.tsx')).CalendarTaskTray)
const EventSearchModal = lazyComponent(async () => (await import('./EventSearchModal.tsx')).EventSearchModal)
const OnboardingTour = lazyComponent(async () => (await import('./OnboardingTour.tsx')).OnboardingTour)
const ShortcutHelp = lazyComponent(async () => (await import('./ShortcutHelp.tsx')).ShortcutHelp)

const NO_RESOURCE_SCOPES: ReadonlyMap<string, string> = new Map()

const VIEW_COMPONENTS: Record<CalendarView, ComponentType<CalendarViewProps>> = {
  day: TimeGridView,
  week: TimeGridView,
  month: MonthView,
  year: YearView,
  agenda: AgendaView,
  tasks: LazyTasksView,
}

type CalendarProps = {
  calendarIds: readonly string[]
  targetCalendarId: string
  canCreate?: boolean
  calendarChoices?: readonly CalendarChoice[]
  canMoveEvent?: (event: CalendarEvent) => boolean
  readOnly?: boolean
  calendarNames?: ReadonlyMap<string, string>
  canManageCategories?: (calendarId: string) => boolean
  canEditEvent?: (event: CalendarEvent) => boolean
  currentUserId?: string | null
  eventSources?: EventSources
  initialView?: CalendarView
  headerContext?: ReactNode
  tour?: { scope: string }
  headerAccessory?: ReactNode
  menuItems?: readonly CalendarMenuItem[]
  resourceScopes?: ReadonlyMap<string, string>
  currentUserEmail?: string | null
  loadAttendeeCandidates?: AttendeeCandidateLoader
  chat?: ChatAccess
  externalEvents?: readonly CalendarEvent[]
  isHistoryAvailable?: (calendarId: string) => boolean
  canSetVisibility?: (calendarId: string) => boolean
  openEvent?: OpenEventRequest
  openDate?: { date: string; view?: CalendarView }
  onOpenDateDone?: () => void
  onOpenEventDone?: () => void
  tasks?: TaskSetup
}

const NO_NAMES: ReadonlyMap<string, string> = new Map()
const ALWAYS = () => true
const NEVER = () => false
const NO_EXTERNAL_EVENTS: readonly CalendarEvent[] = []
const NO_CHOICES: readonly CalendarChoice[] = []

export function Calendar({
  calendarIds,
  targetCalendarId,
  canCreate: mayCreate = true,
  calendarChoices = NO_CHOICES,
  canMoveEvent = NEVER,
  readOnly: forcedReadOnly = false,
  calendarNames = NO_NAMES,
  canManageCategories = ALWAYS,
  canEditEvent = ALWAYS,
  currentUserId = null,
  eventSources = NO_EVENT_SOURCES,
  initialView,
  headerContext,
  tour,
  headerAccessory,
  menuItems,
  resourceScopes = NO_RESOURCE_SCOPES,
  currentUserEmail = null,
  loadAttendeeCandidates,
  chat,
  externalEvents = NO_EXTERNAL_EVENTS,
  isHistoryAvailable = NEVER,
  canSetVisibility = NEVER,
  openEvent: linkedEvent,
  onOpenEventDone,
  openDate,
  onOpenDateDone,
  tasks,
}: CalendarProps) {
  const i18n = useI18n()
  const { features, readOnly: hostReadOnly = false } = useHost()
  const { invalidate, events: eventRepository } = useStorage()
  const readOnly = forcedReadOnly || hostReadOnly
  const newEventColor = calendarChoices.find(({ id }) => id === targetCalendarId)?.color
  const calendarName = (calendarId: string) => calendarNames.get(calendarId) ?? eventSources.get(calendarId)?.name
  const canCreate = mayCreate && !readOnly
  const now = useNow()
  const today = toISODate(now)
  const {
    view,
    setView,
    anchor,
    range,
    dates,
    definition,
    title,
    subtitle,
    previous,
    next,
    goToToday,
    goToDate,
    show,
  } = useCalendarView(openDate?.view ?? initialView, linkedEvent?.date ?? openDate?.date)
  const { taskSetup, taskRepository, hasTasks, canCreateTasks, hasPlanner, views, markUnsupported } = useCalendarTasks({
    tasks,
    readOnly,
    view,
    setView,
  })
  const tourState = useCalendarTour({ tour, readOnly, canCreateTasks, hasTasks, hasPlanner })
  const showView = useShowView({ views, view, show, goToDate, openDate, onOpenDateDone })
  const usage = useResourceUsage({ views, view, anchor, show, scope: resourceScopes.get(targetCalendarId) ?? null })
  const taskEditor = useTaskEditor()
  const isTaskView = view === 'tasks'
  const eventData = useEvents({
    ...range,
    calendarIds,
    targetCalendarId,
  })
  const { events, error, moveEvent, respond, setReminders } = eventData
  const holidays = useHolidays(range)
  const viewerTimeZone = useViewerTimeZone()
  const allUsageEvents = useResourceUsageEvents(usage.resource, range, viewerTimeZone)
  const usageEvents = useMemo(
    () =>
      view === 'month' ? allUsageEvents.filter((event) => resourceUsageKindOf(event) !== 'closed') : allUsageEvents,
    [view, allUsageEvents],
  )
  const categoryCalendarIds = useMemo(
    () => calendarIds.filter((id) => !isCaldavCalendarId(id) && !isPeerCalendarId(id)),
    [calendarIds],
  )
  const { isAvailable: hasCategories, categories, create: createCategory } = useCategories(categoryCalendarIds)
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>(null)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const activeFilter = hasCategories ? categoryFilter : null
  const { error: actionError, setError: setActionError, attempt } = useActionError()
  const planPreview = usePlanPreview({
    view,
    anchor,
    show,
    showView,
    attempt,
    clearError: () => setActionError(null),
    openTask: taskEditor.openEdit,
  })
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null)
  const [peek, setPeek] = useState<{ occurrence: EventOccurrence; anchor: PopoverAnchor } | null>(null)
  const [quickDraft, setQuickDraft] = useState<{ input: EventInput; anchor: PopoverAnchor } | null>(null)
  const isTimeGrid = view === 'day' || view === 'week'
  const placement = useTaskPlacement({
    taskSetup,
    hasTasks,
    canCreate,
    calendarIds,
    targetCalendarId,
    isTimeGrid,
    isPreviewingPlan: Boolean(planPreview.preview),
    viewerTimeZone,
    attempt,
    createEvent: eventData.createEvent,
    setError: setActionError,
    menuItems,
    calendarLabel: calendarName(targetCalendarId) ?? '',
  })
  const shownPlacement = placement.shown
  const draftEvent = useMemo(
    () =>
      quickDraft
        ? toDraftEvent(
            quickDraft.input,
            targetCalendarId,
            quickDraft.input.title || i18n.m.calendar.quickCreate.untitled,
          )
        : shownPlacement
          ? toDraftEvent(
              toPlacedBlockInput(shownPlacement.task, shownPlacement.period, viewerTimeZone),
              placement.blockCalendarId,
              shownPlacement.task.title,
            )
          : null,
    [quickDraft, shownPlacement, targetCalendarId, placement.blockCalendarId, viewerTimeZone, i18n],
  )
  const { occurrences, draggableByKey, segmentsByDate } = useCalendarOccurrences({
    events: usage.isActive ? usageEvents : events,
    externalEvents: usage.isActive ? NO_EXTERNAL_EVENTS : externalEvents,
    range,
    viewerTimeZone,
    categories,
    filter: usage.isActive ? null : activeFilter,
    planPreview: planPreview.preview,
    draft: draftEvent,
    dragPreview,
    canEditEvent,
  })
  const undo = useUndo(features.undo, attempt)
  const mainRef = useRef<HTMLElement>(null)
  const pointerAnchor = usePointerAnchor(mainRef)
  const editor = useEventEditor({
    occurrences,
    canCreate,
    viewerTimeZone,
    newEventColor,
    invitee: features.attendees ? currentUserEmail : null,
    linkedEvent,
    onLinkedEventDone: onOpenEventDone,
  })
  const shownEditor = editor.shown
  useLiveEvents({
    enabled: features.liveUpdates,
    calendarIds,
    onChange: ({ eventId, version, changedBy }) => {
      if (eventId === null || (changedBy !== null && changedBy === currentUserId)) return
      editor.noteRemoteChange({ eventId, version })
    },
  })

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const editorCalendarId = shownEditor
    ? (shownEditor.calendarId ?? shownEditor.occurrence?.calendarId ?? targetCalendarId)
    : null
  const attendeeCandidates = useAttendeeCandidates(loadAttendeeCandidates, editorCalendarId)
  const { checkOverlaps, checkPlanConflicts, planCalendarIds } = useOverlapChecks({
    eventRepository,
    calendarIds,
    editorCalendarId,
    externalEvents,
    viewerTimeZone,
    currentUserEmail,
    planning: taskSetup?.planning,
  })

  const createNow = () =>
    isTaskView ? taskEditor.openCreate() : editor.openCreate(view === 'day' ? anchor : today, nextFullHour(now))
  const canCreateHere = isTaskView ? canCreateTasks : canCreate

  const isCreatingEvent = shownEditor !== null && !shownEditor.occurrence
  const isCreatingTask = taskEditor.shown !== null && !taskEditor.shown.task

  useEffect(() => {
    if (isCreatingEvent && canCreateTasks) preloadTaskModal()
  }, [isCreatingEvent, canCreateTasks])

  useEffect(() => {
    if (isCreatingTask && canCreate) preloadEventModal()
  }, [isCreatingTask, canCreate])

  const switchToTask = ({ title, date }: { title: string; date: string | null }) => {
    editor.close()
    taskEditor.openCreate({
      title,
      dueDate: date,
      calendarId: editorCalendarId && taskSetup?.access.canCreateIn(editorCalendarId) ? editorCalendarId : undefined,
    })
  }

  const switchToEvent = ({ title, date }: { title: string; date: string | null }) => {
    taskEditor.close()
    editor.openDraft({
      ...createEventInput(date ?? (view === 'day' ? anchor : today), nextFullHour(now), viewerTimeZone, newEventColor),
      title,
    })
  }

  const closeEditor = editor.close

  const print = async () => {
    const [{ buildPrintDocument }, { printDocument }] = await Promise.all([
      import('../utils/print.ts'),
      import('../utils/printDocument.ts'),
    ])
    printDocument(
      buildPrintDocument({
        title,
        subtitle,
        view,
        dates,
        occurrences,
        holidays,
        calendarName,
        language: i18n.locale,
        format: i18n.format,
        texts: { allDay: i18n.m.events.allDay, empty: i18n.m.calendar.print.empty },
      }),
    )
  }

  const { openEdit: openTaskEdit } = taskEditor
  const planningDistribution = usePreferences().preferences.planningDistribution
  const replanTask = useCallback(
    async (taskId: string) => {
      if (!taskSetup || !taskRepository) return
      const open = await taskRepository.list({ calendarIds: taskSetup.calendarIds, completed: false })
      const task = open.find((entry) => entry.id === taskId)
      if (task) openTaskEdit(task, planningDistribution)
    },
    [taskSetup, taskRepository, openTaskEdit, planningDistribution],
  )

  const openSearchResult = (event: CalendarEvent, date: string) => {
    setIsSearchOpen(false)
    const occurrence = expandEvents(
      [event],
      addDaysToISODate(date, -ZONE_SHIFT_DAYS),
      addDaysToISODate(date, ZONE_SHIFT_DAYS),
      viewerTimeZone,
    ).find((candidate) => candidate.occurrenceDate === date)
    goToDate(occurrence?.startDate ?? date)
    if (occurrence) editor.openEdit(occurrence)
  }

  const duplicate = (input: EventInput, adopted = false) =>
    editor.duplicate(
      toDuplicateInput(input),
      adopted ? i18n.m.events.adoptNotice(input.title) : i18n.m.events.duplicateNotice(input.title),
    )

  const actions = useEventActions({
    events: eventData,
    undo,
    attempt,
    setError: setActionError,
    editedOccurrence: shownEditor?.occurrence,
    targetCalendarId,
    viewerTimeZone,
    closeEditor,
    goToDate,
    setDragPreview,
  })

  useEventDrag({
    containerRef: mainRef,
    enabled: canCreate && !planPreview.preview && !usage.isActive && !actions.isDropping,
    occurrences: draggableByKey,
    onPreview: setDragPreview,
    onDrop: actions.drop,
  })

  const openSearch = features.search ? () => setIsSearchOpen(true) : undefined
  const openFilter = hasCategories && !isTaskView ? () => setIsFilterOpen(true) : undefined
  const printView = features.print && !isTaskView ? print : undefined
  const eventAccess = {
    readOnly,
    canCreate,
    supportsMove: moveEvent !== undefined,
    canEditEvent,
    canMoveEvent,
  }
  const shortcuts = useCalendarShortcuts({
    views: usage.views,
    setView,
    canNavigate: !definition.isFixed,
    previous,
    next,
    goToToday,
    occurrences,
    eventAccess,
    closePreview: () => setPeek(null),
    onOpen: editor.openEdit,
    onDuplicate: (occurrence) => duplicate(toOccurrenceInput(occurrence), isExternalEvent(occurrence)),
    onDelete: (occurrence) => void actions.requestDelete(occurrence),
    create: canCreateHere ? createNow : undefined,
    search: openSearch,
    filter: openFilter,
    print: printView,
    refresh: invalidate,
    escape: usage.isActive ? usage.end : planPreview.preview ? planPreview.end : placement.stopPlacing,
    resources: usage.choose,
    planTasks: placement.canPlace ? placement.toggleTray : undefined,
    undo: undo.offer ? () => void undo.run() : undefined,
  })

  useCalendarController({
    view,
    views,
    anchor,
    dates,
    today,
    now,
    viewerTimeZone,
    newEventColor,
    canCreate,
    editor,
    setView,
    goToDate,
    next,
    previous,
    goToToday,
    refresh: invalidate,
  })
  useEventNavigation(mainRef)
  useSwipeNavigation(mainRef, !definition.isFixed && !planPreview.preview, previous, next)

  const selectEvent = (occurrence: EventOccurrence) => {
    if (!isPlanPreviewEvent(occurrence) && !isDraftEvent(occurrence) && !isResourceUsageEvent(occurrence))
      setPeek({ occurrence, anchor: pointerAnchor() })
  }
  const applyUsageSlot = (input: EventInput) => {
    const { pick, resource } = usage
    if (!resource) return
    if (input.allDay && view === 'month' && (!pick || pick.durationMinutes > 0)) return showView('day', input.startDate)
    if (pick) {
      if (input.allDay && pick.durationMinutes > 0) return
      pick.apply(usagePeriodAt(input.startDate, input.allDay ? 0 : timeToMinutes(input.start), pick.durationMinutes))
      return usage.end()
    }
    if (!canCreate) return
    usage.finish()
    editor.openDraft({
      ...input,
      resources: [{ resourceId: resource.id, name: resource.name, icon: resource.type?.icon ?? 'other', status: null }],
    })
  }
  const startCreate = (input: EventInput, isSingleSlot = false) => {
    if (usage.isActive) return applyUsageSlot(input)
    if (!canCreate) return
    if (placement.placing) return placement.placeAt(input, isSingleSlot)
    if (isPeerCalendarId(targetCalendarId)) editor.openDraft(input)
    else setQuickDraft({ input, anchor: pointerAnchor() })
  }
  const saveQuickDraft = (input: EventInput) => attempt(() => eventData.createEvent(input, targetCalendarId))
  const usageMenuItems = usage.choose
    ? insertBefore(
        placement.menuItems ?? [],
        {
          key: 'resourceUsage',
          group: placement.menuItems?.find((item) => item.group)?.group,
          label: i18n.m.resources.usage.menu,
          icon: <ResourceIcon name="room" size={18} />,
          shortcut: features.shortcuts ? 'O' : undefined,
          onSelect: usage.choose,
        },
        'resources',
      )
    : placement.menuItems
  const slotLabel = usage.isActive
    ? usage.pick
      ? i18n.m.resources.usage.slotPick
      : i18n.m.resources.usage.slotBook
    : null
  const canCreateInView = (canCreate || usage.pick !== null) && !planPreview.preview

  const ViewComponent = VIEW_COMPONENTS[view]

  return (
    <HolidaysContext value={holidays}>
      <SlotLabelContext value={slotLabel}>
        <ChatProvider access={chat} calendarIds={calendarIds}>
          <EventSourcesContext value={eventSources}>
            <CurrentUserEmailContext value={currentUserEmail}>
              <DraggingEventContext value={dragPreview?.occurrenceKey ?? null}>
                <CalendarHeader
                  view={view}
                  views={usage.views}
                  title={title}
                  subtitle={subtitle}
                  onViewChange={setView}
                  navigation={
                    definition.isFixed ? undefined : { onPrevious: previous, onNext: next, onToday: goToToday }
                  }
                  onSearch={openSearch}
                  onPrint={printView}
                  onFilter={usage.isActive ? undefined : openFilter}
                  isFiltered={activeFilter !== null}
                  onCreate={canCreateInView && !isTaskView ? createNow : undefined}
                  context={headerContext}
                  jump={
                    definition.isFixed
                      ? undefined
                      : { anchor, today, range: { from: dates[0], to: dates[dates.length - 1] }, onSelect: goToDate }
                  }
                  accessory={
                    planPreview.preview ? (
                      <TaskPlanPreviewActions
                        isSaving={planPreview.isSaving}
                        onSave={() => void planPreview.save()}
                        onCancel={planPreview.end}
                      />
                    ) : (
                      headerAccessory
                    )
                  }
                  menuItems={usageMenuItems}
                  onShortcuts={shortcuts.openHelp}
                  onTour={tourState.isAvailable ? tourState.restart : undefined}
                />

                {placement.pendingPlacement && (
                  <TaskDeadlineConfirm
                    placement={placement.pendingPlacement}
                    onConfirm={placement.confirmPending}
                    onClose={placement.cancelPending}
                  />
                )}

                {planPreview.preview && (
                  <TaskPlanPreviewBar
                    preview={planPreview.preview}
                    isSaving={planPreview.isSaving}
                    onBack={planPreview.back}
                  />
                )}
                {usage.resource && (
                  <LazyResourceUsageBar
                    resources={usage.resources}
                    resource={usage.resource}
                    isPicking={usage.pick !== null}
                    onSelect={(resourceId) => usage.start(resourceId)}
                    onClose={usage.end}
                  />
                )}
                <ErrorMessage message={error} className="textCenter" />
                <ErrorMessage message={actionError} className="textCenter" />

                <TasksProvider
                  setup={taskSetup}
                  range={range}
                  today={today}
                  categories={hasCategories ? categories : undefined}
                  onCreateCategory={hasCategories && !readOnly ? createCategory : undefined}
                  includeList={isTaskView || placement.showTray}
                  editor={taskEditor}
                  onSwitchToEvent={canCreate ? switchToEvent : undefined}
                  onPlanPreview={views.includes('week') || views.includes('day') ? planPreview.start : undefined}
                  onUnsupported={markUnsupported}
                  onError={setActionError}
                >
                  {placement.showTray && (
                    <Suspense fallback={null}>
                      <CalendarTaskTray
                        scrollerRef={mainRef}
                        blockCalendarIds={placement.blockCalendarIds}
                        placing={placement.placing?.task ?? null}
                        isSaving={placement.isPlacing}
                        isPaused={placement.pendingPlacement !== null}
                        onPick={placement.pick}
                        onPreview={placement.previewDrop}
                        onDrop={placement.drop}
                        onCancelDrag={placement.cancelDrag}
                        onClose={placement.toggleTray}
                      />
                    </Suspense>
                  )}
                  <main
                    ref={mainRef}
                    className="main scrollArea"
                    data-view={view}
                    data-placing={placement.placing ? 'task' : undefined}
                    aria-busy={actions.isDropping || undefined}
                  >
                    <Suspense fallback={null}>
                      <ViewComponent
                        anchor={anchor}
                        dates={dates}
                        today={today}
                        currentMinutes={now.getHours() * MINUTES_PER_HOUR + now.getMinutes()}
                        segmentsByDate={segmentsByDate}
                        canCreate={canCreateInView}
                        onCreate={(date, hour) =>
                          startCreate(createEventInput(date, hour, viewerTimeZone, newEventColor), true)
                        }
                        onCreateRange={({ first, last }) =>
                          startCreate(
                            createEventInputForSlots(first, last, viewerTimeZone, newEventColor),
                            first.date === last.date && first.hour === last.hour,
                          )
                        }
                        onCreateAllDay={(date) => startCreate(createAllDayEventInput(date, date, newEventColor))}
                        onEventSelect={selectEvent}
                        onShowDay={(date) => showView('day', date)}
                        onShowMonth={(date) => showView('month', date)}
                      />
                    </Suspense>
                  </main>
                </TasksProvider>

                {peek && (
                  <CalendarEventPeek
                    occurrence={peek.occurrence}
                    anchor={peek.anchor}
                    {...eventAccess}
                    onRespond={respond}
                    onOpen={() => {
                      setPeek(null)
                      editor.openEdit(peek.occurrence)
                    }}
                    onDuplicate={() => {
                      setPeek(null)
                      duplicate(toOccurrenceInput(peek.occurrence), isExternalEvent(peek.occurrence))
                    }}
                    onDelete={() => {
                      setPeek(null)
                      void actions.requestDelete(peek.occurrence)
                    }}
                    onClose={() => setPeek(null)}
                  />
                )}

                {quickDraft && (
                  <QuickCreate
                    draft={quickDraft.input}
                    anchor={quickDraft.anchor}
                    calendarName={calendarIds.length > 1 ? calendarName(targetCalendarId) : undefined}
                    onTitleChange={(title) =>
                      setQuickDraft((current) => current && { ...current, input: { ...current.input, title } })
                    }
                    onApplyTemplate={(template) =>
                      setQuickDraft(
                        (current) =>
                          current && { ...current, input: applyEventTemplate(current.input, template.content) },
                      )
                    }
                    onSave={(title) => saveQuickDraft({ ...quickDraft.input, title })}
                    onMore={(title) => {
                      setQuickDraft(null)
                      editor.openDraft({ ...quickDraft.input, title })
                    }}
                    onClose={() => setQuickDraft(null)}
                  />
                )}

                {shownEditor && editorCalendarId && (
                  <CalendarEventEditor
                    key={shownEditor.occurrence?.occurrenceKey ?? 'new'}
                    editor={editor}
                    shown={shownEditor}
                    calendarId={editorCalendarId}
                    readOnly={readOnly}
                    canCreate={canCreate}
                    supportsMove={moveEvent !== undefined}
                    canEditEvent={canEditEvent}
                    canMoveEvent={canMoveEvent}
                    calendarChoices={calendarChoices}
                    calendarNames={calendarNames}
                    eventSources={eventSources}
                    categories={categories}
                    hasCategories={hasCategories}
                    canManageCategories={canManageCategories}
                    createCategory={createCategory}
                    checkOverlaps={checkOverlaps}
                    planConflicts={{
                      calendarIds: planCalendarIds,
                      check: checkPlanConflicts,
                      onReplan: (taskId) => void replanTask(taskId),
                    }}
                    attendeeCandidates={attendeeCandidates}
                    currentUserEmail={currentUserEmail}
                    respond={respond}
                    setReminders={setReminders}
                    canSetVisibility={canSetVisibility}
                    isHistoryAvailable={isHistoryAvailable}
                    chat={chat}
                    onSwitchToTask={canCreateTasks ? switchToTask : undefined}
                    onSave={(...args) => actions.save(editorCalendarId, ...args)}
                    onDelete={actions.requestDelete}
                    onDuplicate={duplicate}
                    resourceScopes={resourceScopes}
                    hidden={usage.pick !== null}
                    onShowResourceUsage={usage.canShow ? usage.start : undefined}
                  />
                )}

                {usage.isChoosing && (
                  <LazyResourceUsageChooser
                    resources={usage.choices}
                    onSelect={(resourceId) => usage.start(resourceId)}
                    onClose={usage.closeChooser}
                  />
                )}

                {isFilterOpen && (
                  <CategoryFilterModal
                    categories={categories}
                    calendarNames={calendarNames}
                    value={activeFilter}
                    onChange={setCategoryFilter}
                    onClose={() => setIsFilterOpen(false)}
                  />
                )}

                {shortcuts.help && features.shortcuts && (
                  <Suspense fallback={null}>
                    <ShortcutHelp
                      views={views}
                      canNavigate={!definition.isFixed}
                      canCreate={canCreateHere}
                      hasSearch={features.search}
                      hasUndo={features.undo}
                      hasFilter={hasCategories && !isTaskView}
                      hasPrint={features.print && !isTaskView}
                      canSwitchCalendar={shortcuts.help.canSwitchCalendar}
                      hasDuplicate={features.duplicate && canCreate}
                      canPlanTasks={placement.canPlace}
                      hasResources={usage.isAvailable}
                      onClose={shortcuts.closeHelp}
                    />
                  </Suspense>
                )}

                {tourState.start && (
                  <Suspense fallback={null}>
                    <OnboardingTour
                      options={tourState.options}
                      focusOnStart={tourState.start === 'manual'}
                      onClose={tourState.close}
                    />
                  </Suspense>
                )}

                {isSearchOpen && features.search && (
                  <Suspense fallback={null}>
                    <EventSearchModal
                      calendarIds={calendarIds}
                      today={today}
                      onSelect={openSearchResult}
                      onClose={() => setIsSearchOpen(false)}
                    />
                  </Suspense>
                )}

                {actions.pendingDrop && (
                  <RecurrenceScopeModal
                    options={actions.pendingDrop.options}
                    onSelect={(scope) => {
                      const { occurrence, period } = actions.pendingDrop!
                      void actions.saveDrop(occurrence, period, scope)
                    }}
                    onClose={actions.cancelDrop}
                  />
                )}

                {actions.eventToDelete && (
                  <DeleteEventModal
                    occurrence={actions.eventToDelete}
                    onConfirm={(scope) => actions.removeEvent(actions.eventToDelete!, scope)}
                    onClose={actions.cancelDelete}
                    movesToTrash={features.trash && Boolean(eventRepository.restore)}
                  />
                )}
                {undo.offer && (
                  <UndoNotice
                    key={undo.offer.id}
                    message={undo.offer.message}
                    onUndo={() => void undo.run()}
                    onDismiss={undo.dismiss}
                  />
                )}
              </DraggingEventContext>
            </CurrentUserEmailContext>
          </EventSourcesContext>
        </ChatProvider>
      </SlotLabelContext>
    </HolidaysContext>
  )
}
