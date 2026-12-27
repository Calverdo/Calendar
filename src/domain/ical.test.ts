import { describe, expect, it } from 'vitest'
import { calendarEvent, recurrence } from '../test/fixtures.ts'
import { parseICalendar, toICalendar } from './ical.ts'

const GOOGLE_EXPORT = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'DTSTART;TZID=Europe/Berlin:20261102T090000',
  'DTEND;TZID=Europe/Berlin:20261102T103000',
  'RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20261130T225959Z',
  'EXDATE;TZID=Europe/Berlin:20261104T090000',
  'UID:abc@google.com',
  'SUMMARY:Team\\, Sync',
  'LOCATION:Raum 1',
  'DESCRIPTION:Zeile 1\\nZeile 2',
  'ATTENDEE;CN=Ben;PARTSTAT=ACCEPTED:mailto:Ben@Example.com',
  'BEGIN:VALARM',
  'TRIGGER:-PT15M',
  'ACTION:DISPLAY',
  'END:VALARM',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'DTSTART;VALUE=DATE:20261224',
  'DTEND;VALUE=DATE:20261227',
  'UID:holiday',
  'SUMMARY:Feiertage',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'DTSTART:20261105T080000Z',
  'DURATION:PT45M',
  'SUMMARY:UTC',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'SUMMARY:Broken',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n')

