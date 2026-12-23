import { createContext, use } from 'react'
import type { CalendarEvent } from '../../../domain/event.ts'

export const CurrentUserEmailContext = createContext<string | null>(null)

type Invitation = Pick<CalendarEvent, 'attendees'>

export const getOwnAttendance = ({ attendees }: Invitation, email: string | null | undefined) =>
  email ? attendees.find((attendee) => attendee.email === email.toLowerCase())?.status : undefined

export const useOwnAttendance = (event: Invitation) => getOwnAttendance(event, use(CurrentUserEmailContext))
