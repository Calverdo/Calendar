import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  addDays,
  api,
  createTeamCalendar,
  createUser,
  eventInput,
  expect,
  openAs,
  openEvent,
  showCalendar,
  showView,
  test,
  today,
  uniqueEmail,
} from './helpers.ts'

test.describe.configure({ timeout: 120_000 })

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const FINISH_ANIMATIONS = `Promise.all(
  [document, ...[...document.querySelectorAll('*')].map((element) => element.shadowRoot).filter(Boolean)]
    .flatMap((root) => root.getAnimations())
    .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    .map((animation) => animation.finished.catch(() => undefined)),
)`

type Finding = { screen: string; rule: string; impact: string | null | undefined; targets: string[] }

const auditor = () => {
  const findings: Finding[] = []
  const audit = async (page: Page, screen: string) => {
    await page.waitForLoadState('networkidle')
    await page.evaluate(FINISH_ANIMATIONS)
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
    for (const { id, impact, nodes } of violations)
      findings.push({ screen, rule: id, impact, targets: nodes.slice(0, 5).map((node) => node.target.join(' ')) })
  }
  const verify = () => expect(findings, JSON.stringify(findings, null, 2)).toEqual([])
  return { audit, verify }
}

test('the sign-in and registration pages are accessible', async ({ page }) => {
  const { audit, verify } = auditor()
  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Anmelden', exact: true })).toBeVisible()
  await audit(page, 'login')
  await page.goto('/register')
  await expect(page.getByRole('button', { name: 'Konto erstellen' })).toBeVisible()
  await audit(page, 'register')
  verify()
})

test('the calendar views and the event dialog are accessible', async ({ browser }) => {
  const { audit, verify } = auditor()
  const user = await createUser('Alma')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Zugänglich' }))
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Ganztägig', allDay: true }))
  for (const title of ['Eins', 'Zwei', 'Drei', 'Vier'])
    await api(user, 'POST', '/events', eventInput('personal', { title }))
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  const task = (title: string, dueDate: string | null) =>
    api<{ id: string }>(user, 'POST', '/tasks', {
      calendarId,
      title,
      notes: '',
      dueDate,
      dueTime: null,
      assigneeId: null,
    })
  await task('Offen', today())
  await task('Irgendwann', null)
  await api(user, 'POST', `/tasks/${(await task('Erledigt', today())).data.id}/status`, { status: 'done' })
  const page = await openAs(browser, user)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    for (const view of ['Tag', 'Woche', 'Monat', 'Jahr', 'Agenda', 'Aufgaben'] as const) {
      await showView(page, view)
      await audit(page, `${scheme} view ${view}`)
    }
  }
  await page.emulateMedia({ colorScheme: 'light' })
  await showView(page, 'Woche')
  const dialog = await openEvent(page, 'Zugänglich')
  await audit(page, 'event dialog')
  for (const tab of await dialog.getByRole('tab').all()) {
    await tab.click()
    await audit(page, `event dialog tab ${await tab.textContent()}`)
  }
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Neuer Termin', exact: true }).click()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await audit(page, 'new event dialog')
  await page.keyboard.press('Escape')
  await showView(page, 'Aufgaben')
  await page.getByRole('button', { name: 'Liste', exact: true }).click()
  await page.getByRole('button', { name: 'Erledigte anzeigen (1)' }).click()
  await audit(page, 'task list with done tasks')
  await page.getByRole('button', { name: 'Board', exact: true }).click()
  await audit(page, 'task board')
  await page.locator('.taskOpen', { hasText: 'Offen' }).click()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await audit(page, 'task dialog')
  await page.keyboard.press('Escape')
  await showView(page, 'Woche')
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.getByRole('button', { name: 'Menü öffnen' }).click()
    await expect(page.getByRole('dialog', { name: 'Menü' })).toBeVisible()
    await audit(page, `${scheme} menu`)
    await page.keyboard.press('Escape')
  }
  verify()
})