describe('iCalendar', () => {
  it('skips endless attendee addresses without blocking', () => {
    const endless = `a@${'.'.repeat(900_000)} x`
    const file = GOOGLE_EXPORT.replace('mailto:Ben@Example.com', `mailto:${endless}`)
    const startedAt = performance.now()
    const parsed = parseICalendar(file)
    expect(performance.now() - startedAt).toBeLessThan(2000)
    expect(parsed?.events[0].input.attendees).toEqual([])
  })

  it('reads events from other calendar apps', () => {
    const parsed = parseICalendar(GOOGLE_EXPORT)
    expect(parsed?.skipped).toBe(1)
    const [series, holiday, utc] = parsed!.events.map(({ input }) => input)
    expect(series).toMatchObject({
      uid: 'abc@google.com',
      title: 'Team, Sync',
      location: 'Raum 1',
      description: 'Zeile 1\nZeile 2',
      startDate: '2026-11-02',
      start: '09:00',
      end: '10:30',
      timeZone: 'Europe/Berlin',
      recurrence: { frequency: 'weekly', weekdays: [0, 2], until: '2026-11-30', count: null },
      excludedDates: ['2026-11-04'],
      reminders: [15],
      attendees: [{ email: 'ben@example.com', name: 'Ben', status: 'accepted' }],
    })
    expect(holiday).toMatchObject({ allDay: true, startDate: '2026-12-24', endDate: '2026-12-26', timeZone: null })
    expect(utc).toMatchObject({ start: '08:00', end: '08:45', timeZone: 'UTC' })
  })

  it('keeps events intact when exporting and importing again', () => {
    const series = calendarEvent({
      uid: 'series-uid',
      title: 'Yoga; Kurs',
      location: 'Halle, Nord',
      links: [
        { url: 'https://example.com/yoga?kurs=1,2', label: 'Kurs; Infos' },
        { url: 'https://maps.example.com/halle', label: '' },
      ],
      timeZone: 'Europe/Berlin',
      recurrence: recurrence({ frequency: 'monthly', monthlyMode: 'weekdayOfMonth', count: 5 }),
      excludedDates: ['2026-12-07'],
      reminders: [30, 1440],
    })
    const detached = calendarEvent({
      uid: 'series-uid',
      startDate: '2026-12-07',
      endDate: '2026-12-07',
      start: '11:00',
      end: '12:00',
      timeZone: 'Europe/Berlin',
      seriesId: series.id,
      originalDate: '2026-12-07',
    })
    const text = toICalendar([series, detached], 'Test', { now: new Date('2026-11-11T12:00:00Z') })
    expect(text.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true)
    const [again, exception] = parseICalendar(text)!.events
    expect(again.input).toMatchObject({
      uid: 'series-uid',
      title: 'Yoga; Kurs',
      location: 'Halle, Nord',
      links: [
        { url: 'https://example.com/yoga?kurs=1,2', label: 'Kurs; Infos' },
        { url: 'https://maps.example.com/halle', label: '' },
      ],
      recurrence: { frequency: 'monthly', monthlyMode: 'weekdayOfMonth', count: 5 },
      excludedDates: [],
      reminders: [30, 1440],
    })
    expect(text).not.toContain('EXDATE')
    expect(exception).toMatchObject({ recurrenceId: '2026-12-07', input: { uid: 'series-uid', start: '11:00' } })
  })

  it('writes the end of a zoned series in UTC and reads it back in its zone', () => {
    const series = calendarEvent({
      timeZone: 'America/Los_Angeles',
      recurrence: recurrence({ frequency: 'daily', until: '2026-12-10' }),
    })
    const text = toICalendar([series], 'Test')
    expect(text).toContain('UNTIL=20261211T075900Z')
    expect(text).toContain('TZID:America/Los_Angeles')
    expect(parseICalendar(text)!.events[0].input.recurrence?.until).toBe('2026-12-10')
  })

  it('exports the online meeting as a conference link', () => {
    const meeting = { provider: 'google', accountId: 'a1', joinUrl: 'https://meet.example/abc' } as const
    expect(toICalendar([calendarEvent({ meeting })], 'Test')).toContain(
      'CONFERENCE;VALUE=URI;FEATURE=VIDEO:https://meet.example/abc',
    )
    expect(toICalendar([calendarEvent({ meeting: null })], 'Test')).not.toContain('CONFERENCE')
  })

  it('writes categories by name and reads them back', () => {
    const event = calendarEvent({ categoryIds: ['a', 'b', 'gone'] })
    const categoryNames = new Map([
      ['a', 'Training, Halle'],
      ['b', 'Spiel; Heim'],
    ])
    const text = toICalendar([event], 'Test', { categoryNames })
    expect(text).toContain('CATEGORIES:Training\\, Halle,Spiel\\; Heim')
    expect(parseICalendar(text)!.events[0]).toMatchObject({
      categoryNames: ['Training, Halle', 'Spiel; Heim'],
      input: { categoryIds: [] },
    })
  })

  it('merges category lines, trims names and drops duplicates', () => {
    const text = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:x',
      'DTSTART;VALUE=DATE:20261201',
      'SUMMARY:Feier',
      'CATEGORIES:Feier,  Verein ,',
      'CATEGORIES:verein,Feier,Extra',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    expect(parseICalendar(text)!.events[0].categoryNames).toEqual(['Feier', 'Verein', 'Extra'])
  })

  it('exports no categories line without names', () => {
    expect(toICalendar([calendarEvent({ categoryIds: ['a'] })], 'Test')).not.toContain('CATEGORIES')
  })

  it('resolves the time zones that Outlook names in its own way', () => {
    const text = [
      'BEGIN:VCALENDAR',
      'BEGIN:VTIMEZONE',
      'TZID:Customized Time Zone',
      'X-LIC-LOCATION:Europe/Berlin',
      'END:VTIMEZONE',
      'BEGIN:VEVENT',
      'UID:outlook',
      'DTSTART;TZID=Customized Time Zone:20261201T090000',
      'DTEND;TZID=Customized Time Zone:20261201T100000',
      'SUMMARY:Standup',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    expect(parseICalendar(text)!.events[0].input).toMatchObject({ start: '09:00', timeZone: 'Europe/Berlin' })
  })

  it('skips events with an impossible date or time', () => {
    const event = (start: string) => `BEGIN:VEVENT\r\nUID:${start}\r\nDTSTART:${start}\r\nSUMMARY:X\r\nEND:VEVENT`
    const text = ['BEGIN:VCALENDAR', event('20260231T090000'), event('20260201T256100'), 'END:VCALENDAR'].join('\r\n')
    expect(parseICalendar(text)).toEqual({ events: [], skipped: 2 })
  })
})
