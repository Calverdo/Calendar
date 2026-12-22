import { useRef, useState, type ReactNode, type SubmitEventHandler } from 'react'
import { useFeatures } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import { SegmentedControl } from '../../../components/SegmentedControl.tsx'
import { Button } from '../../../components/Button.tsx'
import { Form } from '../../../components/Form.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { Modal } from '../../../components/Modal.tsx'
import { Tabs, type TabDefinition } from '../../../components/Tabs.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { isISODate, isTime } from '../../../utils/date.ts'
import {
  ALL_DAY_TIME,
  changesOnlyReminders,
  hasValidationErrors,
  normalizeEventInput,
  validateEventInput,
  type EditScope,
  type EventColor,
  type EventInput,
  type EventOccurrence,
} from '../../../domain/event.ts'
import { adaptRecurrenceToStart } from '../../../domain/recurrence.ts'
import type { EventModalMode, EventTab } from '../types/eventModal.ts'
import { useEventForm } from '../hooks/useEventForm.ts'
import { hasTabErrors, isValidPeriod, LIVE_TABS, periodMinutes } from '../utils/eventForm.ts'
import { EventDetailsFields } from './EventDetailsFields.tsx'
import type { MeetingOptions } from './MeetingField.tsx'
import { useResourceBusy, type ResourceUsagePick } from '../../resources/index.ts'
import { EventGeneralFields } from './EventGeneralFields.tsx'
import { EventSaveConflict } from './EventSaveConflict.tsx'
import { getScopeOptions } from '../utils/scopeOptions.ts'
import { ColorPicker } from './ColorPicker.tsx'
import { RecurrenceFields } from './RecurrenceFields.tsx'
import { RecurrenceScopeModal } from './RecurrenceScopeModal.tsx'
import { AttendeesField, type AttendeeCandidate } from './AttendeesField.tsx'
import { OwnResponse, type EventAnswer } from './OwnResponse.tsx'
import { ReminderField } from './ReminderField.tsx'
import type { Category } from '../../../domain/category.ts'
import type { EventResourceBooking } from '../../../domain/resource.ts'
import { isEventChanged } from '../utils/conflict.ts'
import type { SaveOptions } from '../hooks/useEvents.ts'
import { AttachmentsField, useAttachmentRepository } from '../../attachments/index.ts'
import { CategoryField } from '../../categories/index.ts'
import { ChatPanel, useUnreadCount, type ChatKey } from '../../chat/index.ts'
import { HistoryPanel } from './HistoryPanel.tsx'
import { type OverlapCheck } from './OverlapNotice.tsx'
import { REPLAN_SUBMITTER, type PlanConflictCheck } from './PlanConflictNotice.tsx'
import { compact } from '../../../utils/list.ts'
import { RequestDecision, type RequestDecisionOptions } from './RequestDecision.tsx'
import { FindTimeModal, useFreeBusyRepository, type FoundTime } from '../../freebusy/index.ts'
import { convertWallTime, toInstant } from '../../../utils/timeZone.ts'
import {
  applyEventTemplate,
  SaveTemplateButton,
  TemplateChips,
  toEventTemplateContent,
  type EventTemplate,
} from '../../templates/index.ts'

const NO_CATEGORIES: readonly Category[] = []

const NO_CHAT: ChatKey = { eventId: '', occurrenceDate: null }

export type AttendeeOptions = {
  candidates: readonly AttendeeCandidate[]
  ownEmail: string | null
  onRespond?: (status: EventAnswer) => Promise<void>
}

export type CalendarChoice = { id: string; name: string; color?: EventColor }

export type CalendarFieldOptions = {
  value: string
  options: readonly CalendarChoice[]
  onChange: (calendarId: string) => void
}

