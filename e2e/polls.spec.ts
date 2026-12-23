import type { Page } from '@playwright/test'
import {
  addDays,
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  newPageAs,
  openAs,
  showCalendar,
  showView,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type Mail = { to: string; subject: string }
type ListedPoll = {
  id: string
  token: string
  invitees?: string[]
  status: string
  options: { id: string; date: string; start: string }[]
  responses: { name: string; email: string | null; isUser: boolean; votes: Record<string, string> }[]
}
type ListedEvent = { title: string; startDate: string; start: string; attendees: { email: string }[] }

const pollsOf = async (user: TestUser) => (await api<ListedPoll[]>(user, 'GET', '/polls')).data

const mailsTo = async (to: string) =>
  (await api<Mail[]>(null, 'GET', '/dev/mails')).data.filter((mail) => mail.to === to).map((mail) => mail.subject)

const openMenuItem = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  await page.getByRole('button', { name }).click()
}

const vote = (page: Page, index: number, answer: 'Ja' | 'Vielleicht' | 'Nein') =>
  page.locator('.pollVote').nth(index).getByRole('button', { name: answer, exact: true }).click()

const createPoll = (user: TestUser, values: Record<string, unknown>) =>
  api<ListedPoll>(user, 'POST', '/polls', {
    calendarId: 'personal',
    durationMinutes: 30,
    timeZone: 'Europe/Berlin',
    options: [1, 2].map((days) => ({ date: addDays(today(), days), start: '09:00' })),
    ...values,
  })

