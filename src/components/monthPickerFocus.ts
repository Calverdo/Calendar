import type { ToggleEvent } from 'react'

export const focusSelectedDay = (event: ToggleEvent<HTMLElement>) => {
  if (event.newState !== 'open') return
  event.currentTarget.querySelector<HTMLElement>('.miniDay[aria-current="true"], .miniDay.today, .miniDay')?.focus()
}
