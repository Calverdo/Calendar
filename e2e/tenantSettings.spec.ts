import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { API_URL } from './env.ts'
import { api, createUser, expect, openAs, test } from './helpers.ts'
import { harness, legalNav, providerGroup } from './legal.ts'

const tenantFile = () => join(process.env.E2E_DATA_DIR!, 'tenant-config.json')

const withTenantConfig = async (config: unknown, run: () => Promise<void>) => {
  writeFileSync(tenantFile(), JSON.stringify(config))
  try {
    await run()
  } finally {
    rmSync(tenantFile(), { force: true })
  }
}

const HOST_LEGAL = { imprintUrl: 'https://verein.example/impressum', privacyUrl: 'https://verein.example/datenschutz' }

test.describe.configure({ mode: 'serial' })

test('shows the links of the tenant and of the operator in tenant mode', async ({ page }) => {
  await withTenantConfig({ legal: HOST_LEGAL, provider: { name: 'Fake' } }, async () => {
    await page.goto(harness({ tenant: 'verein', imprint: 'https://page.example/impressum' }))
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
    const nav = legalNav(page)
    await expect(nav.getByRole('link', { name: 'Impressum' }).first()).toHaveAttribute('href', HOST_LEGAL.imprintUrl)
    await expect(providerGroup(page)).toContainText('Calverdo')
    await expect(nav.getByRole('link', { name: 'Bereitgestellt von Calverdo' })).toHaveAttribute(
      'href',
      'https://calverdo.example/about',
    )
    await expect(page.getByText('Fake')).toHaveCount(0)
  })
})

test('does not start a tenant without both legal links', async ({ page }) => {
  await withTenantConfig({ legal: { imprintUrl: HOST_LEGAL.imprintUrl } }, async () => {
    const config = await fetch(`${API_URL}/tenant/config`, { headers: { 'X-Calendar-Tenant': 'verein' } })
    expect(config.status).toBe(403)
    expect(((await config.json()) as { code: string }).code).toBe('tenantUnavailable')
    const sessionCheck = await fetch(`${API_URL}/auth/me`, { headers: { 'X-Calendar-Tenant': 'verein' } })
    expect(sessionCheck.status).toBe(403)
    expect((await fetch(`${API_URL}/provider`, { headers: { 'X-Calendar-Tenant': 'verein' } })).status).toBe(200)

    await page.goto(
      harness({ tenant: 'verein', imprint: 'https://page.example/impressum', privacy: 'https://page.example/privacy' }),
    )
    await expect(page.getByRole('alert')).toHaveText(
      'Dieser Kalender ist zurzeit nicht verfügbar. Bitte wende dich an den Betreiber dieser Seite.',
    )
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toHaveCount(0)
  })
})

test('loads the settings of the tenant again after a failure', async ({ page }) => {
  await withTenantConfig({ legal: HOST_LEGAL }, async () => {
    await page.route('**/tenant/config', (route) => route.abort())
    await page.goto(harness({ tenant: 'verein' }))
    await expect(page.getByRole('alert')).toHaveText('Die Konfiguration des Kalenders konnte nicht geladen werden.')
    await page.unroute('**/tenant/config')
    await page.getByRole('button', { name: 'Erneut versuchen' }).click()
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
  })
})

test('shows the links only once when the tenant uses the pages of the operator', async ({ page }) => {
  await withTenantConfig(
    { legal: { imprintUrl: 'https://calverdo.example/imprint', privacyUrl: 'https://calverdo.example/privacy/' } },
    async () => {
      await page.goto(harness({ tenant: 'calverdo' }))
      await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible()
      const nav = legalNav(page)
      await expect(nav.getByRole('link', { name: 'Impressum' })).toHaveAttribute(
        'href',
        'https://calverdo.example/imprint',
      )
      await expect(nav.getByRole('link')).toHaveCount(3)
      await expect(nav.getByRole('link', { name: 'Bereitgestellt von Calverdo' })).toHaveAttribute(
        'href',
        'https://calverdo.example/about',
      )
      await expect(nav.getByRole('group')).toHaveCount(0)
    },
  )
})

test('limits the teams one person may own when the host sets a limit', async ({ browser }) => {
  await withTenantConfig({ limits: { maxTeamsPerUser: 1 } }, async () => {
    expect((await fetch(`${API_URL}/tenant/config`)).ok).toBe(true)
    expect(await (await fetch(`${API_URL}/tenant/config`)).json()).toEqual({})
    const anna = await createUser('Anna')
    const ben = await createUser('Ben')
    const { data: team } = await api<{ teamId: string }>(anna, 'POST', '/calendars', { name: 'Chor' })
    const second = await api<{ code: string }>(anna, 'POST', '/calendars', { name: 'Orchester' })
    expect(second.status).toBe(409)
    expect(second.data.code).toBe('userTeamLimitReached')

    const invitation = await api<{ id: string }>(anna, 'POST', `/teams/${team.teamId}/invitations`, {
      email: ben.email,
      role: 'editor',
    })
    expect(invitation.status).toBe(201)
    const [open] = (await api<{ id: string }[]>(ben, 'GET', '/invitations')).data
    await api(ben, 'POST', `/invitations/${open.id}/accept`)
    expect((await api(ben, 'POST', '/calendars', { name: 'Bens Team' })).status).toBe(201)
    const members = (await api<{ userId: string; email: string }[]>(anna, 'GET', `/teams/${team.teamId}/members`)).data
    const benId = members.find((member) => member.email === ben.email)!.userId
    const transfer = await api<{ code: string }>(anna, 'POST', `/teams/${team.teamId}/transfer-ownership`, {
      userId: benId,
    })
    expect(transfer.status).toBe(409)
    expect(transfer.data.code).toBe('memberTeamLimitReached')

    const page = await openAs(browser, anna)
    await page.goto('/calendars/new')
    await page.getByLabel('Name', { exact: true }).fill('Orchester')
    for (let step = 0; step < 3; step++) await page.getByRole('button', { name: 'Weiter' }).click()
    await page.getByRole('button', { name: 'Kalender erstellen' }).click()
    await expect(page.getByRole('alert')).toContainText(
      'Du besitzt bereits so viele Teams, wie hier pro Person erlaubt sind.',
    )
  })
})