test('creates a poll, collects answers and fixes the time', async ({ browser }) => {
  const anna = await createUser('Anna')
  const page = await openAs(browser, anna)
  await openMenuItem(page, 'Terminumfragen')
  const modal = page.locator('dialog[open]')
  await expect(modal.getByText('In diesem Kalender gibt es noch keine Umfragen.')).toBeVisible()
  await modal.getByRole('button', { name: 'Neue Umfrage' }).click()
  await modal.locator('input[name=pollTitle]').fill('Planung')
  await modal.locator('input[name=pollLocation]').fill('Raum 5')
  await modal.getByLabel('Datum der 1. Zeit').fill(addDays(today(), 3))
  await modal.getByLabel('Beginn der 1. Zeit').fill('10:00')
  await modal.getByLabel('Datum der 2. Zeit').fill(addDays(today(), 3))
  await modal.getByLabel('Beginn der 2. Zeit').fill('10:00')
  await modal.getByRole('button', { name: 'Umfrage anlegen' }).click()
  await expect(modal.locator('.errorText')).toHaveText('Jede Zeit darf nur einmal vorkommen.')
  await modal.getByLabel('Datum der 2. Zeit').fill(addDays(today(), 4))
  await modal.getByRole('button', { name: 'Zeit hinzufügen' }).click()
  await expect(modal.getByLabel('Datum der 3. Zeit')).toHaveValue(addDays(today(), 5))
  await modal.getByRole('button', { name: 'Umfrage anlegen' }).click()
  await expect(modal.getByRole('heading', { name: 'Planung' })).toBeVisible()
  const link = await modal.locator('input.feedUrl').inputValue()
  expect(new URL(link).pathname).toMatch(/^\/poll\//)
  const [created] = await pollsOf(anna)
  expect(created.options.map(({ date }) => date)).toEqual([3, 4, 5].map((days) => addDays(today(), days)))

  await modal.getByLabel('E-Mail-Adressen').fill('gast@example.com, falsch')
  await modal.getByRole('button', { name: 'Senden', exact: true }).click()
  await expect(modal.getByText('„falsch“ ist keine gültige E-Mail-Adresse.')).toBeVisible()
  await modal.getByLabel('E-Mail-Adressen').fill('gast@example.com')
  await modal.getByRole('button', { name: 'Senden', exact: true }).click()
  await expect(modal.getByRole('status')).toHaveText('An 1 Adresse gesendet.')
  await expect.poll(() => mailsTo('gast@example.com')).toContain('Wann passt es dir? Planung')

  const guestContext = await browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin' })
  const guest = await guestContext.newPage()
  await guest.goto(new URL(link).pathname)
  await expect(guest.getByRole('heading', { name: 'Planung' })).toBeVisible()
  await expect(guest.getByText('Umfrage von Anna')).toBeVisible()
  await guest.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(guest.getByText('Bitte beantworte mindestens eine Zeit.')).toBeVisible()
  await vote(guest, 0, 'Ja')
  await vote(guest, 1, 'Vielleicht')
  await vote(guest, 2, 'Nein')
  await guest.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(guest.getByText('Bitte gib deinen Namen ein.')).toBeVisible()
  await guest.getByLabel('Dein Name').fill('Gast')
  await guest.getByLabel('E-Mail (freiwillig)').fill('gast@example.com')
  await expect(guest.locator('.privacyNotice')).toContainText('Wie deine Angaben verarbeitet werden, erfährst du hier:')
  await expect(guest.locator('.privacyNotice').getByRole('link')).toHaveAttribute(
    'href',
    'https://calverdo.example/privacy',
  )
  await guest.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(guest.getByRole('status')).toContainText('deine Antwort ist gespeichert')

  await guest.reload()
  await expect(guest.getByRole('button', { name: 'Antwort ändern' })).toBeVisible()
  await expect(guest.getByLabel('Dein Name')).toHaveValue('Gast')
  await expect(guest.locator('.pollVote').nth(0).getByRole('button', { name: 'Ja', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await vote(guest, 1, 'Ja')
  await guest.getByRole('button', { name: 'Antwort ändern' }).click()
  await expect(guest.getByRole('status')).toContainText('deine Antwort ist gespeichert')
  await expect
    .poll(async () => (await pollsOf(anna))[0].responses.map(({ name, votes }) => [name, Object.values(votes)]))
    .toEqual([['Gast', ['yes', 'yes', 'no']]])

  const ben = await createUser('Ben')
  const benPage = await newPageAs(browser, ben)
  await benPage.goto(new URL(link).pathname)
  await expect(benPage.getByText('Du antwortest als Ben.')).toBeVisible()
  await expect(benPage.getByLabel('Dein Name')).toHaveCount(0)
  await expect(benPage.locator('.pollVote').first()).toContainText('1× Ja')
  await vote(benPage, 1, 'Vielleicht')
  await benPage.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(benPage.getByRole('status')).toContainText('deine Antwort ist gespeichert')
  await expect
    .poll(async () => (await pollsOf(anna))[0].responses.map(({ name, isUser }) => [name, isUser]))
    .toEqual([
      ['Gast', false],
      ['Ben', true],
    ])

  await modal.getByRole('button', { name: 'Alle Umfragen' }).click()
  await modal.getByRole('button', { name: /Planung/ }).click()
  const second = modal.locator('.pollResult').nth(1)
  await expect(second.locator('.badge')).toHaveText('Meiste Stimmen')
  await expect(second).toContainText('Ja: Gast')
  await expect(second).toContainText('Vielleicht: Ben')
  await second.getByRole('button', { name: 'Diese Zeit wählen' }).click()
  const confirm = page.locator('dialog[open]', { has: page.getByRole('heading', { name: 'Diese Zeit festlegen?' }) })
  await confirm.getByRole('button', { name: 'Diese Zeit wählen' }).click()
  await expect(modal.locator('.pollChosen')).toContainText('Festgelegt:')
  await expect(modal.getByRole('button', { name: 'Diese Zeit wählen' })).toHaveCount(0)

  const { data: events } = await api<ListedEvent[]>(
    anna,
    'GET',
    '/events?from=2000-01-01&to=2100-01-01&calendarId=personal',
  )
  expect(events.map(({ title, startDate, start, attendees }) => [title, startDate, start, attendees.length])).toEqual([
    ['Planung', addDays(today(), 4), '10:00', 2],
  ])
  await expect.poll(() => mailsTo('gast@example.com')).toContain('Anna hat dich zu „Planung“ eingeladen')

  await guest.reload()
  await expect(guest.getByRole('heading', { name: 'Die Zeit steht fest' })).toBeVisible()
  await expect(guest.getByRole('button', { name: 'Antwort ändern' })).toHaveCount(0)
  const late = await api(null, 'POST', `/poll/${created.token}/responses`, {
    name: 'Spät',
    votes: { [created.options[0].id]: 'yes' },
  })
  expect(late.status).toBe(409)
  await guestContext.close()
})

test('keeps answers private and renews the link', async ({ browser }) => {
  const anna = await createUser('Anna')
  const { data: poll } = await createPoll(anna, {
    calendarId: 'personal',
    title: 'Geheim',
    showResults: false,
  })
  await api(null, 'POST', `/poll/${poll.token}/responses`, {
    name: 'Eva',
    email: 'eva@example.com',
    votes: { [poll.options[0].id]: 'yes' },
  })
  const { data: shown } = await api<{ responses: unknown[]; responseCount: number; mine: unknown }>(
    null,
    'GET',
    `/poll/${poll.token}`,
  )
  expect(shown).toMatchObject({ responses: [], responseCount: 1, mine: null })
  expect(JSON.stringify(shown)).not.toContain('eva@example.com')

  const page = await openAs(browser, anna)
  await openMenuItem(page, 'Terminumfragen')
  const modal = page.locator('dialog[open]')
  await modal.getByRole('button', { name: /Geheim/ }).click()
  await expect(modal.locator('.itemRow', { hasText: 'Eva' })).toContainText('eva@example.com')
  await expect(modal.getByRole('tab', { name: 'Ergebnis (1)' })).toHaveAttribute('aria-selected', 'true')
  await modal.getByRole('tab', { name: 'Einladen' }).click()
  await expect(modal.getByText('Mitglieder des Teams')).toHaveCount(0)
  await modal.getByRole('button', { name: 'Neuer Link' }).click()
  await page
    .locator('dialog[open]', { has: page.getByRole('heading', { name: 'Neuen Link erstellen?' }) })
    .getByRole('button', { name: 'Neuer Link' })
    .click()
  await expect.poll(async () => (await pollsOf(anna))[0].token).not.toBe(poll.token)
  expect((await api(null, 'GET', `/poll/${poll.token}`)).status).toBe(404)

  await modal.getByRole('button', { name: 'Umfrage löschen' }).click()
  await page
    .locator('dialog[open]', { has: page.getByRole('heading', { name: 'Umfrage löschen?' }) })
    .getByRole('button', { name: 'Umfrage löschen' })
    .click()
  await expect(modal.getByText('In diesem Kalender gibt es noch keine Umfragen.')).toBeVisible()
  expect(await pollsOf(anna)).toEqual([])
})

test('invites all or chosen members of a team calendar', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const carla = await createUser('Carla')
  const dora = await createUser('Dora')
  await createTeamCalendar(anna, 'Projekt', [ben, carla, dora])
  const page = await openAs(browser, anna)
  await showCalendar(page, 'Projekt')
  await openMenuItem(page, 'Terminumfragen')
  const modal = page.locator('dialog[open]')
  await modal.getByRole('button', { name: 'Neue Umfrage' }).click()
  await modal.locator('input[name=pollTitle]').fill('Kickoff')
  await modal.getByRole('button', { name: 'Umfrage anlegen' }).click()
  await expect(modal.getByRole('tab', { name: 'Einladen' })).toHaveAttribute('aria-selected', 'true')
  const members = modal.getByRole('region', { name: 'Mitglieder des Teams' })
  await expect(members.locator('.memberOption')).toHaveCount(3)
  await expect(members.locator('.memberOption', { hasText: 'Anna' })).toHaveCount(0)

  await members.locator('.memberOption', { hasText: 'Ben' }).click()
  await members.getByRole('button', { name: 'Ausgewählte einladen (1)' }).click()
  await expect(members.getByRole('status')).toHaveText('An 1 Mitglied gesendet.')
  await expect(members.locator('.memberOption', { hasText: 'Ben' }).locator('.badge')).toHaveText('Eingeladen')
  await expect.poll(() => mailsTo(ben.email)).toContain('Wann passt es dir? Kickoff')

  await members.getByRole('button', { name: 'Alle einladen (2)' }).click()
  await expect(members.getByRole('status')).toHaveText('An 2 Mitglieder gesendet.')
  await expect(members.getByRole('button', { name: 'Alle sind eingeladen' })).toBeDisabled()
  await expect.poll(async () => (await pollsOf(anna))[0].invitees?.length).toBe(3)
  expect((await mailsTo(ben.email)).filter((subject) => subject === 'Wann passt es dir? Kickoff')).toHaveLength(1)
  await expect.poll(() => mailsTo(dora.email)).toContain('Wann passt es dir? Kickoff')

  const [poll] = await pollsOf(anna)
  await api(carla, 'POST', `/poll/${poll.token}/responses`, { votes: { [poll.options[0].id]: 'yes' } })
  await modal.getByRole('tab', { name: /Ergebnis/ }).click()
  await modal.getByRole('button', { name: 'Alle Umfragen' }).click()
  await modal.getByRole('button', { name: /Kickoff/ }).click()
  await modal.getByRole('tab', { name: 'Einladen' }).click()
  await expect(members.locator('.memberOption', { hasText: 'Carla' }).locator('.badge')).toHaveText('Hat geantwortet')
})

test('notifies invited members and lets them answer in the calendar', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Projekt', [ben])
  const { data: poll } = await createPoll(anna, {
    calendarId,
    title: 'Retro',
  })
  const outsider = await createUser('Olga')
  expect((await api(outsider, 'GET', `/polls/${poll.id}/invitation`)).status).toBe(404)
  await api(anna, 'POST', `/polls/${poll.id}/invite`, { emails: [ben.email] })

  const page = await openAs(browser, ben)
  const bell = page.locator('.notificationButton')
  await expect(bell.locator('.notificationBadge')).toHaveText('1')
  await bell.click()
  await page
    .locator('.notificationItem', { hasText: 'Anna fragt, wann dir „Retro“ passt' })
    .locator('.notificationOpen')
    .click()
  const modal = page.locator('dialog[open]')
  await expect(modal.getByRole('heading', { name: 'Retro' })).toBeVisible()
  await expect(modal.getByText('Du antwortest als Ben.')).toBeVisible()
  await modal.locator('.pollVote').nth(1).getByRole('button', { name: 'Ja', exact: true }).click()
  await modal.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(modal.getByRole('status')).toContainText('deine Antwort ist gespeichert')
  await expect
    .poll(async () => (await pollsOf(anna))[0].responses.map(({ name, isUser }) => [name, isUser]))
    .toEqual([['Ben', true]])
  await page.keyboard.press('Escape')
  await expect(page).not.toHaveURL(/poll=/)

  await page.goto(`/?poll=${poll.id}`)
  const again = page.locator('dialog[open]')
  await expect(again.getByRole('button', { name: 'Antwort ändern' })).toBeVisible()
  await expect(again.locator('.pollVote').nth(1).getByRole('button', { name: 'Ja', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await api(anna, 'DELETE', `/polls/${poll.id}`)
  const { data: inbox } = await api<{ notifications: { kind: string }[] }>(ben, 'GET', '/notifications')
  expect(inbox.notifications.filter(({ kind }) => kind === 'pollInvitation')).toEqual([])
})

test('updates invitations and votes live', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Projekt', [ben])
  const { data: poll } = await createPoll(anna, {
    calendarId,
    title: 'Live',
  })
  const annaPage = await openAs(browser, anna)
  await showCalendar(annaPage, 'Projekt')
  await openMenuItem(annaPage, 'Terminumfragen')
  const details = annaPage.locator('dialog[open]')
  await details.getByRole('button', { name: /Live/ }).click()
  await expect(details.getByRole('tab', { name: 'Ergebnis (0)' })).toBeVisible()

  const benPage = await newPageAs(browser, ben)
  await benPage.goto('/')
  const bell = benPage.locator('.notificationButton')
  const { data: before } = await api<{ unread: number }>(ben, 'GET', '/notifications')
  if (before.unread > 0) await expect(bell.locator('.notificationBadge')).toHaveText(String(before.unread))
  else await expect(bell).toBeVisible()
  await api(anna, 'POST', `/polls/${poll.id}/invite`, { emails: [ben.email] })
  await expect(bell.locator('.notificationBadge')).toHaveText(String(before.unread + 1))
  await bell.click()
  await benPage
    .locator('.notificationItem', { hasText: 'Anna fragt, wann dir „Live“ passt' })
    .locator('.notificationOpen')
    .click()
  const answer = benPage.locator('dialog[open]')
  await answer.locator('.pollVote').nth(0).getByRole('button', { name: 'Ja', exact: true }).click()
  await answer.getByRole('button', { name: 'Antwort senden' }).click()
  await expect(answer.getByRole('status')).toContainText('deine Antwort ist gespeichert')

  await expect(details.getByRole('tab', { name: 'Ergebnis (1)' })).toBeVisible()
  await expect(details.locator('.pollResult').nth(0)).toContainText('Ja: Ben')

  await api(null, 'POST', `/poll/${poll.token}/responses`, { name: 'Gast', votes: { [poll.options[0].id]: 'yes' } })
  await expect(answer.locator('.pollVote').nth(0)).toContainText('2× Ja')
  await expect(details.locator('.pollResult').nth(0)).toContainText('Ja: Ben und Gast')

  await details.locator('.pollResult').nth(0).getByRole('button', { name: 'Diese Zeit wählen' }).click()
  await annaPage
    .locator('dialog[open]', { has: annaPage.getByRole('heading', { name: 'Diese Zeit festlegen?' }) })
    .getByRole('button', { name: 'Diese Zeit wählen' })
    .click()
  await expect(answer.getByRole('heading', { name: 'Die Zeit steht fest' })).toBeVisible()
})

test('refreshes the public poll page on its own', async ({ page }) => {
  const anna = await createUser('Anna')
  const { data: poll } = await createPoll(anna, {
    calendarId: 'personal',
    title: 'Offen',
  })
  await page.clock.install()
  await page.goto(`/poll/${poll.token}`)
  await expect(page.locator('.pollVote').nth(0)).toContainText('0× Ja')
  await api(null, 'POST', `/poll/${poll.token}/responses`, { name: 'Eva', votes: { [poll.options[0].id]: 'yes' } })
  await page.clock.fastForward(31_000)
  await expect(page.locator('.pollVote').nth(0)).toContainText('1× Ja')
})

test('shows the time spent per calendar, category and day', async ({ browser }) => {
  const anna = await createUser('Anna')
  await api(
    anna,
    'POST',
    '/events',
    eventInput('personal', { title: 'Arbeit', start: '09:00', end: '10:30', builtinCategories: ['work'] }),
  )
  await api(
    anna,
    'POST',
    '/events',
    eventInput('personal', { title: 'Sport', start: '18:00', end: '19:00', builtinCategories: ['sport'] }),
  )
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Urlaub', allDay: true }))
  const page = await openAs(browser, anna)
  await showView(page, 'Woche')
  await openMenuItem(page, 'Zeitauswertung')
  const modal = page.locator('dialog[open]')
  const tiles = modal.locator('.statsTile')
  await expect(tiles.filter({ hasText: 'Verplante Zeit' })).toContainText('2 Std., 30 Min.')
  await expect(tiles.filter({ hasText: 'Termine mit Uhrzeit' })).toContainText('2')
  await expect(tiles.filter({ hasText: 'Ganztägige Termine' })).toContainText('1')
  const categories = modal.getByRole('region', { name: 'Nach Kategorie' })
  await expect(categories.locator('.statsBar').first()).toContainText('Arbeit')
  await expect(categories.locator('.statsBar').first()).toContainText('1 Std., 30 Min.')
  await expect(modal.getByRole('region', { name: 'Nach Tag' }).locator('.statsBar')).toHaveCount(7)
  await modal.getByRole('button', { name: 'Jahr', exact: true }).click()
  await expect(modal.getByRole('region', { name: 'Nach Monat' }).locator('.statsBar')).toHaveCount(12)
  await modal.getByRole('button', { name: 'Nächster Zeitraum' }).click()
  await expect(modal.getByText('In diesem Zeitraum gibt es keine Termine mit Uhrzeit.')).toBeVisible()
  await modal.getByRole('button', { name: 'Heute' }).click()
  await expect(tiles.filter({ hasText: 'Verplante Zeit' })).toContainText('2 Std., 30 Min.')
})
