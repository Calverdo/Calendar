import { readLinkedPath } from '../utils/linkedPath.ts'

export const DEFAULT_LINK_PARAM = 'calendarPath'

export const readQueryPath = (param: string) =>
  typeof window === 'undefined' ? undefined : readLinkedPath(window.location.search, param)
