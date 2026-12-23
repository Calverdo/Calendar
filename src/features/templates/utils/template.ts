import { parseBuiltinCategories } from '../../../domain/category.ts'
import {
  ALL_DAY_TIME,
  EVENT_VISIBILITIES,
  isEventColor,
  parseReminders,
  type EventInput,
} from '../../../domain/event.ts'
import {
  EVENT_DESCRIPTION_MAX_LENGTH,
  EVENT_LOCATION_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
} from '../../../domain/eventLimits.ts'
import { addDaysToISODate, daysBetween, MINUTES_PER_DAY, minutesToTime, timeToMinutes } from '../../../utils/date.ts'
import { isOneOf } from '../../../utils/object.ts'
import { filledTextOrNull, isRecord, parseList, textOrEmpty } from '../../../utils/parse.ts'
import type { TaskInput, TaskPriority } from '../../tasks/index.ts'
import {
  TEMPLATE_KINDS,
  type EventTemplateContent,
  type TaskTemplateContent,
  type Template,
  type TemplateKind,
} from '../types/template.ts'

export const MAX_TEMPLATES = 50
export const TEMPLATE_NAME_MAX_LENGTH = 60
export const MIN_TEMPLATE_DURATION = 5
export const MAX_TEMPLATE_DURATION = MINUTES_PER_DAY
export const MAX_DUE_IN_DAYS = 365
const TASK_TITLE_MAX_LENGTH = 200
const TASK_NOTES_MAX_LENGTH = 2000
const MAX_ESTIMATE = 5999
const MAX_CHECKLIST = 50
const MAX_CHECKLIST_TITLE = 200
const DEFAULT_START = '09:00'
const DEFAULT_DURATION = 60
const PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const satisfies readonly TaskPriority[]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const isIntegerBetween = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max

const limitedText = (value: unknown, max: number) => textOrEmpty(value).slice(0, max)

export const normalizeTemplateName = (name: string) => name.trim().replace(/\s+/g, ' ')

export const isTemplateNameTaken = (
  templates: readonly Template[],
  kind: TemplateKind,
  name: string,
  ownId?: string,
) => {
  const normalized = normalizeTemplateName(name)
  return templates.some(
    (template) =>
      template.kind === kind &&
      template.id !== ownId &&
      template.name.localeCompare(normalized, undefined, { sensitivity: 'base' }) === 0,
  )
}

export const sortTemplates = (templates: readonly Template[], locale?: string) =>
  [...templates].sort(
    (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, locale, { sensitivity: 'base' }),
  )

export const parseEventTemplateContent = (value: unknown): EventTemplateContent | null => {
  if (!isRecord(value)) return null
  const allDay = value.allDay === true
  const durationMinutes = isIntegerBetween(value.durationMinutes, MIN_TEMPLATE_DURATION, MAX_TEMPLATE_DURATION)
    ? value.durationMinutes
    : DEFAULT_DURATION
  return {
    title: limitedText(value.title, EVENT_TITLE_MAX_LENGTH),
    durationMinutes: allDay ? null : durationMinutes,
    allDay,
    location: limitedText(value.location, EVENT_LOCATION_MAX_LENGTH),
    description: limitedText(value.description, EVENT_DESCRIPTION_MAX_LENGTH),
    color: isEventColor(value.color) ? value.color : null,
    visibility: isOneOf(EVENT_VISIBILITIES, value.visibility) ? value.visibility : 'private',
    builtinCategories: parseBuiltinCategories(value.builtinCategories),
    reminders: parseReminders(value.reminders),
  }
}

const parseChecklistTitles = (value: unknown) =>
  Array.isArray(value)
    ? value
        .filter((entry): entry is string => typeof entry === 'string')
        .map((entry) => entry.trim().slice(0, MAX_CHECKLIST_TITLE))
        .filter(Boolean)
        .slice(0, MAX_CHECKLIST)
    : []

export const parseTaskTemplateContent = (value: unknown): TaskTemplateContent | null => {
  if (!isRecord(value)) return null
  return {
    title: limitedText(value.title, TASK_TITLE_MAX_LENGTH),
    notes: limitedText(value.notes, TASK_NOTES_MAX_LENGTH),
    estimateMinutes: isIntegerBetween(value.estimateMinutes, 1, MAX_ESTIMATE) ? value.estimateMinutes : null,
    priority: isOneOf(PRIORITIES, value.priority) ? value.priority : 'normal',
    builtinCategories: parseBuiltinCategories(value.builtinCategories),
    checklist: parseChecklistTitles(value.checklist),
    dueInDays: isIntegerBetween(value.dueInDays, 0, MAX_DUE_IN_DAYS) ? value.dueInDays : null,
  }
}

