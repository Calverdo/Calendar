import type { Page } from '@playwright/test'
import { API_URL } from './env.ts'
import {
  addDays,
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type Resource = { id: string; name: string; canBook: boolean }
type StoredEvent = { id: string; resources: { resourceId: string; name: string; status: string }[] }

const hostApi = async <T>(key: string, method: string, path: string, body?: unknown) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, data: (text ? JSON.parse(text) : null) as T }
}

const teamOf = async (user: TestUser, calendarId: string) =>
  (await api<{ id: string; teamId: string }[]>(user, 'GET', '/calendars')).data.find(({ id }) => id === calendarId)!
    .teamId

const storedEvent = async (user: TestUser, id: string) =>
  (await api<StoredEvent[]>(user, 'GET', `/events?seriesId=${id}`)).data.find((event) => event.id === id)!

const resourcesTab = async (page: Page, calendarId: string) => {
  await page.goto(`/calendars/${calendarId}/settings?tab=resources`)
  await expect(page.getByRole('tab', { name: 'Ressourcen' })).toHaveAttribute('aria-selected', 'true')
}

test('managers define resources and members book them with conflict check and confirmation', async ({ browser }) => {
  test.slow()
  const rita = await createUser('Rita')
  const max = await createUser('Max')
  const calendarId = await createTeamCalendar(rita, 'Büro', [max])
  const teamId = await teamOf(rita, calendarId)
  const date = addDays(today(), 2)
  const at = (values: Record<string, unknown>) => eventInput(calendarId, { startDate: date, endDate: date, ...values })

  const page = await openAs(browser, rita)
  await resourcesTab(page, calendarId)
  await expect(page.getByText('Noch keine Typen.')).toBeVisible()
  await page.getByRole('button', { name: 'Typ hinzufügen' }).click()
  await page.getByLabel('Name des Typs').fill('Besprechungsraum')
  await page.getByRole('button', { name: 'Feld hinzufügen' }).click()
  await page.getByLabel('Name des Felds').fill('Sitzplätze')
  await page.getByLabel('Art').selectOption('number')
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click()
  await expect(page.locator('.resourceTypeList')).toContainText('Besprechungsraum')
  await page.getByRole('button', { name: 'Ressource hinzufügen' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Raum Berlin')
  await page.getByLabel('Sitzplätze').fill('8')
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click()
  await expect(page.locator('.resourceList')).toContainText('Raum Berlin')

  const types = (await api<{ id: string }[]>(rita, 'GET', `/teams/${teamId}/resource-types`)).data
  const car = await api<Resource>(rita, 'POST', `/teams/${teamId}/resources`, {
    typeId: types[0].id,
    name: 'Firmenwagen',
    approval: true,
  })
  expect(car.status).toBe(201)
  const room = (await api<Resource[]>(max, 'GET', '/resources')).data.find(({ name }) => name === 'Raum Berlin')!
  expect(room.canBook).toBe(true)

  const booked = await api<StoredEvent>(
    max,
    'POST',
    '/events',
    at({ title: 'Workshop', resources: [{ resourceId: room.id }] }),
  )
  expect(booked.status).toBe(201)
  expect(booked.data.resources).toEqual([
    { resourceId: room.id, name: 'Raum Berlin', icon: 'room', status: 'confirmed' },
  ])
  const conflict = await api<{ code: string; resourceId: string }>(
    rita,
    'POST',
    '/events',
    at({ title: 'Doppelt', start: '10:30', end: '11:30', resources: [{ resourceId: room.id }] }),
  )
  expect(conflict.status).toBe(409)
  expect(conflict.data).toMatchObject({ code: 'resourceConflict', resourceId: room.id })
  const planning = await api<StoredEvent>(max, 'POST', '/events', at({ title: 'Planung' }))

  const maxPage = await openAs(browser, max)
  await maxPage.goto(`/?date=${date}`)
  const dialog = await openEvent(maxPage, 'Planung')
  await dialog.getByRole('tab', { name: 'Details' }).click()
  await dialog.getByLabel('Ressourcen suchen').fill('Berlin')
  const suggestion = dialog.locator('.resourceSuggestion', { hasText: 'Raum Berlin' })
  await expect(suggestion.locator('.resourceAvailability')).toHaveText('Belegt')
  await suggestion.getByRole('button', { name: 'Raum Berlin buchen' }).click()
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(dialog).toContainText('Eine gewählte Ressource ist zu dieser Zeit schon gebucht.')
  await dialog.getByRole('button', { name: 'Raum Berlin entfernen' }).click()
  await dialog.getByLabel('Ressourcen suchen').fill('wagen')
  const carSuggestion = dialog.locator('.resourceSuggestion', { hasText: 'Firmenwagen' })
  await expect(carSuggestion).toContainText('Braucht Bestätigung')
  await expect(carSuggestion.locator('.resourceAvailability')).toHaveText('Frei')
  await carSuggestion.getByRole('button', { name: 'Firmenwagen buchen' }).click()
  await expect(dialog.locator('.resourceChosenItem')).toContainText('Wird beim Speichern gebucht')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(dialog).toBeHidden()
  expect((await storedEvent(max, planning.data.id)).resources).toEqual([
    { resourceId: car.data.id, name: 'Firmenwagen', icon: 'room', status: 'pending' },
  ])

  await resourcesTab(page, calendarId)
  const request = page.locator('.resourceRequest', { hasText: 'Firmenwagen' })
  await expect(request).toContainText('Planung')
  await expect(request).toContainText(`Angefragt von ${max.name}`)
  await request.getByRole('button', { name: 'Bestätigen' }).click()
  await expect(page.locator('.resourceRequest')).toHaveCount(0)
  expect((await storedEvent(max, planning.data.id)).resources[0].status).toBe('confirmed')

  await maxPage.goto(`/?date=${date}`)
  await maxPage.locator('.segment', { hasText: 'Ressourcen' }).click()
  const column = maxPage.getByRole('list', { name: 'Buchungen von Raum Berlin' })
  await expect(column.locator('.resourcesEvent', { hasText: 'Workshop' })).toBeVisible()
  await expect(column.locator('.resourcesBusy')).toContainText('Belegt')
  await maxPage.locator('.resourcesEvent', { hasText: 'Workshop' }).click()
  await expect(maxPage.locator('.eventPeek')).toContainText('Raum Berlin')
})

test('host resources are bookable only by the chosen teams and on booking pages', async () => {
  const { data: key } = await api<{ id: string; key: string }>(null, 'POST', '/dev/host-api-keys', { name: 'E2E' })
  const owner = await createUser('Hanna')
  const outsider = await createUser('Olaf')
  const calendarId = await createTeamCalendar(owner, 'Coworking')
  const teamId = await teamOf(owner, calendarId)
  let resourceId = ''
  let typeId = ''
  try {
    const type = await hostApi<{ id: string }>(key.key, 'POST', '/host/resource-types', {
      name: `Schreibtisch ${Date.now()}`,
      icon: 'desk',
    })
    expect(type.status).toBe(201)
    typeId = type.data.id
    const desk = await hostApi<{ id: string }>(key.key, 'POST', '/host/resources', {
      typeId,
      name: 'Platz 1',
      access: 'teams',
      teamIds: [teamId],
    })
    expect(desk.status).toBe(201)
    resourceId = desk.data.id
    expect((await api<Resource[]>(outsider, 'GET', '/resources')).data.some(({ id }) => id === resourceId)).toBe(false)
    expect((await api<Resource[]>(owner, 'GET', '/resources')).data.find(({ id }) => id === resourceId)?.canBook).toBe(
      true,
    )
    const outsiderCalendar = (await api<{ id: string }[]>(outsider, 'GET', '/calendars')).data[0].id
    const denied = await api(outsider, 'POST', '/events', eventInput(outsiderCalendar, { resources: [{ resourceId }] }))
    expect(denied.status).toBe(404)

    const page = await api<{ id: string; resourceIds: string[] }>(
      owner,
      'POST',
      `/calendars/${calendarId}/booking-pages`,
      {
        title: 'Tagesplatz',
        resourceIds: [resourceId],
      },
    )
    expect(page.status).toBe(201)
    expect(page.data.resourceIds).toEqual([resourceId])

    const approval = await hostApi(key.key, 'PUT', `/host/resources/${resourceId}`, { approval: true })
    expect(approval.status).toBe(200)
    const refused = await api<{ code: string }>(owner, 'PATCH', `/booking-pages/${page.data.id}`, {
      resourceIds: [resourceId],
    })
    expect(refused.status).toBe(409)
    expect(refused.data.code).toBe('resourceApprovalOnBookingPage')

    const requested = await api<StoredEvent>(
      owner,
      'POST',
      '/events',
      eventInput(calendarId, {
        title: 'Fokus',
        startDate: addDays(today(), 3),
        endDate: addDays(today(), 3),
        resources: [{ resourceId }],
      }),
    )
    expect(requested.data.resources[0].status).toBe('pending')
    const pending = await hostApi<{ eventId: string }[]>(key.key, 'GET', '/host/resource-requests')
    expect(pending.data.some(({ eventId }) => eventId === requested.data.id)).toBe(true)
    expect(
      (
        await hostApi(key.key, 'POST', '/host/resource-requests/decide', {
          eventId: requested.data.id,
          resourceId,
          decision: 'declined',
        })
      ).status,
    ).toBe(204)
    expect((await storedEvent(owner, requested.data.id)).resources[0].status).toBe('declined')
  } finally {
    if (resourceId) await hostApi(key.key, 'DELETE', `/host/resources/${resourceId}`)
    if (typeId) await hostApi(key.key, 'DELETE', `/host/resource-types/${typeId}`)
  }
})

test('the resources view only appears with resources and the feature', async ({ browser }) => {
  const owner = await createUser('Rosa')
  const calendarId = await createTeamCalendar(owner, 'Werkstatt')
  const teamId = await teamOf(owner, calendarId)
  const type = await api<{ id: string }>(owner, 'POST', `/teams/${teamId}/resource-types`, { name: 'Gerät' })
  await api(owner, 'POST', `/teams/${teamId}/resources`, { typeId: type.data.id, name: 'Bohrer' })
  await api(owner, 'POST', '/events', eventInput(calendarId, { title: 'Reparatur' }))
  const page = await openAs(browser, owner)

  await page.goto('/')
  await expect(page.locator('.segment', { hasText: 'Ressourcen' })).toBeVisible()
  await page.goto('/e2e/harness/features.html?features=auth,teams,attendees')
  await expect(page.locator('.segment', { hasText: 'Woche' })).toBeVisible()
  await expect(page.locator('.segment', { hasText: 'Ressourcen' })).toHaveCount(0)
})
