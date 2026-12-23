import { devices, type Locator, type Page } from '@playwright/test'
import {
  api,
  centerHour,
  createUser,
  eventInput,
  expect,
  newPageAs,
  SEND_TOUCH,
  test,
  today,
  type TestUser,
} from './helpers.ts'

const PHONES = { chromium: devices['Pixel 7'], webkit: devices['iPhone 15'] } as const

test.skip(({ browserName }) => !(browserName in PHONES), 'Firefox cannot emulate a phone')

const openOnPhone = async (browser: import('@playwright/test').Browser, user: TestUser, path = '/') => {
  const page = await newPageAs(browser, user, PHONES[browser.browserType().name() as keyof typeof PHONES])
  await page.goto(path)
  await expect(page.locator('.headerTitle')).toBeVisible()
  return page
}

const views = (page: Page) => page.locator('.headerActions .segmentedControl')

const layoutProblems = (page: Page): Promise<string[]> =>
  page.evaluate(`(() => {
    const host = document.querySelector('#root > div')
    const root = host?.shadowRoot ?? document
    const width = document.documentElement.clientWidth
    const scrolls = (element) => {
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const { overflowX } = getComputedStyle(parent)
        if (overflowX === 'auto' || overflowX === 'scroll') return true
      }
      return false
    }
    const textFields = 'input:not([type=checkbox], [type=radio], [type=color], [type=file]), textarea, select'
    const problems = []
    if (document.documentElement.scrollWidth > width) problems.push('page scrolls sideways')
    for (const element of root.querySelectorAll('*')) {
      const box = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      if (box.width === 0 || box.height === 0 || style.visibility === 'hidden') continue
      if ((box.right > width + 1 || box.left < -1) && !scrolls(element)) problems.push('outside: ' + element.className)
      if (element.matches(textFields) && parseFloat(style.fontSize) < 16) problems.push('Safari zooms in: ' + element.name)
      const text = element.children.length === 0 ? element.textContent.trim() : ''
      const hasHitArea = getComputedStyle(element, '::before').position === 'absolute'
      if (text && !hasHitArea && style.overflow === 'visible' && element.scrollWidth > element.clientWidth + 1)
        problems.push('cut off: ' + element.className + ' "' + text + '"')
    }
    return [...new Set(problems)]
  })()`)

const touchDrag = async (page: Page, from: Locator, to: Locator, holdMs: number) => {
  const start = (await from.boundingBox())!
  const target = (await to.boundingBox())!
  const sx = start.x + start.width / 2
  const sy = start.y + 4
  const tx = target.x + target.width / 2
  const ty = target.y + 4
  await page.evaluate(`(async () => {
    const host = document.querySelector('#root > div')
    const element = (host?.shadowRoot ?? document).elementFromPoint(${sx}, ${sy})
    const send = ${SEND_TOUCH}
    send(element, 'touchstart', [{ x: ${sx}, y: ${sy} }], [{ x: ${sx}, y: ${sy} }])
    await new Promise((resolve) => setTimeout(resolve, ${holdMs}))
    for (let step = 1; step <= 8; step++) {
      const point = { x: ${sx} + ((${tx} - ${sx}) * step) / 8, y: ${sy} + ((${ty} - ${sy}) * step) / 8 }
      send(element, 'touchmove', [point], [point])
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    send(element, 'touchend', [], [{ x: ${tx}, y: ${ty} }])
  })()`)
}

const ownEvents = async (user: TestUser) =>
  (
    await api<{ title: string; start: string; end: string }[]>(
      user,
      'GET',
      `/events?from=${today()}&to=${today()}&calendarId=personal`,
    )
  ).data.map(({ title, start, end }) => ({ title, start, end }))

test('fits every view, the menu and the event dialog on a phone', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Training mit einem sehr langen Titel' }))
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Urlaub', allDay: true }))
  const page = await openOnPhone(browser, user)
  await expect(views(page).locator('.segment.active')).toHaveText('Tag')

  for (const view of ['Tag', 'Woche', 'Monat', 'Jahr', 'Agenda', 'Aufgaben']) {
    await views(page).locator('.segment', { hasText: view }).tap()
    await expect(views(page).locator('.segment.active')).toHaveText(view)
    await expect.poll(() => layoutProblems(page), { message: view }).toEqual([])
  }

  await views(page).locator('.segment', { hasText: 'Tag' }).tap()
  await page.getByRole('button', { name: 'Neuer Termin', exact: true }).tap()
  await expect(page.locator('dialog[open] input[name=title]')).toBeVisible()
  await expect.poll(() => layoutProblems(page), { message: 'event dialog' }).toEqual([])
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Speichern', exact: true })).toBeInViewport({
    ratio: 1,
  })
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Menü öffnen' }).tap()
  await expect(page.getByRole('navigation', { name: 'Rechtliches' })).toBeVisible()
  await expect.poll(() => layoutProblems(page), { message: 'menu' }).toEqual([])
  await page.keyboard.press('Escape')

  await page.goto('/settings')
  for (const tab of await page.locator('[role=tablist]').first().getByRole('tab').all()) {
    await tab.tap()
    await expect.poll(() => layoutProblems(page), { message: `settings ${await tab.textContent()}` }).toEqual([])
  }
})

test('opens the preview with a tap and adds an event by tapping a time', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Training' }))
  const page = await openOnPhone(browser, user)

  await page.locator('.eventOpen[aria-label^="Training,"]').tap()
  await expect(page.locator('.eventPeekOpen')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.locator('.slot[aria-label$="15:00"]').tap()
  const quick = page.locator('.quickCreate')
  await expect(quick.locator('.quickCreateWhen')).toContainText('15:00')
  await quick.locator('.quickCreateTitle').fill('Zahnarzt')
  await quick.getByRole('button', { name: 'Speichern', exact: true }).tap()
  await expect
    .poll(() => ownEvents(user))
    .toEqual(expect.arrayContaining([{ title: 'Zahnarzt', start: '15:00', end: '16:00' }]))
})

test('moves an event by holding and dragging it with a finger', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'POST', '/events', eventInput('personal', { title: 'Training', start: '10:00', end: '11:00' }))
  const page = await openOnPhone(browser, user)
  const event = page.locator('.event', { has: page.locator('.eventOpen[aria-label^="Training,"]') })
  await centerHour(page, '12:00')

  await touchDrag(page, event, page.locator('.slot[aria-label$="13:00"]'), 300)
  await expect.poll(() => ownEvents(user)).toEqual([{ title: 'Training', start: '10:00', end: '11:00' }])

  await touchDrag(page, event, page.locator('.slot[aria-label$="13:00"]'), 1200)
  await expect.poll(() => ownEvents(user)).toEqual([{ title: 'Training', start: '13:00', end: '14:00' }])
})

test('starts in the view chosen for small screens', { tag: '@engines' }, async ({ browser }) => {
  const user = await createUser('Anna')
  await api(user, 'PATCH', '/preferences', { defaultView: 'month', mobileDefaultView: 'agenda' })
  const phone = await openOnPhone(browser, user)
  await expect(views(phone).locator('.segment.active')).toHaveText('Agenda')
  const desktop = await newPageAs(browser, user)
  await desktop.goto('/')
  await expect(views(desktop).locator('.segment.active')).toHaveText('Monat')
})
