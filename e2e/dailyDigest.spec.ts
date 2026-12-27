import {
  addDays,
  addressOf,
  api,
  createUser,
  eventInput,
  expect,
  linkedPage,
  openAs,
  test,
  today,
  type TestUser,
} from './helpers.ts'

type Mail = { to: string; subject: string; text: string; links: { url: string }[] }
type Preferences = { dailyDigest: string; dailyDigestTime: string }

const berlinInstant = (date: string, time: string) => {
  const noon = new Date(`${date}T12:00:00Z`)
  const hour = Number(
    new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', hour: 'numeric', hourCycle: 'h23' }).format(noon),
  )
  const offset = String(hour - 12).padStart(2, '0')
  return `${date}T${time}:00+${offset}:00`
}

const digestsTo = async (user: TestUser) =>
  (await api<Mail[]>(null, 'GET', '/dev/mails')).data.filter(
    (mail) => mail.to === user.email && mail.subject.startsWith('Dein Tag'),
  )

test('sends the daily overview once at the chosen time and links to the day', async ({ browser }) => {
  const user = await createUser('Dora')
  await api(user, 'PATCH', '/preferences', { timeZone: 'Europe/Berlin' })
  const page = await openAs(browser, user)
  await page.goto('/settings?tab=notifications')
  await page.getByLabel('Senden').selectOption({ label: 'Per E-Mail' })
  await page.getByLabel('Um', { exact: true }).fill('06:30')
  await expect
    .poll(async () => (await api<Preferences>(user, 'GET', '/preferences')).data)
    .toMatchObject({ dailyDigest: 'email', dailyDigestTime: '06:30' })

  const day = addDays(today(), 1)
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Zahnarzt', startDate: day, endDate: day, start: '09:00', end: '10:00' }),
  )
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Telefonat', startDate: day, endDate: day, start: '09:30', end: '10:30' }),
  )
  const calendarId = (await api<{ id: string }[]>(user, 'GET', '/calendars')).data[0].id
  await api(user, 'POST', '/tasks', {
    calendarId,
    title: 'Steuer abgeben',
    dueDate: day,
    dueTime: '12:00',
    notes: '',
    estimateMinutes: null,
    status: 'open',
    priority: 'normal',
    categoryIds: [],
    builtinCategories: [],
    checklist: [],
    assigneeId: null,
    recurrence: null,
  })

  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '06:15') })
  expect(await digestsTo(user)).toHaveLength(0)
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '06:35') })
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '07:00') })
  const digests = await digestsTo(user)
  expect(digests).toHaveLength(1)
  expect(digests[0].text).toContain('09:00')
  expect(digests[0].text).toContain('Zahnarzt')
  expect(digests[0].text).toContain('Zwei deiner Termine überschneiden sich.')
  expect(digests[0].text).toContain('Steuer abgeben (fällig um 12:00)')

  const link = digests[0].links[0].url
  expect(linkedPage(link).searchParams.get('view')).toBe('day')
  await page.goto(addressOf(link))
  await expect(page.locator('.eventOpen[aria-label^="Zahnarzt,"]')).toBeVisible()
  await expect(page.locator('.segment.active', { hasText: 'Tag' })).toHaveCount(1)
})

test('skips empty days and days that were missed for too long', async () => {
  const user = await createUser('Emil')
  await api(user, 'PATCH', '/preferences', {
    timeZone: 'Europe/Berlin',
    dailyDigest: 'email',
    dailyDigestTime: '07:00',
  })
  const day = addDays(today(), 2)
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '07:05') })
  expect(await digestsTo(user)).toHaveLength(0)

  const later = addDays(today(), 3)
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Kino', startDate: later, endDate: later, start: '20:00', end: '22:00' }),
  )
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(later, '11:00') })
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(later, '11:05') })
  expect(await digestsTo(user)).toHaveLength(0)
})

test('uses the time zone of the browser while the setting is automatic', async ({ browser }) => {
  const user = await createUser('Ines')
  await api(user, 'PATCH', '/preferences', { dailyDigest: 'email', dailyDigestTime: '06:30' })
  await openAs(browser, user)
  await expect
    .poll(
      async () => (await api<{ detectedTimeZone: string | null }>(user, 'GET', '/preferences')).data.detectedTimeZone,
    )
    .toBe('Europe/Berlin')
  const day = addDays(today(), 4)
  await api(
    user,
    'POST',
    '/events',
    eventInput('personal', { title: 'Frühstück', startDate: day, endDate: day, start: '08:00', end: '09:00' }),
  )
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '06:20') })
  expect(await digestsTo(user)).toHaveLength(0)
  await api(null, 'POST', '/dev/daily-digests', { at: berlinInstant(day, '06:35') })
  expect(await digestsTo(user)).toHaveLength(1)
})
