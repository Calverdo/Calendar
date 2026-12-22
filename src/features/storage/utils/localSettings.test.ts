import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFERENCES } from '../../../domain/preferences.ts'
import { settingsToTransfer } from './localSettings.ts'

const settings = (changes = {}) => ({ ...DEFAULT_PREFERENCES, ...changes })

describe('settings of the browser', () => {
  it('moves only what was changed', () => {
    expect(settingsToTransfer(settings({ theme: 'dark', defaultView: 'month' }), settings())).toEqual({
      theme: 'dark',
      defaultView: 'month',
    })
    expect(settingsToTransfer(settings(), settings())).toEqual({})
  })

  it('never replaces a choice made in the account', () => {
    expect(settingsToTransfer(settings({ theme: 'dark', locale: 'fr' }), settings({ theme: 'light' }))).toEqual({
      locale: 'fr',
    })
  })

  it('keeps the planning window together', () => {
    expect(settingsToTransfer(settings({ planningDayStart: '21:00', planningDayEnd: '23:00' }), settings())).toEqual({
      planningDayStart: '21:00',
      planningDayEnd: '23:00',
    })
    expect(settingsToTransfer(settings({ planningDayStart: '21:00' }), settings({ planningDayEnd: '18:00' }))).toEqual(
      {},
    )
  })

  it('leaves settings that need an account alone', () => {
    expect(
      settingsToTransfer(settings({ emailInvites: false, detectedTimeZone: 'Europe/Berlin' }), settings()),
    ).toEqual({})
  })
})
