import { expect, test } from './helpers.ts'
import { harness, legalNav, providerGroup } from './legal.ts'

test('shows the links of the page and of the operator of the backend', async ({ page }) => {
  await page.goto(harness({ imprint: 'https://host.example/impressum', privacy: 'https://host.example/datenschutz' }))
  const nav = legalNav(page)
  const own = nav.getByRole('link', { name: 'Impressum' }).first()
  await expect(own).toHaveAttribute('href', 'https://host.example/impressum')
  await expect(nav.getByRole('link', { name: 'Datenschutz' }).first()).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(own).toHaveAttribute('target', '_blank')
  await expect(own).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(providerGroup(page).getByRole('link', { name: 'Impressum' })).toHaveAttribute(
    'href',
    'https://calverdo.example/imprint',
  )

  await page.getByRole('link', { name: 'Jetzt registrieren' }).click()
  await expect(providerGroup(page).getByRole('link', { name: 'Datenschutz' })).toBeVisible()
})

test('ignores legal links that are not https addresses', async ({ page }) => {
  await page.goto(harness({ imprint: 'javascript:alert(1)', privacy: 'http://host.example/datenschutz' }))
  await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
  await expect(providerGroup(page)).toBeVisible()
  await expect(providerGroup(page).getByRole('link')).toHaveCount(2)
  await expect(legalNav(page).locator('a[href*="host.example"]')).toHaveCount(0)
  const credit = legalNav(page).getByRole('link', { name: 'Bereitgestellt von Calverdo' })
  await expect(credit).toHaveAttribute('href', 'https://calverdo.example/about')
  await expect(credit.locator('img')).toHaveAttribute('src', /^data:image\/svg\+xml;base64,/)
})

test('asks no backend for an operator in local mode', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/provider')) asked.push(request.url())
  })
  await page.goto(
    harness({ features: 'tasks', storage: 'local', path: '/', imprint: 'https://host.example/impressum' }),
  )
  await expect(page.getByRole('button', { name: 'Heute' }).first()).toBeVisible()
  expect(asked).toEqual([])
})

test('lists the legal links at the bottom of the menu in the calendar', async ({ page }) => {
  await page.goto(
    harness({
      features: 'tasks',
      storage: 'local',
      path: '/',
      imprint: 'https://host.example/impressum',
      privacy: 'https://host.example/datenschutz',
    }),
  )
  await page.getByRole('button', { name: 'Menü öffnen' }).click()
  const menu = page.getByRole('dialog', { name: 'Menü' })
  const legal = menu.getByRole('navigation', { name: 'Rechtliches' })
  await expect(legal.getByRole('link', { name: 'Impressum' })).toHaveAttribute('href', 'https://host.example/impressum')
  await expect(legal.getByRole('link', { name: 'Datenschutz' })).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(legal.getByRole('group')).toHaveCount(0)
})

test('points to the privacy policies right above the registration button', async ({ page }) => {
  await page.goto(harness({ path: '/register', privacy: 'https://host.example/datenschutz' }))
  const notice = page.locator('.privacyNotice')
  await expect(notice).toContainText('Wie deine Angaben verarbeitet werden, erfährst du hier:')
  await expect(notice.getByRole('link', { name: 'Datenschutzerklärung', exact: true })).toHaveAttribute(
    'href',
    'https://host.example/datenschutz',
  )
  await expect(notice.getByRole('link', { name: 'Datenschutzerklärung von Calverdo' })).toHaveAttribute(
    'href',
    'https://calverdo.example/privacy',
  )
  await expect(page.locator('.privacyNotice ~ button[type=submit]')).toHaveText('Konto erstellen')
})
