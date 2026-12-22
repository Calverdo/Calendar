import { expect, test } from './helpers.ts'

const harness = (storageName?: string) =>
  `/e2e/harness/features.html?storage=local&features=${storageName ? `&storageName=${storageName}` : ''}`

test('calendars with different storage names do not share their events', async ({ page }) => {
  const event = page.locator('.eventOpen[aria-label^="Nur hier,"]')
  await page.goto(harness('team-a'))
  await page.getByRole('button', { name: 'Neuer Termin', exact: true }).click()
  await page.locator('dialog[open] input[name=title]').fill('Nur hier')
  await page.locator('dialog[open]').getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(event).toHaveCount(1)

  for (const other of ['team-b', undefined]) {
    await page.goto(harness(other))
    await expect(page.locator('.headerTitle')).toBeVisible()
    await expect(event).toHaveCount(0)
  }
  await page.goto(harness('team-a'))
  await expect(event).toHaveCount(1)
})
