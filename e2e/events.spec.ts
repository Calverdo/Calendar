import {
  addDays,
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  openNewEvent,
  showCalendar,
  showView,
  test,
  today,
} from './helpers.ts'

test('creates, edits and deletes an event', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  const page = await openAs(browser, user)
  let dialog = await openNewEvent(page)
  await dialog.locator('input[name=title]').fill('Training')
  await dialog.locator('input[name=startDate]').fill(today())
  await dialog.locator('input[name=start]').fill('10:00')
  await dialog.locator('input[name=endDate]').fill(today())
  await dialog.locator('input[name=end]').fill('11:30')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.locator('.eventOpen[aria-label^="Training,"]')).toHaveCount(1)

  dialog = await openEvent(page, 'Training')
  await dialog.locator('input[name=title]').fill('Training (verlegt)')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.locator('.eventOpen[aria-label^="Training (verlegt),"]')).toHaveCount(1)

  dialog = await openEvent(page, 'Training (verlegt)')
  await dialog.getByRole('button', { name: 'Löschen' }).click()
  await expect(page.locator('.eventOpen[aria-label^="Training (verlegt),"]')).toHaveCount(0)
  await page.locator('.undoNoticeAction').click()
  await expect(page.locator('.eventOpen[aria-label^="Training (verlegt),"]')).toHaveCount(1)
})

test('changes only one occurrence of a series', async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', {
    ...eventInput('personal', { title: 'Lauftreff' }),
    recurrence: { frequency: 'daily', interval: 1, weekdays: [], monthlyMode: 'dayOfMonth', until: null, count: 3 },
  })
  const page = await openAs(browser, user)
  await showView(page, 'Woche')
  const dialog = await openEvent(page, 'Lauftreff')
  await dialog.locator('input[name=title]').fill('Lauftreff (Wald)')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Nur dieser Termin' }).click()
  await expect(page.locator('.eventOpen[aria-label^="Lauftreff (Wald),"]')).toHaveCount(1)
  const { data } = await api<{ title: string }[]>(
    user,
    'GET',
    `/events?from=${today()}&to=2099-01-01&calendarId=personal`,
  )
  expect(data.map((event) => event.title).sort()).toContain('Lauftreff (Wald)')
})

test(
  'creates a weekly series in the dialog and deletes it from one occurrence on',
  { tag: '@engines' },
  async ({ browser }) => {
    const user = await createUser('Anna')
    const page = await openAs(browser, user)
    await showView(page, 'Monat')
    await page.getByRole('button', { name: 'Neuer Termin', exact: true }).click()
    const dialog = page.locator('dialog[open]')
    await dialog.locator('input[name=title]').fill('Chorprobe')
    await dialog.locator('input[name=startDate]').fill(today())
    await dialog.locator('input[name=start]').fill('18:00')
    await dialog.locator('input[name=endDate]').fill(today())
    await dialog.locator('input[name=end]').fill('19:30')
    await dialog.getByRole('tab', { name: 'Wiederholung' }).click()
    await dialog.locator('select[name=recurrenceFrequency]').selectOption('weekly')
    await dialog.locator('select[name=recurrenceEnds]').selectOption('count')
    await dialog.locator('input[name=recurrenceCount]').fill('3')
    await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()

    await expect
      .poll(async () => {
        const { data } = await api<{ title: string; recurrence: { frequency: string; count: number } | null }[]>(
          user,
          'GET',
          `/events?from=${today()}&to=${addDays(today(), 60)}&calendarId=personal`,
        )
        return data.find(({ title }) => title === 'Chorprobe')?.recurrence
      })
      .toMatchObject({ frequency: 'weekly', count: 3 })

    await showView(page, 'Agenda')
    const occurrences = page.locator('[data-event-target]', { hasText: 'Chorprobe' })
    await expect(occurrences).toHaveCount(3)
    await occurrences.nth(1).click()
    await page.locator('.eventPeekOpen').click()
    await page.locator('dialog[open]').getByRole('button', { name: 'Löschen' }).click()
    await page.locator('dialog[open]').getByRole('button', { name: 'Dieser und alle folgenden' }).click()
    await expect(occurrences).toHaveCount(1)
  },
)

test('invites a team member as attendee from the dialog', async ({ browser }) => {
  const anna = await createUser('Anna')
  const ben = await createUser('Ben')
  const calendarId = await createTeamCalendar(anna, 'Verein', [ben])
  await api(anna, 'POST', '/events', eventInput(calendarId, { title: 'Sitzung' }))
  const page = await openAs(browser, anna)
  await showCalendar(page, 'Verein')
  await showView(page, 'Woche')
  const dialog = await openEvent(page, 'Sitzung')
  await dialog.getByRole('tab', { name: 'Teilnehmer' }).click()
  await dialog.locator('select[name=addAttendee]').selectOption(ben.email)
  await expect(dialog.getByRole('button', { name: 'Ben entfernen' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()

  const benPage = await openAs(browser, ben)
  const bell = benPage.locator('.notificationButton')
  await expect(bell.locator('.notificationBadge')).toHaveText('1')
  await bell.click()
  await expect(benPage.locator('.notificationItem', { hasText: 'Anna hat dich zu „Sitzung“ eingeladen' })).toBeVisible()
})

test('shows an event of another time zone at the local time', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { timeZone: 'Europe/Berlin' })
  const day = addDays(today(), 1)
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', {
      title: 'Call New York',
      timeZone: 'America/New_York',
      startDate: day,
      endDate: day,
      start: '09:00',
      end: '10:00',
    }),
  )
  const page = await openAs(browser, user)
  await page.goto(`/?date=${day}&view=day`)
  const label = await page.locator('.eventOpen[aria-label^="Call New York,"]').getAttribute('aria-label')
  expect(label).toMatch(/15:00/)
  const dialog = await openEvent(page, 'Call New York')
  await expect(dialog.locator('select[name=timeZone]')).toHaveValue('America/New_York')
  await expect(dialog.locator('input[name=start]')).toHaveValue('09:00')
})
