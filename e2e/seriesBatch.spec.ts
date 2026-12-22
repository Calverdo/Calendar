import type { Page } from '@playwright/test'
import {
  addDays,
  api,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  showView,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type StoredEvent = { id: string; title: string; seriesId: string | null; recurrence: { until: string | null } | null }

const DAILY = { frequency: 'daily', interval: 1, weekdays: [], monthlyMode: 'dayOfMonth', until: null, count: null }

const monday = () => {
  const date = today()
  return addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7))
}

const listEvents = async (user: TestUser) =>
  (await api<StoredEvent[]>(user, 'GET', '/events?from=2000-01-01&to=2099-01-01&calendarId=personal')).data

const createSeries = async (user: TestUser) => {
  const start = monday()
  const { data: series } = await api<StoredEvent>(user, 'POST', '/events', {
    ...eventInput('personal', { title: 'Lauftreff', startDate: start, endDate: start }),
    recurrence: DAILY,
  })
  const moved = addDays(start, 5)
  await api(user, 'POST', '/events', {
    ...eventInput('personal', { title: 'Verlegt', startDate: moved, endDate: moved, start: '15:00', end: '16:00' }),
    seriesId: series.id,
    originalDate: moved,
  })
  return series
}

const watchWrites = (page: Page) => {
  const writes: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/events') && request.method() !== 'GET')
      writes.push(`${request.method()} ${new URL(request.url()).pathname.replace('/api', '')}`)
  })
  return writes
}

const saveFollowing = async (page: Page) => {
  await page.locator('.eventOpen[aria-label^="Lauftreff,"]').nth(2).click()
  await page.locator('.eventPeekOpen').click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=title]').fill('Neu')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Dieser und alle folgenden' }).click()
}

test('splits a series with one request and links detached events to the rest', async ({ browser }) => {
  const user = await createUser('Anna')
  await createSeries(user)
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  const writes = watchWrites(page)

  await saveFollowing(page)
  await expect(page.locator('.eventOpen[aria-label^="Neu,"]').first()).toBeVisible()
  expect(writes).toEqual(['POST /events/batch'])
  const split = await listEvents(user)
  const rest = split.find(({ title }) => title === 'Neu')!
  expect(split.find(({ title }) => title === 'Verlegt')?.seriesId).toBe(rest.id)
})

test('deletes the rest of a series and brings it back, each with one request', async ({ browser }) => {
  const user = await createUser('Anna')
  await createSeries(user)
  const before = await listEvents(user)
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  const writes = watchWrites(page)
  await page.locator('.eventOpen[aria-label^="Lauftreff,"]').nth(2).click()
  await page.locator('.eventPeekOpen').click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Löschen' }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Dieser und alle folgenden' }).click()
  await expect(page.locator('.eventOpen[aria-label^="Verlegt,"]')).toHaveCount(0)
  await page.locator('.undoNoticeAction').click()
  await expect(page.locator('.eventOpen[aria-label^="Verlegt,"]')).toHaveCount(1)
  expect(writes).toEqual(['POST /events/batch', 'POST /events/batch'])
  const link = ({ id, seriesId, recurrence }: StoredEvent) => ({ id, seriesId, recurrence })
  expect((await listEvents(user)).map(link)).toEqual(before.map(link))
})

test('leaves the series untouched when saving fails', async ({ browser }) => {
  const user = await createUser('Anna')
  await createSeries(user)
  const before = await listEvents(user)
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  await page.route('**/api/events/batch', async (route) => {
    const { operations } = route.request().postDataJSON() as { operations: { type: string; version?: number }[] }
    const last = operations.findLast(({ type }) => type === 'update')!
    last.version = 99
    await route.continue({ postData: JSON.stringify({ operations }) })
  })
  await saveFollowing(page)
  await expect(page.locator('dialog[open]')).toContainText(/geändert/)
  expect(await listEvents(user)).toEqual(before)
})

test('ends a series that has detached events', async ({ browser }) => {
  const user = await createUser('Anna')
  await createSeries(user)
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  const dialog = await openEvent(page, 'Lauftreff')
  await dialog.getByRole('tab', { name: 'Wiederholung' }).click()
  await dialog.locator('select[name=recurrenceFrequency]').selectOption({ index: 0 })
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await expect.poll(async () => (await listEvents(user)).every(({ recurrence }) => recurrence === null)).toBe(true)
  expect((await listEvents(user)).every(({ seriesId }) => seriesId === null)).toBe(true)
})

test('saves step by step with a backend that has no batch endpoint', async ({ browser }) => {
  const user = await createUser('Anna')
  await createSeries(user)
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  await page.route('**/api/events/batch', (route) => route.fulfill({ status: 404, body: '' }))
  await saveFollowing(page)
  await expect(page.locator('.eventOpen[aria-label^="Neu,"]').first()).toBeVisible()
  expect(await listEvents(user)).toHaveLength(3)
})