type EventModalProps = {
  initialValue: EventInput
  calendarField?: CalendarFieldOptions
  attendeeOptions?: AttendeeOptions
  occurrence?: EventOccurrence | null
  notice?: string
  onSave: (input: EventInput, scope: EditScope, attachments: readonly File[], options?: SaveOptions) => Promise<void>
  onReload?: () => void
  remoteChange?: 'updated' | 'deleted' | null
  onDelete?: () => void | Promise<void>
  onDuplicate?: (input: EventInput) => void
  onAdopt?: (input: EventInput) => void
  onRemindersChange?: (reminders: number[]) => Promise<void>
  chat?: { key: ChatKey; calendarId: string }
  history?: { eventId: string; calendarNames: ReadonlyMap<string, string> }
  showAttachments?: boolean
  initialTab?: EventTab
  categories?: readonly Category[]
  onCreateCategory?: (name: string) => Promise<Category>
  readOnly?: boolean
  canEditAttachments?: boolean
  checkOverlaps?: OverlapCheck
  planConflicts?: { check: PlanConflictCheck; onReplan: (taskId: string) => void }
  requestTo?: string
  showVisibility?: boolean
  meetings?: MeetingOptions
  bookResources?: boolean
  resourceScope?: string | null
  hidden?: boolean
  onShowResourceUsage?: (resourceId: string, pick: ResourceUsagePick) => void
  decision?: RequestDecisionOptions
  onSwitchToTask?: (draft: { title: string; date: string | null }) => void
  onClose: () => void
}

type PendingSave = {
  input: EventInput
  options: EditScope[]
}

