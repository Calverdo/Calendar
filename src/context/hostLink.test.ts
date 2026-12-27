import { describe, expect, it } from 'vitest'
import { buildHostLink, buildReturnLink } from './hostLink.ts'

describe('buildHostLink', () => {
  it('keeps the query of the path with browser routing', () => {
    expect(
      buildHostLink(
        '/settings?tab=connections',
        { routing: 'browser', basename: '/app/', linkParam: false },
        'https://x.test/a?b=1#c',
      ),
    ).toBe('https://x.test/app/settings?tab=connections')
  })

  it('puts the path into the fragment with memory routing', () => {
    expect(
      buildHostLink('/settings?tab=connections', { routing: 'memory', linkParam: 'calendarPath' }, 'https://x.test/a'),
    ).toBe('https://x.test/a#calendarPath=%2Fsettings%3Ftab%3Dconnections')
  })

  it('keeps the path in the query for return addresses, which get more parameters', () => {
    expect(buildReturnLink('/login', { routing: 'memory', linkParam: 'calendarPath' }, 'https://x.test/a?b=1#c')).toBe(
      'https://x.test/a?calendarPath=%2Flogin',
    )
  })
})
