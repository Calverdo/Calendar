import { describe, expect, it } from 'vitest'
import {
  formatDateInput,
  formatTimeInput,
  parseDateInput,
  parseTimeInput,
  shiftTime,
  usesFormatOf,
} from './dateInput.ts'

const TODAY = '2026-12-22'
const LOCALES = ['en-US', 'en-GB', 'de', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'ja', 'ar-EG', 'sv', 'ko']

describe('date input', () => {
  it.each(LOCALES)('reads back its own format in %s', (locale) => {
    expect(parseDateInput(formatDateInput('2026-03-05', locale), locale, TODAY)).toBe('2026-03-05')
    expect(parseDateInput(formatDateInput('2026-03-05', locale), locale, TODAY, { complete: true })).toBe('2026-03-05')
  })

  it('follows the order of the language', () => {
    expect(parseDateInput('3/5/2026', 'en-US', TODAY)).toBe('2026-03-05')
    expect(parseDateInput('3/5/2026', 'fr', TODAY)).toBe('2026-05-03')
  })

  it('accepts short forms only when leaving the field', () => {
    expect(parseDateInput('5.3.', 'de', TODAY)).toBe('2026-03-05')
    expect(parseDateInput('5.3.27', 'de', TODAY)).toBe('2027-03-05')
    expect(parseDateInput('050327', 'de', TODAY)).toBe('2027-03-05')
    expect(parseDateInput('05032027', 'de', TODAY)).toBe('2027-03-05')
    expect(parseDateInput('5.3.20', 'de', TODAY, { complete: true })).toBeNull()
    expect(parseDateInput('5.3.', 'de', TODAY, { complete: true })).toBeNull()
  })

  it('rejects dates that do not exist', () => {
    expect(parseDateInput('31.02.2026', 'de', TODAY)).toBeNull()
    expect(parseDateInput('13/45/2026', 'en-US', TODAY)).toBeNull()
    expect(parseDateInput('tomorrow', 'en-US', TODAY)).toBeNull()
  })
})

describe('time input', () => {
  it.each(['en-US', 'en-GB', 'de', 'fr', 'es', 'pl', 'pt'])('reads back its own format in %s', (locale) => {
    for (const time of ['00:00', '00:30', '09:05', '12:00', '12:45', '23:55'])
      expect(parseTimeInput(formatTimeInput(time, locale))).toBe(time)
  })

  it.each([
    ['9', '09:00'],
    ['930', '09:30'],
    ['14.15', '14:15'],
    ['14h15', '14:15'],
    ['9:30 pm', '21:30'],
    ['12 am', '00:00'],
    ['9 Uhr', '09:00'],
  ])('understands %s', (text, time) => expect(parseTimeInput(text)).toBe(time))

  it.each(['25:00', '9:75', '13 pm', 'noon', ''])('rejects %s', (text) => expect(parseTimeInput(text)).toBeNull())

  it('waits for the minutes while typing', () => {
    expect(parseTimeInput('9', { complete: true })).toBeNull()
    expect(parseTimeInput('9:30', { complete: true })).toBe('09:30')
  })

  it('steps across midnight', () => {
    expect(shiftTime('23:55', 15)).toBe('00:10')
    expect(shiftTime('00:05', -15)).toBe('23:50')
  })
})

describe('format of the browser', () => {
  it('matches only the same language and format', () => {
    expect(usesFormatOf('de', 'de-DE')).toBe(true)
    expect(usesFormatOf('en-GB', 'en-US')).toBe(false)
    expect(usesFormatOf('fr', 'de-DE')).toBe(false)
  })
})