export function EventModal({
  initialValue,
  calendarField,
  attendeeOptions,
  occurrence = null,
  notice,
  onSave,
  onReload,
  remoteChange = null,
  onDelete,
  onDuplicate,
  onAdopt,
  onRemindersChange,
  chat,
  history,
  showAttachments = true,
  initialTab = 'general',
  categories = NO_CATEGORIES,
  onCreateCategory,
  readOnly = false,
  canEditAttachments = !readOnly,
  checkOverlaps,
  planConflicts,
  requestTo,
  showVisibility = false,
  meetings,
  bookResources = false,
  resourceScope = null,
  hidden = false,
  onShowResourceUsage,
  decision,
  onSwitchToTask,
  onClose,
}: EventModalProps) {
  const i18n = useI18n()
  const { m } = i18n
  const features = useFeatures()
  const viewerTimeZone = useViewerTimeZone()
  const mode: EventModalMode = occurrence ? 'edit' : 'create'
  const isRequest = requestTo !== undefined
  const isMoving = occurrence !== null && calendarField !== undefined && calendarField.value !== occurrence.calendarId
  const { values, errors, setErrors, update, setField, setAllDay, changeStartDate, changeStartTime, setRecurrence } =
    useEventForm(initialValue)
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null)
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const attachmentRepository = useAttachmentRepository()
  const [activeTab, setActiveTab] = useState<EventTab>(chat || initialTab !== 'chat' ? initialTab : 'general')
  const unreadChat = useUnreadCount(chat?.key ?? NO_CHAT)
  const [conflict, setConflict] = useState<{ input: EventInput; scope: EditScope } | null>(null)
  const replanRef = useRef<string | null>(null)
  const {
    run: save,
    isPending,
    error: submitError,
  } = useAsyncAction(async (input: EventInput, scope: EditScope, options: SaveOptions = {}) => {
    setConflict(null)
    const replanTaskId = replanRef.current
    try {
      if (occurrence && !isMoving && onRemindersChange && changesOnlyReminders(initialValue, input))
        await onRemindersChange(input.reminders)
      else await onSave(input, scope, pendingFiles, options)
      if (replanTaskId) planConflicts?.onReplan(replanTaskId)
    } catch (error) {
      if (!isEventChanged(error)) throw error
      setConflict({ input, scope })
    }
  })
  const { run: remove, isPending: isDeleting, error: deleteError } = useAsyncAction(async () => onDelete?.())
  const ownAttendance = values.attendees.find(({ email }) => email === attendeeOptions?.ownEmail?.toLowerCase())
  const respond = occurrence ? attendeeOptions?.onRespond : undefined
  const hasOwnReminders = readOnly && features.reminders && onRemindersChange !== undefined
  const freeBusy = useFreeBusyRepository()
  const [isFindingTime, setFindingTime] = useState(false)
  const [savedTemplate, setSavedTemplate] = useState<string | null>(null)
  const canUseTemplates = !readOnly && !isRequest

  const eventTimeZone = values.timeZone ?? viewerTimeZone
  const startsAt =
    isISODate(values.startDate) && (values.allDay || isTime(values.start))
      ? toInstant({ date: values.startDate, time: values.allDay ? ALL_DAY_TIME : values.start }, eventTimeZone)
      : null
  const resourceBusy = useResourceBusy(bookResources ? (values.resources ?? []) : [], occurrence?.id ?? null)
  const canFindTime =
    freeBusy !== undefined &&
    attendeeOptions !== undefined &&
    !isRequest &&
    !readOnly &&
    !values.allDay &&
    (values.attendees.length > 0 || resourceBusy !== null) &&
    isValidPeriod(values)

  const applyFoundTime = (found: FoundTime) => {
    const first = convertWallTime({ date: found.startDate, time: found.start }, viewerTimeZone, eventTimeZone)
    const last = convertWallTime({ date: found.endDate, time: found.end }, viewerTimeZone, eventTimeZone)
    update(
      {
        startDate: first.date,
        start: first.time,
        endDate: last.date,
        end: last.time,
        recurrence: adaptRecurrenceToStart(values.recurrence, values.startDate, first.date),
      },
      ['startDate', 'start', 'endDate', 'end'],
    )
    setFindingTime(false)
    setActiveTab('general')
  }

  const showResourceUsage =
    onShowResourceUsage && !readOnly && resourceScope
      ? (booking: EventResourceBooking) =>
          onShowResourceUsage(booking.resourceId, {
            scope: resourceScope,
            date: values.startDate,
            durationMinutes: values.allDay || !isValidPeriod(values) ? 0 : periodMinutes(values, eventTimeZone),
            apply: (period) => {
              if (values.allDay) changeStartDate(period.startDate)
              else applyFoundTime(period)
              const chosen = values.resources ?? []
              if (!chosen.some(({ resourceId }) => resourceId === booking.resourceId))
                setField('resources', [...chosen, booking])
              setActiveTab('details')
            },
          })
      : undefined

  const findTimeButton = canFindTime && (
    <Button variant="outline" onClick={() => setFindingTime(true)}>
      {m.events.findTime.open}
    </Button>
  )

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (readOnly) {
      if (hasOwnReminders && changesOnlyReminders(initialValue, values)) void save(values, 'all')
      return
    }
    const submitter = event.nativeEvent.submitter
    replanRef.current =
      submitter instanceof HTMLButtonElement && submitter.name === REPLAN_SUBMITTER ? submitter.value : null
    const input = normalizeEventInput(values)
    const nextErrors = validateEventInput(input, m)
    setErrors(nextErrors)
    if (hasValidationErrors(nextErrors)) {
      const invalidTab = tabs.find(({ value }) => hasTabErrors(nextErrors, value))
      if (invalidTab && !hasTabErrors(nextErrors, activeTab)) setActiveTab(invalidTab.value)
      return
    }

    const options = getScopeOptions(occurrence, input.recurrence)
    if (isMoving) void save(input, 'all')
    else if (occurrence && onRemindersChange && changesOnlyReminders(initialValue, input)) void save(input, 'all')
    else if (options.length > 1) setPendingSave({ input, options })
    else void save(input, options[0])
  }

  const handleScopeSelect = (scope: EditScope) => {
    if (!pendingSave) return
    setPendingSave(null)
    void save(pendingSave.input, scope)
  }

  const tabDefinitions = compact<TabDefinition<EventTab> & { before?: ReactNode; after?: ReactNode }>([
    {
      value: 'general',
      label: m.events.tabs.general,
      content: (
        <EventGeneralFields
          values={values}
          errors={errors}
          occurrence={occurrence}
          calendarField={calendarField}
          readOnly={readOnly}
          isRequest={isRequest}
          isMoving={isMoving}
          isPending={isPending}
          showVisibility={showVisibility}
          checkOverlaps={checkOverlaps}
          planConflicts={planConflicts}
          findTime={findTimeButton}
          setField={setField}
          setAllDay={setAllDay}
          changeStartDate={changeStartDate}
          changeStartTime={changeStartTime}
        />
      ),
      after: hasOwnReminders && (
        <ReminderField value={values.reminders} onChange={(reminders) => setField('reminders', reminders)} />
      ),
    },
    !isRequest && {
      value: 'appearance',
      label: m.events.tabs.appearance,
      content: (
        <>
          <ColorPicker value={values.color} onChange={(color) => setField('color', color)} />
          <CategoryField
            categories={categories}
            value={values.categoryIds}
            builtin={values.builtinCategories ?? []}
            onChange={(categoryIds) => setField('categoryIds', categoryIds)}
            onBuiltinChange={(builtinCategories) => setField('builtinCategories', builtinCategories)}
            onCreate={readOnly ? undefined : onCreateCategory}
          />
        </>
      ),
    },
    features.recurrence &&
      !isRequest && {
        value: 'recurrence',
        label: m.events.tabs.recurrence,
        content: (
          <RecurrenceFields
            value={values.recurrence}
            startDate={values.startDate}
            errors={errors.recurrence ?? {}}
            onChange={setRecurrence}
          />
        ),
      },
    attendeeOptions &&
      !isRequest &&
      (attendeeOptions.candidates.length > 0 || values.attendees.length > 0) && {
        value: 'attendees',
        label: m.calendars.settings.withCount(m.events.tabs.attendees, values.attendees.length),
        before: ownAttendance && respond && (
          <OwnResponse
            status={ownAttendance.status}
            onRespond={async (status) => {
              await respond(status)
              setField(
                'attendees',
                values.attendees.map((attendee) => (attendee === ownAttendance ? { ...attendee, status } : attendee)),
              )
            }}
          />
        ),
        content: (
          <>
            <AttendeesField
              attendees={values.attendees}
              candidates={attendeeOptions.candidates}
              startsAt={startsAt}
              onChange={(attendees) => setField('attendees', attendees)}
            />
            {findTimeButton}
          </>
        ),
      },
    {
      value: 'details',
      label: m.events.tabs.details,
      content: (
        <EventDetailsFields
          values={values}
          errors={errors}
          isRequest={isRequest}
          meeting={meetings && { ...meetings, saved: occurrence?.meeting ?? null }}
          resources={
            bookResources
              ? {
                  saved: occurrence?.resources ?? [],
                  excludeEventId: occurrence?.id ?? null,
                  scope: resourceScope,
                  onShowUsage: showResourceUsage,
                }
              : undefined
          }
          setField={setField}
        />
      ),
      after: attachmentRepository && showAttachments && !isRequest && (
        <AttachmentsField
          eventId={occurrence?.id ?? null}
          canEdit={canEditAttachments}
          pending={pendingFiles}
          onPendingChange={setPendingFiles}
        />
      ),
    },
    chat && {
      value: 'chat',
      label: m.calendars.settings.withCount(m.events.chat.tab, unreadChat),
      content: <ChatPanel chatKey={chat.key} calendarId={chat.calendarId} isActive={activeTab === 'chat'} />,
    },
    history && {
      value: 'history',
      label: m.events.history.tab,
      content: (
        <HistoryPanel
          eventId={history.eventId}
          calendarNames={history.calendarNames}
          isActive={activeTab === 'history'}
        />
      ),
    },
  ])
  const tabs = tabDefinitions.map(({ before, after, ...tab }) => ({
    ...tab,
    content: (
      <>
        {before}
        {readOnly && !LIVE_TABS.includes(tab.value) ? (
          <fieldset className="readOnlyFields" disabled>
            {tab.content}
          </fieldset>
        ) : (
          tab.content
        )}
        {after}
      </>
    ),
    invalid: hasTabErrors(errors, tab.value),
  }))

  return (
    <>
      <Modal
        title={
          isRequest
            ? mode === 'create'
              ? m.peers.requestTitle
              : m.peers.editRequestTitle
            : readOnly
              ? m.events.viewTitle
              : mode === 'create'
                ? m.events.createTitle
                : m.events.editTitle
        }
        hidden={hidden}
        onClose={onClose}
      >
        <Form className="eventForm" onSubmit={handleSubmit}>
          {mode === 'create' && onSwitchToTask && (
            <SegmentedControl
              label={m.tasks.kind.label}
              value="event"
              options={[
                { value: 'event', label: m.tasks.kind.event },
                { value: 'task', label: m.tasks.kind.task },
              ]}
              onChange={(kind) => {
                if (kind === 'task')
                  onSwitchToTask({
                    title: values.title.trim(),
                    date: isISODate(values.startDate) ? values.startDate : null,
                  })
              }}
            />
          )}
          {mode === 'create' && canUseTemplates && (
            <TemplateChips<EventTemplate>
              kind="event"
              onApply={(template) =>
                update(applyEventTemplate(values, template.content), ['title', 'startDate', 'start', 'endDate', 'end'])
              }
            />
          )}
          {notice && <p className="formHint eventNotice">{notice}</p>}
          {decision && <RequestDecision {...decision} />}
          <Tabs label={m.events.tabsLabel} tabs={tabs} value={activeTab} stable onChange={setActiveTab} />

          <ActionFeedback
            error={submitError ?? deleteError}
            success={savedTemplate !== null && m.templates.saved(savedTemplate)}
          />
          <EventSaveConflict
            remoteChange={remoteChange}
            hasConflict={conflict !== null}
            isPending={isPending}
            onOverwrite={() => conflict && void save(conflict.input, conflict.scope, { force: true })}
            onReload={onReload}
          />

          <div className="modalActions">
            {(!readOnly || (hasOwnReminders && changesOnlyReminders(initialValue, values))) && (
              <Button type="submit" isPending={isPending} pendingLabel={m.common.saving}>
                {isRequest && mode === 'create' ? m.peers.sendRequest : m.common.save}
              </Button>
            )}
            {onDelete && (!readOnly || isRequest) && (
              <Button variant="danger" disabled={isPending} isPending={isDeleting} onClick={() => void remove()}>
                {isRequest ? m.peers.withdraw : m.common.delete}
              </Button>
            )}
            {onAdopt && (
              <Button variant="outline" onClick={() => onAdopt(values)}>
                {m.events.adopt}
              </Button>
            )}
            {onDuplicate && !readOnly && !isRequest && (
              <Button variant="outline" disabled={isPending || isDeleting} onClick={() => onDuplicate(values)}>
                {m.events.duplicate}
              </Button>
            )}
            {canUseTemplates && (
              <SaveTemplateButton
                defaultName={values.title.trim()}
                disabled={isPending || isDeleting}
                toTemplate={(name) => ({
                  kind: 'event',
                  name,
                  content: toEventTemplateContent(normalizeEventInput(values)),
                })}
                onSaved={setSavedTemplate}
              />
            )}
            <Button variant="secondary" onClick={onClose}>
              {readOnly ? m.common.close : m.common.cancel}
            </Button>
          </div>
        </Form>
      </Modal>

      {isFindingTime && canFindTime && (
        <FindTimeModal
          people={values.attendees}
          ownEmail={attendeeOptions.ownEmail}
          initialDate={values.startDate}
          durationMinutes={periodMinutes(values, eventTimeZone)}
          excludeEventId={occurrence && !occurrence.recurrence ? occurrence.id : undefined}
          extra={resourceBusy ?? undefined}
          onPick={applyFoundTime}
          onClose={() => setFindingTime(false)}
        />
      )}

      {pendingSave && (
        <RecurrenceScopeModal
          options={pendingSave.options}
          onSelect={handleScopeSelect}
          onClose={() => setPendingSave(null)}
        />
      )}
    </>
  )
}
