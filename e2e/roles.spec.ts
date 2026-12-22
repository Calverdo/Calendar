import {
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  PASSWORD,
  showCalendar,
  showView,
  test,
  uniqueEmail,
} from './helpers.ts'

type Mail = { to: string; link: string }
type StoredEvent = { title: string; color: string; attendees: { email: string; status: string }[]; reminders: number[] }

const eventsOf = async (user: Parameters<typeof api>[0], calendarId: string) =>
  (await api<StoredEvent[]>(user, 'GET', `/events?from=2026-01-01&to=2030-12-31&calendarId=${calendarId}`)).data

test('members answer and set reminders for events of others but cannot change them', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Verein', [ben], 'member')
  await api(
    anna,
    'POST',
    '/events',
    eventInput(calendarId, {
      title: 'Training',
      attendees: [{ email: ben.email, name: 'Ben', status: 'needsAction' }],
    }),
  )
  const page = await openAs(browser, ben)
  await showCalendar(page, 'Verein')
  await showView(page, 'Woche')

  await page.locator('.eventOpen[aria-label^="Training,"]').first().click()
  const peek = page.locator('.eventPeek')
  await expect(peek.getByRole('button', { name: 'Löschen' })).toHaveCount(0)
  await peek.getByRole('button', { name: 'Ja', exact: true }).click()
  await expect.poll(async () => (await eventsOf(ben, calendarId))[0].attendees[0].status).toBe('accepted')
  await peek.getByRole('button', { name: 'Details' }).click()

  const dialog = page.locator('dialog[open]')
  await expect(dialog.locator('input[name=title]')).toBeDisabled()
  await expect(dialog.getByRole('button', { name: 'Löschen' })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Speichern' })).toHaveCount(0)
  await dialog.locator('select[name=reminder]').selectOption('30')
  await dialog.getByRole('button', { name: 'Speichern' }).click()
  await expect(dialog).toHaveCount(0)
  expect((await eventsOf(ben, calendarId))[0].reminders).toEqual([30])
})

test('new events start with the colour of their calendar and the end follows the start', async ({ browser }) => {
  const anna = await createUser('Anna')
  const { data: calendar } = await api<{ id: string }>(anna, 'POST', '/calendars', { name: 'Chor', color: 'green' })
  const page = await openAs(browser, anna)
  await showCalendar(page, 'Chor')
  await page.locator('.headerCreate > .iconButton').click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=title]').fill('Probe')
  await dialog.locator('input[name=start]').fill('10:00')
  await dialog.locator('input[name=end]').fill('11:30')
  await dialog.locator('input[name=endDate]').fill(await dialog.locator('input[name=startDate]').inputValue())
  await dialog.locator('input[name=start]').fill('19:00')
  await expect(dialog.locator('input[name=end]')).toHaveValue('20:30')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  expect((await eventsOf(anna, calendar.id))[0].color).toBe('green')
})

test('changes the email address after confirming the new one', async ({ browser }) => {
  const user = await createUser('Anna')
  const next = uniqueEmail('anna-neu')
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=account')
  await page.getByRole('button', { name: 'E-Mail-Adresse ändern …' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=email]').fill(next)
  await dialog.locator('input[name=password]').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Bestätigungslink senden' }).click()
  await expect(page.getByText(`Wir haben einen Link an ${next} geschickt.`, { exact: false })).toBeVisible()
  await expect(page.locator('.settingValue')).toContainText(user.email)

  const { link } = (await api<Mail[]>(null, 'GET', '/dev/mails')).data.find(({ to }) => to === next)!
  await page.goto(new URL(link).pathname + new URL(link).search)
  await expect(page.getByText('Deine E-Mail-Adresse ist bestätigt.')).toBeVisible()
  await page.goto('/settings?tab=account')
  await expect(page.locator('.settingValue')).toContainText(next)
})

test('guests have settings, export and trash, and tabs of an account lead to the sign-in', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  const menu = page.locator('dialog[open]')
  await expect(menu.getByText('Papierkorb')).toBeVisible()
  await menu.getByText('Einstellungen', { exact: true }).click()
  await page.getByRole('tab', { name: 'Darstellung' }).click()
  await page.locator('.segment', { hasText: 'Dunkel' }).click()
  await expect(page.locator('[data-theme="dark"]')).toHaveCount(1)
  await expect(page.getByRole('tab', { name: 'Konto' })).toHaveCount(0)
  await page.goto('/settings?tab=invitations')
  await expect(page).toHaveURL(/\/login\?redirect=/)
})
