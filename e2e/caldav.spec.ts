import { API_URL } from './env.ts'
import type { Page } from '@playwright/test'
import {
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  PASSWORD,
  showCalendar,
  test,
  type TestUser,
} from './helpers.ts'

const propfind = (user: TestUser, password: string) =>
  fetch(`${API_URL}/dav/`, {
    method: 'PROPFIND',
    headers: {
      Authorization: `Basic ${Buffer.from(`${user.email}:${password}`).toString('base64')}`,
      Depth: '0',
    },
  })

test('creates and revokes an app password for CalDAV programs', async ({ browser }) => {
  const user = await createUser('Clara')
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=connections')
  const section = page.locator('section', { hasText: 'In anderen Programmen nutzen (CalDAV)' })
  await expect(section.locator('.copyValueText').first()).toHaveText(`${API_URL}/dav/`)
  await expect(section.locator('.copyValueText').nth(1)).toHaveText(user.email)
  await section.getByLabel('Programm oder Gerät').fill('Thunderbird')
  await section.getByRole('button', { name: 'App-Passwort anlegen' }).click()
  await expect(section.getByText('Bitte das Passwort eingeben.')).toBeVisible()
  await section.getByLabel('Passwort zur Bestätigung').fill('Falsch123!')
  await section.getByRole('button', { name: 'App-Passwort anlegen' }).click()
  await expect(section.getByText('Das Passwort ist falsch.')).toBeVisible()
  await expect(section.locator('.newAppPassword')).toHaveCount(0)
  await section.getByLabel('Passwort zur Bestätigung').fill(PASSWORD)
  await section.getByRole('button', { name: 'App-Passwort anlegen' }).click()
  const created = section.locator('.newAppPassword')
  await expect(created).toContainText('Dein neues App-Passwort')
  const password = (await created.locator('.copyValueText').textContent())!.trim()
  expect(password).toMatch(/^[a-z0-9]{6}(-[a-z0-9]{6}){3}$/)
  expect((await propfind(user, password)).status).toBe(207)
  expect((await propfind(user, 'Passwort123!')).status).toBe(401)
  await section.getByRole('button', { name: 'Fertig' }).click()
  await expect(created).toHaveCount(0)
  await page.reload()
  await expect(section.locator('.sessionItem', { hasText: 'Thunderbird' })).toContainText('Zuletzt benutzt')
  await section.locator('.sessionItem', { hasText: 'Thunderbird' }).getByRole('button', { name: 'Widerrufen' }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Widerrufen' }).click()
  await expect(section.locator('.sessionItem')).toHaveCount(0)
  expect((await propfind(user, password)).status).toBe(401)
})

test('shows and edits the events of a connected CalDAV account', async ({ browser }) => {
  const owner = await createUser('Olivia')
  const guest = await createUser('Gregor')
  const calendars = (await api<{ id: string }[]>(owner, 'GET', '/calendars')).data
  await api(owner, 'POST', '/events', eventInput(calendars[0].id, { title: 'Fremdtermin', uid: 'caldav-e2e@test' }))
  const appPassword = (
    await api<{ password: string }>(owner, 'POST', '/auth/app-passwords', { name: 'E2E', password: PASSWORD })
  ).data
  const connected = await api<{ calendars: { name: string }[] }>(guest, 'POST', '/caldav-accounts', {
    name: 'Olivias Kalender',
    serverUrl: `${API_URL.replace('/api', '')}/`,
    username: owner.email,
    password: appPassword.password,
  })
  expect(connected.status).toBe(201)
  await createTeamCalendar(guest, 'Verein')

  const page = await openAs(browser, guest)
  await expect(page.locator('.eventOpen[aria-label^="Fremdtermin,"]').first()).toBeVisible()
  await showCalendar(page, 'Verein')
  await expect(page.locator('.headerTitle')).toBeVisible()
  await expect(page.locator('.eventOpen[aria-label^="Fremdtermin,"]')).toHaveCount(0)
  await showCalendar(page, 'Persönlich')
  const dialog = await openEvent(page, 'Fremdtermin')
  await expect(dialog).toContainText('Aus dem verbundenen Kalender „Persönlich“. Änderungen werden dort gespeichert.')
  await dialog.locator('input[name=title]').fill('Fremdtermin geändert')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.locator('.eventOpen[aria-label^="Fremdtermin geändert,"]').first()).toBeVisible()
  const ownEvents = await api<{ title: string }[]>(
    owner,
    'GET',
    `/events?from=2000-01-01&to=2100-01-01&calendarId=${calendars[0].id}`,
  )
  expect(ownEvents.data.map((event) => event.title)).toEqual(['Fremdtermin geändert'])

  await page.goto('/settings?tab=connections')
  const section = page.locator('section', { hasText: 'Kalender-Konten' })
  const card = section.locator('.calendarSettingCard', { hasText: 'Olivias Kalender' })
  await expect(card).toContainText(owner.email)
  const row = card.locator('.caldavCalendar', { hasText: 'Persönlich' })
  await row.getByText('Im Kalender anzeigen').click()
  await expect(row.getByRole('switch')).not.toBeChecked()
  await page.goto('/')
  await expect(page.locator('.headerTitle')).toBeVisible()
  await expect(page.locator('.eventOpen[aria-label^="Fremdtermin geändert,"]')).toHaveCount(0)
})

test('refuses server addresses without https in the form', async ({ browser }) => {
  const user = await createUser('Hugo')
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=connections')
  const section = page.locator('section', { hasText: 'Kalender-Konten' })
  await section.getByLabel('Serveradresse').fill('http://cloud.example.com/')
  await section.getByLabel('Benutzername').fill('hugo')
  await section.locator('input[name=caldavPassword]').fill('geheim')
  await section.getByRole('button', { name: 'Verbinden', exact: true }).click()
  await expect(section).toContainText('Bitte gib eine https://-Adresse ein.')
})

