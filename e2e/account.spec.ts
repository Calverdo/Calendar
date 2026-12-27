import { API_URL } from './env.ts'
import { addressOf, api, createUser, expect, linkedPage, openAs, PASSWORD, test } from './helpers.ts'

type Mail = { to: string; link: string; subject: string }

const NEW_PASSWORD = 'NeuesPasswort456!'

const linkTo = async (email: string, path: string) => {
  const mails = (await api<Mail[]>(null, 'GET', '/dev/mails')).data
  const link = mails.findLast((mail) => mail.to === email && linkedPage(mail.link).pathname === path)?.link
  expect(link, `mail with ${path} to ${email}`).toBeTruthy()
  return addressOf(link!)
}

const signInStatus = async (email: string, password: string) =>
  (
    await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  ).status

test('registers in the form and confirms the email address from the mail', { tag: '@engines' }, async ({ page }) => {
  const email = `neu-${Date.now()}@example.com`
  await page.goto('/register')
  await page.locator('input[name=name]').fill('Nora')
  await page.locator('input[name=email]').fill(email)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.locator('input[name=passwordConfirmation]').fill('Anders123!')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(page.getByText('Die Passwörter stimmen nicht überein.')).toBeVisible()
  await page.locator('input[name=passwordConfirmation]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Konto erstellen' }).click()

  await expect(page.locator('.headerTitle')).toBeVisible()
  const banner = page.getByRole('region', { name: 'E-Mail-Bestätigung' })
  await expect(banner).toBeVisible()

  await page.goto(await linkTo(email, '/verify-email'))
  await expect(page.getByText('Deine E-Mail-Adresse ist bestätigt.')).toBeVisible()
  await page.getByRole('link', { name: 'Zum Kalender', exact: true }).click()
  await expect(page.locator('.headerTitle')).toBeVisible()
  await expect(banner).toHaveCount(0)
})

test('sets a new password from the link in the mail', async ({ page }) => {
  const user = await createUser('Anna')
  await page.goto('/login')
  await page.getByRole('link', { name: 'Passwort vergessen?' }).click()
  await expect(page.getByRole('heading', { name: 'Passwort vergessen' })).toBeVisible()
  await page.locator('input[name=email]').fill(user.email)
  await page.getByRole('button', { name: 'Link senden' }).click()
  await expect(page.getByText(`Falls es ein Konto für ${user.email} gibt`)).toBeVisible()

  await page.goto(await linkTo(user.email, '/reset-password'))
  await page.locator('input[name=password]').fill(NEW_PASSWORD)
  await page.locator('input[name=passwordConfirmation]').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Passwort speichern' }).click()
  await expect(page.getByText('Dein Passwort wurde geändert.')).toBeVisible()

  expect(await signInStatus(user.email, PASSWORD)).toBe(401)
  expect(await signInStatus(user.email, NEW_PASSWORD)).toBe(200)
})

test('changes name, password, language and color scheme in the settings', async ({ browser }) => {
  const user = await createUser('Anna')
  const page = await openAs(browser, user)

  await page.goto('/settings?tab=account')
  await page.locator('input[name=name]').fill('Anna Berg')
  await page.getByRole('button', { name: 'Speichern', exact: true }).click()
  await expect(page.getByText('Gespeichert')).toBeVisible()

  await page.getByRole('tab', { name: 'Sicherheit' }).click()
  await page.locator('input[name=currentPassword]').fill(PASSWORD)
  await page.locator('input[name=password]').fill(NEW_PASSWORD)
  await page.locator('input[name=passwordConfirmation]').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Passwort ändern' }).click()
  await expect(page.getByText('Dein Passwort wurde geändert.')).toBeVisible()
  expect(await signInStatus(user.email, NEW_PASSWORD)).toBe(200)

  await page.getByRole('tab', { name: 'Darstellung' }).click()
  await page.locator('.segment', { hasText: 'Dunkel' }).click()
  await expect(page.locator('[data-theme="dark"]')).toHaveCount(1)
  await page.getByRole('tab', { name: 'Allgemein' }).click()
  await page.locator('select[name=language]').selectOption('en-US')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Account of Anna Berg' })).toBeVisible()
  await page.getByRole('button', { name: 'Account of Anna Berg' }).click()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(page.locator('[data-theme="dark"]')).toHaveCount(1)
})

test('deletes the account after asking for the password', async ({ browser }) => {
  const user = await createUser('Anna')
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=account')
  await page.getByRole('button', { name: 'Konto löschen …' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.locator('input[name=password]').fill('Falsch123!')
  await dialog.getByRole('button', { name: 'Endgültig löschen' }).click()
  await expect(dialog.locator('.errorMessage, [role=alert]').first()).toBeVisible()
  await expect.poll(() => signInStatus(user.email, PASSWORD)).toBe(200)

  await dialog.locator('input[name=password]').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Endgültig löschen' }).click()
  await expect.poll(() => signInStatus(user.email, PASSWORD)).toBe(401)
  await expect(page.locator('.accountButton')).toHaveCount(0)
})
