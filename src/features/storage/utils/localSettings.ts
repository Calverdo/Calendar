import { DEFAULT_PREFERENCES, type Preferences } from '../../../domain/preferences.ts'

type PreferenceKey = keyof Preferences

const TRANSFERABLE: readonly (readonly PreferenceKey[])[] = [
  ['theme'],
  ['defaultView'],
  ['mobileDefaultView'],
  ['locale'],
  ['timeZone'],
  ['holidays'],
  ['planningDistribution'],
  ['planningCountry'],
  ['planningDayStart', 'planningDayEnd'],
  ['showSecondTimeZone'],
  ['secondTimeZone'],
  ['showHostEvents'],
]

export const settingsToTransfer = (local: Preferences, account: Preferences): Partial<Preferences> =>
  Object.fromEntries(
    TRANSFERABLE.filter(
      (keys) =>
        keys.some((key) => local[key] !== DEFAULT_PREFERENCES[key]) &&
        keys.every((key) => account[key] === DEFAULT_PREFERENCES[key]),
    )
      .flat()
      .map((key) => [key, local[key]]),
  )
