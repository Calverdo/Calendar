import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import {
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  showCalendar,
  showView,
  test,
  type TestUser,
} from './helpers.ts'

const linkField = (page: Page, label: string) => page.getByRole('textbox', { name: label, exact: true })

const importFile = (page: Page, name: string, content: string) =>
  page
    .locator('label', { hasText: '.ics-Datei importieren' })
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: 'text/calendar', buffer: Buffer.from(content) })

const personalSettings = async (user: TestUser, tab: string) => {
  const { data } = await api<{ id: string; kind: string }[]>(user, 'GET', '/calendars')
  return `/calendars/${data.find(({ kind }) => kind === 'personal')!.id}/settings?tab=${tab}`
}

const titlesOf = async (user: TestUser, calendarId: string) =>
  (await api<{ title: string }[]>(user, 'GET', `/events?from=2000-01-01&to=2100-01-01&calendarId=${calendarId}`)).data
    .map(({ title }) => title)
    .sort()

test('shares the calendar read-only with a public link and turns it off again', async ({ browser, page: guest }) => {
  const anna = await createUser('Anna')
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Konzert' }))
  const page = await openAs(browser, anna)
  await page.goto(await personalSettings(anna, 'general'))
  await page.getByRole('button', { name: 'Öffentlichen Link erstellen' }).click()
  const link = await linkField(page, 'Öffentlicher Link').inputValue()
  expect(link).toContain('/shared/')

  await guest.goto(link)
  await expect(guest.locator('.activeCalendarMeta')).toHaveText('Nur lesen')
  await guest.locator('.segment', { hasText: 'Woche' }).click()
  await expect(guest.locator('.eventOpen[aria-label^="Konzert,"]')).toHaveCount(1)
  await expect(guest.getByRole('button', { name: 'Neuer Termin', exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: 'Freigabe beenden' }).click()
  await expect(linkField(page, 'Öffentlicher Link')).toHaveCount(0)
  await guest.reload()
  await expect(guest.getByRole('alert')).toHaveText(
    'Dieser Kalender ist nicht freigegeben oder der Link wurde abgeschaltet.',
  )
})

test('offers a subscription link that another calendar can subscribe to', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Konzert' }))
  const page = await openAs(browser, anna)
  await page.goto(await personalSettings(anna, 'exchange'))
  await page.getByRole('button', { name: 'Abo-Link erstellen' }).click()
  const feed = await linkField(page, 'Abo-Link').inputValue()
  const response = await fetch(feed)
  expect(response.headers.get('content-type')).toContain('text/calendar')
  expect(await response.text()).toContain('SUMMARY:Konzert')

  const benPage = await openAs(browser, ben)
  await benPage.goto('/settings?tab=connections')
  const section = benPage.locator('section', { has: benPage.getByRole('heading', { name: 'Abonnierte Kalender' }) })
  await section.getByLabel('Kalenderadresse (iCal)').fill(feed)
  await section.getByLabel('Name', { exact: true }).fill('Annas Kalender')
  await section.getByRole('button', { name: 'Abonnieren' }).click()
  await expect(section).toContainText('Bitte gib eine Adresse mit https:// oder webcal:// ein.')

  const subscribed = await api(ben, 'POST', '/external-calendars', { name: 'Annas Kalender', url: feed })
  expect(subscribed.status).toBe(201)
  await benPage.reload()
  await expect(section.getByText('Annas Kalender')).toBeVisible()
  await benPage.goto('/')
  await showView(benPage, 'Woche')
  await expect(benPage.locator('.eventOpen[aria-label^="Konzert,"]')).toHaveCount(1)
  await createTeamCalendar(ben, 'Verein')
  await benPage.reload()
  await showCalendar(benPage, 'Verein')
  await expect(benPage.locator('.headerTitle')).toBeVisible()
  await expect(benPage.locator('.eventOpen[aria-label^="Konzert,"]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Abo beenden' }).click()
  await expect(linkField(page, 'Abo-Link')).toHaveCount(0)
  expect((await fetch(feed)).status).toBe(404)
})

test(
  'exports the calendar as an iCalendar file and updates events on import',
  { tag: '@engines' },
  async ({ browser }) => {
    const anna = await createUser('Anna')
    const { data: calendar } = await api<{ id: string }>(anna, 'POST', '/calendars', { name: 'Chor' })
    await api(anna, 'POST', '/events', eventInput(calendar.id, { title: 'Konzert' }))
    const page = await openAs(browser, anna)
    await page.goto(`/calendars/${calendar.id}/settings?tab=exchange`)
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Als .ics exportieren' }).click(),
    ])
    expect(download.suggestedFilename()).toBe('Chor.ics')
    const file = await readFile((await download.path())!, 'utf8')
    expect(file).toContain('BEGIN:VCALENDAR')
    expect(file).toContain('SUMMARY:Konzert')

    const probe = [
      'BEGIN:VEVENT',
      'UID:import-e2e-probe@example.com',
      'DTSTAMP:20260101T000000Z',
      'DTSTART:20270115T090000Z',
      'DTEND:20270115T100000Z',
      'SUMMARY:Probe',
      'END:VEVENT',
    ].join('\r\n')
    const changed = file
      .replace('SUMMARY:Konzert', 'SUMMARY:Konzert (verlegt)')
      .replace('END:VCALENDAR', `${probe}\r\nEND:VCALENDAR`)
    await importFile(page, 'kalender.ics', changed)
    await expect(page.getByText('1 hinzugefügt, 1 aktualisiert.')).toBeVisible()
    expect(await titlesOf(anna, calendar.id)).toEqual(['Konzert (verlegt)', 'Probe'])

    await importFile(page, 'kaputt.ics', 'kein Kalender')
    await expect(page.getByText('Die Datei ist keine gültige iCalendar-Datei.')).toBeVisible()
  },
)

test('imports events with attendees without inviting them', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const { data: calendar } = await api<{ id: string }>(anna, 'POST', '/calendars', { name: 'Archiv' })
  const page = await openAs(browser, anna)
  await page.goto(`/calendars/${calendar.id}/settings?tab=exchange`)
  await expect(page.getByText('Teilnehmer bekommen dabei keine E-Mail.')).toBeVisible()
  const file = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Test//Test//DE',
    'BEGIN:VEVENT',
    'UID:import-with-attendees@example.com',
    'DTSTAMP:20260101T000000Z',
    'DTSTART:20270115T090000Z',
    'DTEND:20270115T100000Z',
    'SUMMARY:Altes Treffen',
    `ATTENDEE;CN=Ben;PARTSTAT=ACCEPTED:mailto:${ben.email}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  await importFile(page, 'archiv.ics', file)
  await expect(page.getByText('1 hinzugefügt')).toBeVisible()
  await importFile(page, 'archiv.ics', file.replace('Altes Treffen', 'Altes Treffen (neu)'))
  await expect(page.getByText('1 aktualisiert')).toBeVisible()
  expect(await titlesOf(anna, calendar.id)).toEqual(['Altes Treffen (neu)'])

  const { data: mails } = await api<{ to: string; subject: string }[]>(null, 'GET', '/dev/mails')
  expect(mails.filter(({ to, subject }) => to === ben.email && subject.includes('Altes Treffen'))).toEqual([])
  const { data: inbox } = await api<{ unread: number }>(ben, 'GET', '/notifications')
  expect(inbox.unread).toBe(0)
})
