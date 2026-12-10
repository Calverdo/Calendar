import { useState } from 'react'
import { useHost } from '../../../context/HostContext.ts'
import { useRootElement } from '../../../context/RootElementContext.ts'
import type { CalendarEvent, EventOccurrence } from '../../../domain/event.ts'
import { useKeyboardShortcuts } from '../../../hooks/useKeyboardShortcuts.ts'
import { isPlanPreviewEvent } from '../../tasks/index.ts'
import { VIEW_SHORTCUTS } from '../constants/views.ts'
import type { CalendarView } from '../types/view.ts'
import { isDraftEvent } from '../utils/draftEvent.ts'
import { getEventActions } from '../utils/editorAccess.ts'

const NO_SHORTCUTS = {}

type Action = (() => void) | undefined

type UseCalendarShortcutsOptions = {
  views: readonly CalendarView[]
  setView: (view: CalendarView) => void
  canNavigate: boolean
  previous: () => void
  next: () => void
  goToToday: () => void
  occurrences: readonly EventOccurrence[]
  eventAccess: {
    readOnly: boolean
    canCreate: boolean
    supportsMove: boolean
    canEditEvent: (event: CalendarEvent) => boolean
    canMoveEvent: (event: CalendarEvent) => boolean
  }
  closePreview: () => void
  onOpen: (occurrence: EventOccurrence) => void
  onDuplicate: (occurrence: EventOccurrence) => void
  onDelete: (occurrence: EventOccurrence) => void
  create: Action
  search: Action
  filter: Action
  print: Action
  refresh: () => void
  escape: Action
  planTasks: Action
  undo: Action
}

export function useCalendarShortcuts({
  views,
  setView,
  canNavigate,
  previous,
  next,
  goToToday,
  occurrences,
  eventAccess,
  closePreview,
  onOpen,
  onDuplicate,
  onDelete,
  create,
  search,
  filter,
  print,
  refresh,
  escape,
  planTasks,
  undo,
}: UseCalendarShortcutsOptions) {
  const { features } = useHost()
  const rootElement = useRootElement()
  const [help, setHelp] = useState<{ canSwitchCalendar: boolean } | null>(null)
  const openHelp = () => setHelp({ canSwitchCalendar: rootElement.querySelector('.activeCalendarButton') !== null })

  const selectView = (wanted: CalendarView) => (views.includes(wanted) ? () => setView(wanted) : undefined)
  const clickControl = (selector: string) => () => {
    const control = rootElement.querySelector<HTMLElement>(selector)
    if (!control) return false
    control.click()
  }
  const focusedOccurrence = () => {
    const active = (rootElement.getRootNode() as Document | ShadowRoot).activeElement
    const key =
      active instanceof HTMLElement ? active.closest<HTMLElement>('[data-event-target]')?.dataset.eventTarget : null
    const occurrence = key ? occurrences.find((candidate) => candidate.occurrenceKey === key) : undefined
    return occurrence && !isPlanPreviewEvent(occurrence) && !isDraftEvent(occurrence) ? occurrence : null
  }
  const onFocusedEvent = (kind: 'open' | 'duplicate' | 'remove') => () => {
    const occurrence = focusedOccurrence()
    if (!occurrence) return false
    const allowed = getEventActions({ occurrence, ...eventAccess, canDuplicate: features.duplicate })
    closePreview()
    if (kind === 'open') onOpen(occurrence)
    else if (kind === 'duplicate' && (allowed.canDuplicate || allowed.canAdopt)) onDuplicate(occurrence)
    else if (kind === 'remove' && allowed.canDelete) onDelete(occurrence)
    else return false
  }
  const viewNumbers = Object.fromEntries(
    views.slice(0, 9).map((name, index) => [String(index + 1), () => setView(name)]),
  )

  useKeyboardShortcuts(
    features.shortcuts
      ? {
          ...viewNumbers,
          ArrowLeft: canNavigate ? previous : undefined,
          ArrowRight: canNavigate ? next : undefined,
          t: canNavigate ? goToToday : undefined,
          g: canNavigate ? clickControl('.headerTitleButton') : undefined,
          s: clickControl('.activeCalendarButton'),
          '/': search,
          'mod+k': search,
          n: create,
          f: filter,
          'mod+p': print,
          r: refresh,
          e: onFocusedEvent('open'),
          'mod+d': onFocusedEvent('duplicate'),
          Delete: onFocusedEvent('remove'),
          Backspace: onFocusedEvent('remove'),
          Escape: escape,
          p: planTasks,
          [VIEW_SHORTCUTS.day]: selectView('day'),
          [VIEW_SHORTCUTS.week]: selectView('week'),
          [VIEW_SHORTCUTS.month]: selectView('month'),
          [VIEW_SHORTCUTS.year]: selectView('year'),
          j: selectView('year'),
          [VIEW_SHORTCUTS.agenda]: selectView('agenda'),
          [VIEW_SHORTCUTS.tasks]: selectView('tasks'),
          [VIEW_SHORTCUTS.resources]: selectView('resources'),
          'mod+z': undo,
          '?': openHelp,
        }
      : NO_SHORTCUTS,
  )

  return { help, openHelp: features.shortcuts ? openHelp : undefined, closeHelp: () => setHelp(null) }
}
