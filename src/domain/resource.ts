import { isOneOf } from '../utils/object.ts'
import { asRecord, parseList, textOrEmpty } from '../utils/parse.ts'

export const RESOURCE_ICONS = ['room', 'desk', 'car', 'device', 'person', 'sport', 'tool', 'other'] as const
export type ResourceIconName = (typeof RESOURCE_ICONS)[number]

export const RESOURCE_BOOKING_STATUSES = ['confirmed', 'pending', 'declined'] as const
export type ResourceBookingStatus = (typeof RESOURCE_BOOKING_STATUSES)[number]

export type EventResourceBooking = {
  resourceId: string
  name: string
  icon: ResourceIconName
  status: ResourceBookingStatus | null
}

export const isResourceIcon = (value: unknown): value is ResourceIconName => isOneOf(RESOURCE_ICONS, value)

const parseBooking = (value: unknown): EventResourceBooking | null => {
  const { resourceId, name, icon, status } = asRecord(value)
  if (typeof resourceId !== 'string' || resourceId === '') return null
  return {
    resourceId,
    name: textOrEmpty(name),
    icon: isResourceIcon(icon) ? icon : 'other',
    status: isOneOf(RESOURCE_BOOKING_STATUSES, status) ? status : null,
  }
}

export const parseEventResources = (value: unknown) => parseList(value, parseBooking)