export const parseTemplate = (value: unknown): Template | null => {
  if (!isRecord(value)) return null
  const id = filledTextOrNull(value.id)
  const name = normalizeTemplateName(textOrEmpty(value.name)).slice(0, TEMPLATE_NAME_MAX_LENGTH)
  if (!id || !name || !isOneOf(TEMPLATE_KINDS, value.kind)) return null
  const meta = { id, name, createdAt: textOrEmpty(value.createdAt), updatedAt: textOrEmpty(value.updatedAt) }
  if (value.kind === 'event') {
    const content = parseEventTemplateContent(value.content)
    return content && { ...meta, kind: 'event', content }
  }
  const content = parseTaskTemplateContent(value.content)
  return content && { ...meta, kind: 'task', content }
}

export const parseTemplates = (value: unknown) => parseList(value, parseTemplate)

const wallMinutes = ({ startDate, start, endDate, end }: Pick<EventInput, 'startDate' | 'start' | 'endDate' | 'end'>) =>
  daysBetween(startDate, endDate) * MINUTES_PER_DAY + timeToMinutes(end) - timeToMinutes(start)

export const toEventTemplateContent = (input: EventInput): EventTemplateContent => ({
  title: input.title.trim().slice(0, EVENT_TITLE_MAX_LENGTH),
  durationMinutes: input.allDay ? null : clamp(wallMinutes(input), MIN_TEMPLATE_DURATION, MAX_TEMPLATE_DURATION),
  allDay: input.allDay,
  location: input.location.trim().slice(0, EVENT_LOCATION_MAX_LENGTH),
  description: input.description.trim().slice(0, EVENT_DESCRIPTION_MAX_LENGTH),
  color: input.color,
  visibility: input.visibility ?? 'private',
  builtinCategories: parseBuiltinCategories(input.builtinCategories),
  reminders: parseReminders(input.reminders),
})

export const applyEventTemplate = (input: EventInput, content: EventTemplateContent): EventInput => {
  const shared = {
    ...input,
    title: content.title || input.title,
    location: content.location || input.location,
    description: content.description || input.description,
    color: content.color ?? input.color,
    visibility: content.visibility,
    builtinCategories: content.builtinCategories,
    reminders: content.reminders,
  }
  if (content.allDay)
    return { ...shared, allDay: true, start: ALL_DAY_TIME, endDate: input.startDate, end: ALL_DAY_TIME, timeZone: null }
  const start = input.allDay ? DEFAULT_START : input.start
  const end = timeToMinutes(start) + (content.durationMinutes ?? DEFAULT_DURATION)
  return {
    ...shared,
    allDay: false,
    start,
    endDate: addDaysToISODate(input.startDate, Math.floor(end / MINUTES_PER_DAY)),
    end: minutesToTime(end % MINUTES_PER_DAY),
  }
}

export const toTaskTemplateContent = (input: TaskInput, today: string): TaskTemplateContent => ({
  title: input.title.trim().slice(0, TASK_TITLE_MAX_LENGTH),
  notes: input.notes.trim().slice(0, TASK_NOTES_MAX_LENGTH),
  estimateMinutes: isIntegerBetween(input.estimateMinutes, 1, MAX_ESTIMATE) ? input.estimateMinutes : null,
  priority: input.priority,
  builtinCategories: parseBuiltinCategories(input.builtinCategories),
  checklist: parseChecklistTitles(input.checklist.map(({ title }) => title)),
  dueInDays: input.dueDate ? clamp(daysBetween(today, input.dueDate), 0, MAX_DUE_IN_DAYS) : null,
})

export const applyTaskTemplate = (input: TaskInput, content: TaskTemplateContent, today: string): TaskInput => ({
  ...input,
  title: content.title || input.title,
  notes: content.notes || input.notes,
  estimateMinutes: content.estimateMinutes ?? input.estimateMinutes,
  priority: content.priority,
  builtinCategories: content.builtinCategories,
  checklist: content.checklist.map((title) => ({ title, done: false })),
  dueDate: content.dueInDays === null ? input.dueDate : addDaysToISODate(today, content.dueInDays),
})
