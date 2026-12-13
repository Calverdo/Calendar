import type { CalendarMenuItem } from '../components/CalendarMenu.tsx'

export const insertIntoGroup = (items: readonly CalendarMenuItem[], item: CalendarMenuItem) => {
  const index = items.findIndex((entry) => entry.group === item.group)
  if (index === -1) return [...items, item]
  const afterFirst = index + 1
  return [...items.slice(0, afterFirst), item, ...items.slice(afterFirst)]
}

export const insertBefore = (items: readonly CalendarMenuItem[], item: CalendarMenuItem, key: string) => {
  const index = items.findIndex((entry) => entry.key === key)
  return index === -1 ? insertIntoGroup(items, item) : [...items.slice(0, index), item, ...items.slice(index)]
}