test('the settings pages are accessible', async ({ browser }) => {
  const { audit, verify } = auditor()
  const user = await createUser('Ada')
  const member = await createUser('Bert')
  const team = await createTeamCalendar(user, 'Vereinsheim', [member])
  const page = await openAs(browser, user)
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/settings')
    const tabs = page.locator('[role=tablist]').first().getByRole('tab')
    await expect(tabs.first()).toBeVisible()
    for (const tab of await tabs.all()) {
      await tab.click()
      await audit(page, `${scheme} settings ${await tab.textContent()}`)
    }
  }
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto(`/calendars/${team}/settings`)
  await expect(page.locator('h1, h2').first()).toBeVisible()
  await audit(page, 'calendar settings')
  await page.goto('/calendars/new')
  await expect(page.locator('h1, h2').first()).toBeVisible()
  await audit(page, 'create calendar')

  const teamId = (await api<{ id: string; teamId: string }[]>(user, 'GET', '/calendars')).data.find(
    ({ id }) => id === team,
  )!.teamId
  const type = await api<{ id: string }>(user, 'POST', `/teams/${teamId}/resource-types`, {
    name: 'Raum',
    fields: [{ name: 'Plätze', kind: 'number' }],
  })
  const room = await api<{ id: string }>(user, 'POST', `/teams/${teamId}/resources`, {
    typeId: type.data.id,
    name: 'Saal',
    approval: true,
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '08:00', end: '18:00' })),
  })
  const date = addDays(today(), 2)
  await api(
    member,
    'POST',
    '/events',
    eventInput(team, { title: 'Probe', startDate: date, endDate: date, resources: [{ resourceId: room.data.id }] }),
  )
  await page.goto(`/calendars/${team}/settings?tab=resources`)
  await expect(page.locator('.resourceRequest')).toBeVisible()
  await page.getByRole('button', { name: 'Ressource hinzufügen' }).click()
  await audit(page, 'resources settings')
  await page.locator('.resourcesSwitch').getByRole('button', { name: 'Typen' }).click()
  await page.getByRole('button', { name: 'Typ hinzufügen' }).click()
  await audit(page, 'resource types settings')
  await page.goto(`/?date=${date}`)
  await showCalendar(page, 'Vereinsheim')
  await expect(page.locator('.eventOpen[aria-label^="Probe,"]').first()).toBeVisible()
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  await page
    .getByRole('dialog', { name: 'Menü' })
    .getByRole('button', { name: /Ressourcen-Belegung/ })
    .click()
  const chooser = page.getByRole('dialog', { name: 'Belegung einer Ressource ansehen' })
  await expect(chooser.getByRole('button', { name: /Saal/ })).toBeVisible()
  await audit(page, 'resource chooser')
  await chooser.getByRole('button', { name: /Saal/ }).click()
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await expect(page.locator(`.day[data-date="${date}"] .eventUsage--full`)).toBeVisible()
    await audit(page, `${scheme} resource bookings`)
  }
  await page.emulateMedia({ colorScheme: 'light' })
  await page.getByRole('region', { name: 'Belegung von Saal' }).getByRole('button', { name: 'Schließen' }).click()
  await page.locator('.eventOpen[aria-label^="Probe,"]').first().click()
  await page.locator('.eventPeekOpen').click()
  await page.locator('dialog[open]').getByRole('tab', { name: 'Details' }).click()
  await expect(page.locator('.resourcePicker')).toBeVisible()
  await audit(page, 'resource picker')
  verify()
})

test('the public pages and the account pages are accessible', async ({ browser, page }) => {
  const { audit, verify } = auditor()
  const anna = await createUser('Anna')
  const { data: calendars } = await api<{ id: string }[]>(anna, 'GET', '/calendars')
  await api(anna, 'POST', '/events', eventInput('personal', { title: 'Öffentlich' }))
  const { data: share } = await api<{ token: string }>(anna, 'POST', `/calendars/${calendars[0].id}/share`)
  const { data: booking } = await api<{ token: string }>(anna, 'POST', `/calendars/${calendars[0].id}/booking-pages`, {
    title: 'Sprechstunde',
    durationMinutes: 30,
    timeZone: 'Europe/Berlin',
    minNoticeMinutes: 0,
    hours: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '10:00', end: '11:00' })),
  })
  const { data: poll } = await api<{ token: string }>(anna, 'POST', '/polls', {
    calendarId: 'personal',
    title: 'Treffen',
    durationMinutes: 30,
    timeZone: 'Europe/Berlin',
    options: [1, 2].map((days) => ({ date: addDays(today(), days), start: '09:00' })),
  })

  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/login')
    await expect(page.getByRole('button', { name: 'Mit Google anmelden' })).toBeVisible()
    await audit(page, `${scheme} login with Google and Microsoft`)
    await page.goto('/forgot-password')
    await expect(page.locator('h1, h2').first()).toBeVisible()
    await audit(page, `${scheme} forgot password`)
    await page.goto(`/shared/${share.token}`)
    await expect(page.getByText('Öffentlich').first()).toBeVisible()
    await audit(page, `${scheme} shared calendar`)
    await page.goto(`/book/${booking.token}`)
    await expect(page.getByRole('heading', { name: 'Sprechstunde' })).toBeVisible()
    await audit(page, `${scheme} booking page`)
    await page.goto(`/poll/${poll.token}`)
    await expect(page.getByRole('heading', { name: 'Treffen' })).toBeVisible()
    await audit(page, `${scheme} poll page`)
  }

  const account = await openAs(browser, anna)
  await account.goto('/two-factor')
  await expect(account.locator('h1, h2').first()).toBeVisible()
  await audit(account, 'two-factor page')
  await account.goto('/settings?tab=security')
  await account.getByRole('button', { name: 'Google verknüpfen' }).click()
  await expect(account.getByRole('dialog', { name: 'Konto verknüpfen' })).toBeVisible()
  await audit(account, 'link account dialog')
  await account.keyboard.press('Escape')
  await account.goto('/settings?tab=account')
  await account.getByRole('button', { name: 'Konto löschen …' }).click()
  await expect(account.getByRole('dialog')).toBeVisible()
  await audit(account, 'delete account dialog')
  await account.keyboard.press('Escape')
  await account.goto('/')
  await account.locator('.notificationButton').click()
  await expect(account.locator('.notificationPanel, [popover]:popover-open').first()).toBeVisible()
  await audit(account, 'notifications')

  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/register')
  await page.getByRole('button', { name: 'Mit Microsoft registrieren' }).click()
  await page.getByLabel('Email', { exact: true }).fill(uniqueEmail('Mira'))
  await page.getByRole('button', { name: 'Allow', exact: true }).click()
  await expect(page.locator('.accountButton')).toBeVisible()
  await page.goto('/settings?tab=security')
  await expect(page.getByRole('heading', { name: 'Passwort festlegen' })).toBeVisible()
  await audit(page, 'security settings without a password')
  verify()
})
