import { describe, expect, it } from 'vitest'
import { isLocalPath, readLinkedPath } from './linkedPath.ts'

describe('linked paths', () => {
  it('accepts only paths inside the calendar', () => {
    for (const path of ['/', '/settings?tab=security', '/reset-password?token=a//b'])
      expect(isLocalPath(path)).toBe(true)
    for (const path of [
      null,
      '',
      'settings',
      '//evil.test',
      '/\\evil.test',
      '/\t/evil.test',
      '/\n/evil.test',
      'https://a.b',
    ])
      expect(isLocalPath(path)).toBe(false)
  })

  it('reads the path from a query or fragment', () => {
    expect(readLinkedPath('calendarPath=%2Frespond%3Fstatus%3Daccepted%26token%3Da%2Bb', 'calendarPath')).toBe(
      '/respond?status=accepted&token=a+b',
    )
    expect(readLinkedPath('/route?calendar=1', 'calendarPath')).toBeUndefined()
    expect(readLinkedPath('calendarPath=%2F%2Fevil.test', 'calendarPath')).toBeUndefined()
  })
})
