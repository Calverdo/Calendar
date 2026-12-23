import { useMemo, useState } from 'react'
import { AsyncSwitch } from '../../../components/AsyncSwitch.tsx'
import { Button } from '../../../components/Button.tsx'
import { EditToggle } from '../../../components/EditToggle.tsx'
import { ConfirmModal } from '../../../components/ConfirmModal.tsx'
import { LinkField } from '../../../components/LinkField.tsx'
import { ManagedListSection } from '../../../components/ManagedListSection.tsx'
import { useHost } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useI18n } from '../../../i18n/index.ts'
import {
  buildBookingLink,
  defaultBookingSettings,
  getBookingPath,
  MAX_BOOKING_PAGES,
  type BookingPage,
  type BookingPageSettings,
} from '../utils/booking.ts'
import type { BookingRepository } from '../../storage/index.ts'
import { useBookingPages } from '../hooks/useBookingPages.ts'
import { BookingPageForm, type BookingFormValues, type ResourceFieldRenderer } from './BookingPageForm.tsx'
import { SettingCard } from '../../../components/SettingCard.tsx'

type BookingPages = ReturnType<typeof useBookingPages>

const formValuesOf = (settings: BookingPageSettings): BookingFormValues => ({
  title: settings.title,
  description: settings.description,
  location: settings.location,
  durationMinutes: settings.durationMinutes,
  bufferMinutes: settings.bufferMinutes,
  minNoticeMinutes: settings.minNoticeMinutes,
  horizonDays: settings.horizonDays,
  maxPerDay: settings.maxPerDay,
  stepMinutes: settings.stepMinutes,
  timeZone: settings.timeZone,
  hours: settings.hours,
  resourceIds: settings.resourceIds,
})

function BookingPageRow({
  page,
  pages,
  resourceField,
  onRemove,
}: {
  page: BookingPage
  pages: BookingPages
  resourceField?: ResourceFieldRenderer
  onRemove: () => void
}) {
  const i18n = useI18n()
  const text = i18n.m.bookings
  const { links } = useHost()
  const [isRenewing, setIsRenewing] = useState(false)
  const url = buildBookingLink(page.token, links, window.location.href)
  const link = url ?? getBookingPath(page.token)
  const initialValues = useMemo(() => formValuesOf(page), [page])

  return (
    <SettingCard
      title={page.title}
      meta={[text.meta(i18n.format.duration(page.durationMinutes), page.timeZone.replaceAll('_', ' '))]}
      aside={!page.active && <span className="badge">{text.inactive}</span>}
    >
      <div className="calendarSettingBody">
        <AsyncSwitch
          label={text.active}
          checked={page.active}
          onChange={async (active) => {
            await pages.change(page.id, { active })
          }}
        />
        <LinkField
          label={url ? text.link : text.pathLabel}
          value={link}
          copyLabel={text.copy}
          open={url ? { url, label: text.open } : null}
        />
        <EditToggle
          editLabel={text.edit}
          removeLabel={text.remove}
          onRemove={onRemove}
          after={
            <Button variant="outline" onClick={() => setIsRenewing(true)}>
              {text.renew}
            </Button>
          }
        >
          {(close) => (
            <BookingPageForm
              initialValues={initialValues}
              submitLabel={text.save}
              pendingLabel={text.saving}
              successText={text.saved}
              resourceField={resourceField}
              onSubmit={async (values) => {
                await pages.change(page.id, values)
                close()
              }}
              onCancel={close}
            />
          )}
        </EditToggle>
      </div>
      {isRenewing && (
        <ConfirmModal
          title={text.renewTitle}
          confirmLabel={text.renew}
          pendingLabel={text.renewing}
          onConfirm={async () => {
            await pages.renew(page.id)
          }}
          onClose={() => setIsRenewing(false)}
        >
          {text.renewMessage}
        </ConfirmModal>
      )}
    </SettingCard>
  )
}

export function BookingPagesSection({
  calendarId,
  repository,
  resourceField,
}: {
  calendarId: string
  repository: BookingRepository
  resourceField?: ResourceFieldRenderer
}) {
  const { m } = useI18n()
  const text = m.bookings
  const timeZone = useViewerTimeZone()
  const pages = useBookingPages(repository, calendarId)
  const items = useMemo(() => pages.pages.map((page) => ({ ...page, name: page.title })), [pages.pages])
  const initialValues = useMemo(() => formValuesOf(defaultBookingSettings(timeZone)), [timeZone])

  return (
    <ManagedListSection
      texts={text}
      items={items}
      max={MAX_BOOKING_PAGES}
      error={pages.error}
      onRemove={(item) => pages.remove(item.id)}
      addForm={
        <>
          <h3 className="formSubtitle">{text.addTitle}</h3>
          <BookingPageForm
            initialValues={initialValues}
            submitLabel={text.add}
            pendingLabel={text.adding}
            successText={text.added}
            resourceField={resourceField}
            resetOnSuccess
            onSubmit={async (values) => {
              await pages.create({ ...values, active: true })
            }}
          />
        </>
      }
    >
      {(item, askRemove) => (
        <BookingPageRow key={item.id} page={item} pages={pages} resourceField={resourceField} onRemove={askRemove} />
      )}
    </ManagedListSection>
  )
}
