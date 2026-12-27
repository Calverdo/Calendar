import { describe, expect, it, vi } from 'vitest'
import { calendarEvent, eventInput } from '../../../test/fixtures.ts'
import type { ApiClient } from '../../../utils/api.ts'
import { RemoteEventRepository } from './RemoteEventRepository.ts'

const setup = () => {
  const post = vi.fn(async () => calendarEvent())
  const put = vi.fn(async () => calendarEvent())
  return { post, put, repository: new RemoteEventRepository({ post, put } as unknown as ApiClient) }
}

describe('RemoteEventRepository', () => {
  it('asks the backend not to notify attendees only when told so', async () => {
    const { post, put, repository } = setup()
    await repository.create('team', eventInput(), { notify: false })
    await repository.update('id', eventInput(), 3, { notify: false })
    expect(post).toHaveBeenCalledWith('/events', expect.objectContaining({ calendarId: 'team', notify: false }))
    expect(put).toHaveBeenCalledWith('/events/id', expect.objectContaining({ notify: false }), {
      headers: { 'If-Match': '"3"' },
    })

    await repository.create('team', eventInput())
    await repository.update('id', eventInput(), 3, { notify: true })
    expect(post).toHaveBeenLastCalledWith('/events', expect.not.objectContaining({ notify: expect.anything() }))
    expect(put).toHaveBeenLastCalledWith(
      '/events/id',
      expect.not.objectContaining({ notify: expect.anything() }),
      expect.anything(),
    )
  })
})