test('shows a task added in a reminders app and sends changes back', async ({ browser }) => {
  const user = await createUser('Rita')
  const { data: created } = await api<{ password: string }>(user, 'POST', '/auth/app-passwords', {
    name: 'iPhone',
    password: PASSWORD,
  })
  const calendars = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data
  const userId = (await api<{ user?: { id: string }; id?: string }>(user, 'GET', '/auth/me')).data
  const ownerId = userId.user?.id ?? userId.id
  const resource = `${API_URL}/dav/calendars/${ownerId}/${calendars[0].id}/reminder-1.ics`
  const authorization = `Basic ${Buffer.from(`${user.email}:${created.password}`).toString('base64')}`
  const put = await fetch(resource, {
    method: 'PUT',
    headers: { Authorization: authorization, 'Content-Type': 'text/calendar; charset=utf-8', 'If-None-Match': '*' },
    body: [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Test//Reminders//EN',
      'BEGIN:VTODO',
      'UID:reminder-1@test',
      'DTSTAMP:20261126T100000Z',
      'SUMMARY:Blumen gießen',
      'PRIORITY:1',
      'STATUS:NEEDS-ACTION',
      'END:VTODO',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
  })
  expect(put.status).toBe(201)

  const page = await openAs(browser, user)
  await page.locator('.segment', { hasText: 'Aufgaben' }).click()
  const row = page.locator('.taskRow', { hasText: 'Blumen gießen' })
  await expect(row).toBeVisible()
  await row.getByRole('checkbox', { name: 'Erledigt: Blumen gießen' }).click()
  await expect
    .poll(async () => {
      const response = await fetch(resource, { headers: { Authorization: authorization } })
      return (await response.text()).includes('STATUS:COMPLETED')
    })
    .toBe(true)
})

const accountsSection = (page: Page) => page.locator('section[data-section="calendarAccounts"]')

const signInWithProvider = async (page: Page, button: string, choice: string) => {
  await page.goto('/settings?tab=connections')
  await accountsSection(page).getByRole('button', { name: button }).click()
  await page.getByRole('button', { name: choice, exact: true }).click()
  await expect(page).toHaveURL(/\/settings\?tab=connections/)
  await expect(page).not.toHaveURL(/caldavOAuth=/)
}

test('connects a Microsoft account and edits its events', async ({ browser }) => {
  const user = await createUser('Mira')
  const page = await openAs(browser, user)
  await signInWithProvider(page, 'Mit Microsoft verbinden', 'Deny')
  await expect(accountsSection(page)).toContainText('Die Verbindung wurde abgebrochen.')
  await signInWithProvider(page, 'Mit Microsoft verbinden', 'Allow without calendars')
  await expect(accountsSection(page)).toContainText('Bitte erlaube den Zugriff auf deine Kalender.')
  await signInWithProvider(page, 'Mit Microsoft verbinden', 'Allow')
  const section = accountsSection(page)
  await expect(section).toContainText('Das Konto wurde verbunden.')
  const card = section.locator('.calendarSettingCard', { hasText: 'Outlook' })
  await expect(card).toContainText(`${user.email} · Microsoft`)
  await expect(card.locator('.caldavCalendar', { hasText: 'Holidays' })).toContainText('Nur lesen')
  await expect(card.getByLabel('Neues Passwort')).toHaveCount(0)

  await page.goto('/')
  const dialog = await openEvent(page, 'Weekly sync (moved)')
  await expect(dialog).toContainText('Aus dem verbundenen Kalender „Calendar“. Änderungen werden dort gespeichert.')
  await dialog.locator('input[name=title]').fill('Weekly sync (shorter)')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.locator('.eventOpen[aria-label^="Weekly sync (shorter),"]').first()).toBeVisible()
  const accounts = (await api<{ calendars: { id: string; name: string }[] }[]>(user, 'GET', '/caldav-accounts')).data
  const calendar = accounts[0].calendars.find((entry) => entry.name === 'Calendar')!
  const objects = (await api<{ data: string }[]>(user, 'GET', `/caldav-calendars/${calendar.id}/objects`)).data
  expect(objects.some((object) => object.data.includes('SUMMARY:Weekly sync (shorter)'))).toBe(true)
})

test('reconnects a Google account after the access expired', async ({ browser }) => {
  const user = await createUser('Gina')
  const page = await openAs(browser, user)
  await signInWithProvider(page, 'Mit Google verbinden', 'Allow')
  const card = accountsSection(page).locator('.calendarSettingCard', { hasText: 'Google' })
  await expect(card).toContainText(`${user.email} · Google`)
  await expect(card.locator('.caldavCalendar', { hasText: 'Persönlich' })).toBeVisible()
  await signInWithProvider(page, 'Mit Google verbinden', 'Allow')
  await expect(accountsSection(page)).toContainText('Diesen Kalender hast du bereits abonniert.')

  await api(null, 'POST', '/dev/oauth/expire', { email: user.email })
  await card.getByRole('button', { name: 'Jetzt abgleichen' }).click()
  await expect(card).toContainText('Der Zugriff ist abgelaufen oder wurde widerrufen.')
  await card.getByRole('button', { name: 'Erneut verbinden' }).click()
  await page.getByRole('button', { name: 'Allow', exact: true }).click()
  await expect(accountsSection(page)).toContainText('Das Konto wurde verbunden.')
  await expect(card).not.toContainText('Der Zugriff ist abgelaufen')
})
