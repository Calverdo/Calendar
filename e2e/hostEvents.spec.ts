import { addDays, api, createUser, expect, hostApi, openAs, openEvent, test, today } from './helpers.ts'

type HostEvent = { id: string }

test('shows host events in the personal calendar and adds one to it', async ({ browser }) => {
  const { data: key } = await api<{ id: string; key: string }>(null, 'POST', '/dev/host-api-keys', { name: 'E2E' })
  const later = addDays(today(), 500)
  const date = addDays(later, (8 - new Date(`${later}T00:00:00Z`).getUTCDay()) % 7)
  const title = `Drop ${Date.now()}`
  const created: string[] = []
  try {
    expect((await hostApi(key.key, 'GET', '/host/events')).status).toBe(200)
    expect((await hostApi('cvh_wrong', 'GET', '/host/events')).status).toBe(401)
    const drop = await hostApi<HostEvent>(key.key, 'POST', '/host/events', {
      title,
      startDate: date,
      start: '10:00',
      end: '12:00',
      timeZone: 'Europe/Berlin',
      links: [{ url: 'https://shop.example/drop', label: 'Shop' }],
    })
    expect(drop.status).toBe(201)
    created.push(drop.data.id)
    const stream = await hostApi<HostEvent>(key.key, 'PUT', `/host/events/external/stream-${Date.now()}`, {
      title: `${title} Stream`,
      startDate: date,
      start: '18:00',
      end: '19:00',
      timeZone: 'Europe/Berlin',
      recurrence: { frequency: 'daily', interval: 1, weekdays: [], monthlyMode: 'dayOfMonth', until: null, count: 3 },
      overrides: [
        {
          originalDate: addDays(date, 1),
          title: `${title} Special`,
          startDate: addDays(date, 1),
          start: '20:00',
          end: '21:00',
          timeZone: 'Europe/Berlin',
        },
      ],
    })
    expect(stream.status).toBe(201)
    created.push(stream.data.id)

    const user = await createUser('Hanna')
    const page = await openAs(browser, user)
    await page.goto(`/?date=${date}&view=week`)
    await expect(page.locator(`.eventOpen[aria-label^="${title} Special,"]`)).toHaveCount(1)
    await expect(page.locator(`.eventOpen[aria-label^="${title} Stream,"]`)).toHaveCount(2)

    const dialog = await openEvent(page, title)
    await expect(dialog).toContainText('Vom Anbieter dieses Kalenders angekündigt.')
    await expect(dialog.getByRole('button', { name: 'Löschen' })).toHaveCount(0)
    await dialog.getByRole('button', { name: 'In meinen Kalender übernehmen' }).click()
    const editor = page.locator('dialog[open]')
    await expect(editor).toContainText(`„${title}“ für deinen Kalender.`)
    await editor.getByRole('button', { name: 'Speichern', exact: true }).click()
    await expect(page.locator(`.eventOpen[aria-label^="${title},"]`)).toHaveCount(2)

    await hostApi(key.key, 'PUT', `/host/events/${drop.data.id}`, {
      title: `${title} moved`,
      startDate: date,
      start: '14:00',
      end: '15:00',
      timeZone: 'Europe/Berlin',
    })
    await expect(page.locator(`.eventOpen[aria-label^="${title} moved,"]`)).toHaveCount(1)

    await page.goto('/settings?tab=general')
    const toggle = page.getByRole('switch', { name: 'Events anzeigen' })
    await toggle.focus()
    await page.keyboard.press('Space')
    await expect(toggle).not.toBeChecked()
    await page.goto(`/?date=${date}&view=week`)
    await expect(page.locator(`.eventOpen[aria-label^="${title},"]`)).toHaveCount(1)
    await expect(page.locator(`.eventOpen[aria-label^="${title} moved,"]`)).toHaveCount(0)
  } finally {
    for (const id of created) await hostApi(key.key, 'DELETE', `/host/events/${id}`)
    await api(null, 'DELETE', `/dev/host-api-keys/${key.id}`)
  }
})
