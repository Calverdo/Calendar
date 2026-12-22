import { api, createUser, expect, PASSWORD, test } from './helpers.ts'

test('signs in with email and password and signs out again', { tag: '@engines' }, async ({ page }) => {
  const user = await createUser('Anna')
  await page.goto('/login')
  await page.getByLabel('E-Mail').fill(user.email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click()
  await expect(page.locator('.headerTitle')).toBeVisible()
  await page.locator('.accountButton').click()
  await expect(page.getByText(user.email)).toBeVisible()
  await page.getByRole('button', { name: 'Abmelden' }).click()
  await expect(page.locator('.accountButton')).toHaveCount(0)
})

test('works without an account in local mode', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuer Termin', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=title]').fill('Ohne Konto')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.getByText('Ohne Konto')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Ohne Konto')).toBeVisible()
})

test('moves events, tasks and templates from this browser into the account on sign-in', async ({ page }) => {
  const user = await createUser('Lena')
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuer Termin', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=title]').fill('Lokaler Termin')
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.getByText('Lokaler Termin')).toBeVisible()
  const stamp = new Date().toISOString()
  await page.evaluate((createdAt) => {
    localStorage.setItem(
      'calendar.tasks.v1',
      JSON.stringify([
        {
          id: 'local-task',
          calendarId: 'personal',
          title: 'Lokale Aufgabe',
          estimateMinutes: 60,
          checklist: [{ id: 'i1', title: 'Erster Schritt', done: false }],
          createdAt,
          updatedAt: createdAt,
        },
      ]),
    )
    const events = JSON.parse(localStorage.getItem('calendar.events.v1') ?? '[]')
    localStorage.setItem(
      'calendar.events.v1',
      JSON.stringify([
        ...events,
        { ...events[0], id: 'local-block', uid: 'local-block', title: 'Block', taskId: 'local-task' },
      ]),
    )
    localStorage.setItem(
      'calendar.templates.v1',
      JSON.stringify([
        { id: 'local-template', kind: 'event', name: 'Sport', content: { title: 'Sport', durationMinutes: 90 } },
      ]),
    )
  }, stamp)

  await page.goto('/login')
  await page.getByLabel('E-Mail').fill(user.email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click()
  const prompt = page.getByRole('dialog', { name: 'Lokale Daten übernehmen?' })
  await expect(prompt).toContainText('2 Termine, eine Aufgabe und eine Vorlage')
  await prompt.getByRole('button', { name: 'In mein Konto übernehmen' }).click()
  await expect(prompt).toHaveCount(0)

  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  const tasks = (
    await api<{ id: string; title: string; checklist: { title: string }[] }[]>(
      user,
      'GET',
      `/tasks?calendarId=${calendarId}`,
    )
  ).data
  expect(tasks).toMatchObject([{ title: 'Lokale Aufgabe', checklist: [{ title: 'Erster Schritt' }] }])
  const events = (
    await api<{ title: string; taskId: string | null }[]>(
      user,
      'GET',
      '/events?from=2000-01-01&to=2100-01-01&calendarId=personal',
    )
  ).data
  expect(events.map(({ title, taskId }) => [title, taskId]).sort()).toEqual([
    ['Block', tasks[0].id],
    ['Lokaler Termin', null],
  ])
  expect((await api<{ name: string }[]>(user, 'GET', '/templates')).data.map(({ name }) => name)).toEqual(['Sport'])
  expect(
    await page.evaluate(() => [
      localStorage.getItem('calendar.tasks.v1'),
      localStorage.getItem('calendar.templates.v1'),
    ]),
  ).toEqual(['[]', '[]'])
})

test('moves settings of the browser into a new account without replacing choices made there', async ({ page }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { theme: 'light' })
  await page.goto('/')
  await expect(page.locator('.headerTitle')).toBeVisible()
  await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('calendar.preferences.v1') ?? '{}')
    localStorage.setItem(
      'calendar.preferences.v1',
      JSON.stringify({ ...stored, theme: 'dark', defaultView: 'month', showSecondTimeZone: true }),
    )
  })
  await page.goto('/login')
  await page.getByLabel('E-Mail').fill(user.email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click()
  const prompt = page.getByRole('dialog', { name: 'Lokale Daten übernehmen?' })
  await expect(prompt).toContainText('deine Einstellungen')
  await prompt.getByRole('button', { name: 'In mein Konto übernehmen' }).click()
  await expect(prompt).toHaveCount(0)
  expect((await api(user, 'GET', '/preferences')).data).toMatchObject({
    theme: 'light',
    defaultView: 'month',
    showSecondTimeZone: true,
  })
  await page.reload()
  await expect(page.locator('.headerTitle')).toBeVisible()
  await expect(prompt).toHaveCount(0)
})
