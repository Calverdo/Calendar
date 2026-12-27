import type { Page } from '@playwright/test'
import { api, createUser, expect, openAs, PASSWORD, test, totp, uniqueEmail } from './helpers.ts'

type ProviderAccount = { email: string; name?: string; verified?: boolean }

const decide = async (
  page: Page,
  { email, name = 'Test User', verified = true }: ProviderAccount,
  choice = 'Allow',
) => {
  await expect(page.getByRole('heading', { name: /^Test (google|microsoft) sign-in$/ })).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByLabel('Email verified').setChecked(verified)
  await page.getByRole('button', { name: choice, exact: true }).click()
}

const securitySection = (page: Page) =>
  page.locator('section', { has: page.getByRole('heading', { name: 'Anmelden mit Google oder Microsoft' }) })

test('signs up with Google and connects the calendars right away', { tag: '@engines' }, async ({ page }) => {
  const email = uniqueEmail('Gina')
  await page.goto('/register')
  await expect(page.getByRole('checkbox', { name: 'Kalender gleich mitverbinden' })).toBeChecked()
  await page.getByRole('button', { name: 'Mit Google registrieren' }).click()
  await decide(page, { email, name: 'Gina Google' })
  await expect(page.locator('.accountButton')).toBeVisible()
  await expect(page.getByText('Bitte bestätige deine E-Mail-Adresse')).toHaveCount(0)

  await page.goto('/settings?tab=connections')
  const card = page.locator('section[data-section="calendarAccounts"] .calendarSettingCard', { hasText: 'Google' })
  await expect(card).toContainText(`${email} · Google`)
  await expect(card.locator('.caldavCalendar', { hasText: 'Persönlich' })).toBeVisible()

  await page.goto('/settings?tab=security')
  await expect(securitySection(page)).toContainText(`Google · ${email}`)
  await expect(page.getByRole('heading', { name: 'Passwort festlegen' })).toBeVisible()
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.locator('input[name=passwordConfirmation]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Passwort festlegen' }).click()
  await expect(page.getByRole('heading', { name: 'Passwort ändern' })).toBeVisible()
})

test('refuses unconfirmed addresses and existing accounts without a link', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Mit Microsoft anmelden' }).click()
  await decide(page, { email: uniqueEmail('Udo'), verified: false })
  await expect(page.getByText('Der Anbieter hat diese E-Mail-Adresse nicht bestätigt.')).toBeVisible()
  await expect(page).not.toHaveURL(/signIn=/)

  const user = await createUser('Lena')
  await page.getByRole('button', { name: 'Mit Google anmelden' }).click()
  await decide(page, { email: user.email })
  await expect(page.getByText('Zu dieser E-Mail-Adresse gibt es schon ein Konto.')).toBeVisible()
  await expect(page.locator('.accountButton')).toHaveCount(0)
})

test('links Google to a password account and asks for the second factor', async ({ browser, page }) => {
  test.slow()
  const user = await createUser('Mila')
  const { data: setup } = await api<{ secret: string }>(user, 'POST', '/auth/two-factor/setup', { password: PASSWORD })
  const { data: confirmed } = await api<{ recoveryCodes: string[] }>(user, 'POST', '/auth/two-factor/confirm', {
    code: totp(setup.secret),
  })

  const settings = await openAs(browser, user)
  await settings.goto('/settings?tab=security')
  await securitySection(settings).getByRole('button', { name: 'Google verknüpfen' }).click()
  const dialog = settings.getByRole('dialog', { name: 'Konto verknüpfen' })
  await dialog.getByRole('button', { name: 'Weiter' }).click()
  await expect(dialog.getByText('Bitte das Passwort eingeben.')).toBeVisible()
  await dialog.locator('input[name=password]').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Weiter' }).click()
  await decide(settings, { email: `work-${user.email}` })
  await expect(securitySection(settings)).toContainText('Das Konto wurde verknüpft.')
  await expect(securitySection(settings)).toContainText(`Google · work-${user.email}`)
  await expect(settings).not.toHaveURL(/signIn=/)

  await page.goto('/login')
  await page.getByRole('button', { name: 'Mit Google anmelden' }).click()
  await decide(page, { email: `work-${user.email}` }, 'Allow without calendars')
  await expect(page.getByRole('heading', { name: 'Anmeldung bestätigen' })).toBeVisible()
  await page.getByRole('button', { name: 'Stattdessen einen Wiederherstellungscode verwenden' }).click()
  await page.locator('input[name=recoveryCode]').fill(confirmed.recoveryCodes[0])
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click()
  await expect(page.locator('.accountButton')).toBeVisible()
})

test('keeps the last sign-in method and deletes a password-less account', async ({ page }) => {
  const email = uniqueEmail('Paul')
  await page.goto('/login')
  await page.getByRole('checkbox', { name: 'Kalender gleich mitverbinden' }).uncheck()
  await page.getByRole('button', { name: 'Mit Microsoft anmelden' }).click()
  await decide(page, { email })
  await expect(page.locator('.accountButton')).toBeVisible()

  await page.goto('/settings?tab=security')
  await securitySection(page).getByRole('button', { name: 'Entfernen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Verknüpfung entfernen' })
  await expect(dialog.locator('input[name=password]')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Entfernen' }).click()
  await expect(dialog.getByText('Das ist deine einzige Anmeldemöglichkeit.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Abbrechen' }).click()

  await page.goto('/settings?tab=account')
  await page.getByRole('button', { name: 'Konto löschen …' }).click()
  const deletion = page.getByRole('dialog')
  await expect(deletion.locator('input[name=password]')).toHaveCount(0)
  await deletion.getByRole('button', { name: 'Endgültig löschen' }).click()
  await expect(page.locator('.accountButton')).toHaveCount(0)
  const { status } = await api(null, 'POST', '/auth/login', { email, password: PASSWORD })
  expect(status).toBe(401)
})

test('confirms with the provider before it creates an app password without a password', async ({ page }) => {
  const email = uniqueEmail('Ines')
  await page.goto('/login')
  await page.getByRole('checkbox', { name: 'Kalender gleich mitverbinden' }).uncheck()
  await page.getByRole('button', { name: 'Mit Microsoft anmelden' }).click()
  await decide(page, { email })
  await expect(page.locator('.accountButton')).toBeVisible()

  await page.route(
    '**/auth/app-passwords',
    (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 403, json: { code: 'reauthRequired', message: 'Please confirm.' } })
        : route.fallback(),
    { times: 2 },
  )
  await page.goto('/settings?tab=connections')
  const section = page.locator('section', { hasText: 'In anderen Programmen nutzen (CalDAV)' })
  await expect(section.getByLabel('Programm oder Gerät')).toBeVisible()
  await expect(section.locator('input[name=password]')).toHaveCount(0)
  await section.getByLabel('Programm oder Gerät').fill('Thunderbird')
  await section.getByRole('button', { name: 'App-Passwort anlegen' }).click()
  await section.getByRole('button', { name: 'Mit Microsoft bestätigen' }).click()
  await decide(page, { email })
  await expect(section.getByText('Bestätigt. Du kannst jetzt fortfahren.')).toBeVisible()
  await expect(page).toHaveURL(/\/settings\?tab=connections$/)
  await page.unrouteAll()
  await section.getByLabel('Programm oder Gerät').fill('Thunderbird')
  await section.getByRole('button', { name: 'App-Passwort anlegen' }).click()
  await expect(section.locator('.newAppPassword')).toBeVisible()
})
