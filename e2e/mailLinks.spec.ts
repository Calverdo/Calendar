import type { Page } from '@playwright/test'
import { addressOf, api, createUser, expect, linkedPage, PASSWORD, test, type TestUser } from './helpers.ts'

const HARNESS = '/e2e/harness/features.html?features=auth'

const newPassword = (page: Page) => page.locator('input[name=password]')

const requestReset = async (user: TestUser) => {
  await api(null, 'POST', '/auth/password-reset', { email: user.email })
  const { data: mails } = await api<{ to: string; link: string }[]>(null, 'GET', '/dev/mails')
  const { link } = mails.find((mail) => mail.to === user.email && linkedPage(mail.link).pathname === '/reset-password')!
  return { link, token: linkedPage(link).searchParams.get('token')! }
}

test('never sends the token of a mail link in an address and removes it from the address bar', async ({ page }) => {
  const { link, token } = await requestReset(await createUser('Rosa'))
  const addresses: string[] = []
  page.on('request', (request) => addresses.push(request.url()))
  await page.goto(addressOf(link))
  await expect(newPassword(page)).toBeVisible()
  await expect(page).toHaveURL(/\/reset-password$/)
  await page.reload()
  await expect(newPassword(page)).toBeVisible()
  expect(addresses.length).toBeGreaterThan(1)
  expect(addresses.filter((address) => address.split('#')[0].includes(token))).toEqual([])
})

test('opens mail links in a calendar inside another page, also while it is already open', async ({ page }) => {
  const user = await createUser('Rosa')
  const { link, token } = await requestReset(user)
  await page.goto(HARNESS)
  await expect(page.locator('.headerTitle')).toBeVisible()
  await page.evaluate(`window.location.assign(${JSON.stringify(new URL(link).hash)})`)
  await expect(newPassword(page)).toBeVisible()
  expect(page.url()).not.toContain(token)
  expect(new URL(page.url()).search).toBe('?features=auth')

  await page.goto('about:blank')
  await page.goto(`${HARNESS}${new URL(link).hash}`)
  await newPassword(page).fill('NeuesPasswort456!')
  await page.locator('input[name=passwordConfirmation]').fill('NeuesPasswort456!')
  await page.getByRole('button', { name: 'Passwort speichern' }).click()
  await expect(page.getByText('Dein Passwort wurde geändert.')).toBeVisible()
  expect((await api(null, 'POST', '/auth/login', { email: user.email, password: PASSWORD })).status).toBe(401)
})

test('still opens links with the page in the query', async ({ page }) => {
  const { token } = await requestReset(await createUser('Rosa'))
  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`)
  await expect(newPassword(page)).toBeVisible()
  await expect(page).toHaveURL(/\/reset-password$/)
  await page.goto(`${HARNESS}&${new URLSearchParams({ calendarPath: `/reset-password?token=${token}` })}`)
  await expect(newPassword(page)).toBeVisible()
})

test('ignores links that lead out of the calendar', async ({ page }) => {
  for (const path of ['//evil.example', '/\\evil.example', '/\t/evil.example', 'https://evil.example']) {
    await page.goto('about:blank')
    await page.goto(`/#${new URLSearchParams({ calendarPath: path })}`)
    await expect(page.locator('.headerTitle')).toBeVisible()
    expect(new URL(page.url()).hostname).toBe('localhost')
  }
})
