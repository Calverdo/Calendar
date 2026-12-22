import AxeBuilder from '@axe-core/playwright'
import { api, createUser, expect, newPageAs, openAs, test } from './helpers.ts'

const openNewEvent = async (page: Awaited<ReturnType<typeof openAs>>) => {
  await page.getByRole('button', { name: 'New event', exact: true }).click()
  return page.locator('dialog[open]')
}

test('dates and times follow the chosen language, not the browser', async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { locale: 'en-US' })
  const page = await openAs(browser, user)
  const dialog = await openNewEvent(page)
  const startDate = dialog.locator('input[name=startDate]')
  const start = dialog.locator('input[name=start]')
  const end = dialog.locator('input[name=end]')
  await dialog.locator('input[name=title]').fill('Review')

  await startDate.fill('3/5/27')
  await startDate.press('Tab')
  await expect(startDate).toHaveValue('03/05/2027')
  await start.fill('9:30 pm')
  await start.press('Tab')
  await expect(start).toHaveValue(/^9:30\sPM$/)
  await end.fill('1015p')
  await end.press('ArrowUp')
  await expect(end).toHaveValue(/PM$/)

  await dialog.getByRole('button', { name: 'Choose a date' }).first().click()
  const picker = page.locator('.dateInputPopover:popover-open')
  await expect(picker).toContainText('March 2027')
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes[0].target.join(' ')])).toEqual([])
  await picker.getByRole('button', { name: 'Next month' }).click()
  await picker.locator('.miniDay', { hasText: /^12$/ }).click()
  await expect(startDate).toHaveValue('04/12/2027')
  await startDate.fill('99/99/2027')
  await startDate.press('Tab')
  await expect(startDate).toHaveValue('04/12/2027')

  await end.fill('11:00 PM')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  const { data } = await api<{ startDate: string; start: string; end: string }[]>(
    user,
    'GET',
    '/events?from=2027-04-12&to=2027-04-12&calendarId=personal',
  )
  expect(data).toMatchObject([{ startDate: '2027-04-12', start: '21:30', end: '23:00' }])
})

test('keeps the picker of the device on touch screens', async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { locale: 'en-US', mobileDefaultView: 'day' })
  const page = await newPageAs(browser, user, {
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    isMobile: true,
  })
  await page.goto('/')
  const dialog = await openNewEvent(page)
  await expect(dialog.locator('input[name=startDate]')).toHaveAttribute('type', 'date')
})
