import { FormField } from '../../../components/FormField.tsx'
import { IconLink } from '../../../components/IconLink.tsx'
import { MapPinIcon } from '../../../components/Icons.tsx'
import { TextField } from '../../../components/TextField.tsx'
import { useFeatures } from '../../../context/HostContext.ts'
import { type EventInput, type EventMeeting, type EventValidationErrors } from '../../../domain/event.ts'
import { EVENT_DESCRIPTION_MAX_LENGTH, EVENT_LOCATION_MAX_LENGTH } from '../../../domain/eventLimits.ts'
import { useLocationUrl } from '../../../hooks/useLocationUrl.ts'
import { useI18n } from '../../../i18n/index.ts'
import type { EventFieldSetter } from '../hooks/useEventForm.ts'
import { LinksField } from './LinksField.tsx'
import { MeetingField, type MeetingOptions } from './MeetingField.tsx'
import { TextArea } from '../../../components/Input.tsx'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import type { EventResourceBooking } from '../../../domain/resource.ts'
import { ResourcePicker, windowOf } from '../../resources/index.ts'

type EventDetailsFieldsProps = {
  values: EventInput
  errors: EventValidationErrors
  isRequest: boolean
  meeting?: MeetingOptions & { saved: EventMeeting | null }
  resources?: {
    saved: readonly EventResourceBooking[]
    excludeEventId: string | null
    scope: string | null
    onShowUsage?: (booking: EventResourceBooking) => void
  }
  setField: EventFieldSetter
}

export function EventDetailsFields({
  values,
  errors,
  isRequest,
  meeting,
  resources,
  setField,
}: EventDetailsFieldsProps) {
  const { m } = useI18n()
  const viewerZone = useViewerTimeZone()
  const features = useFeatures()
  const locationUrl = useLocationUrl()(values.location)

  return (
    <>
      <TextField
        label={m.events.location}
        name="location"
        autoComplete="off"
        maxLength={EVENT_LOCATION_MAX_LENGTH}
        value={values.location}
        error={errors.location}
        onChange={(location) => setField('location', location)}
        addon={
          locationUrl && (
            <IconLink href={locationUrl} label={m.events.openMap(values.location.trim())}>
              <MapPinIcon size={18} />
            </IconLink>
          )
        }
      />

      {meeting && !isRequest && (
        <MeetingField {...meeting} value={values.meeting} onChange={(next) => setField('meeting', next)} />
      )}

      {resources && !isRequest && (
        <ResourcePicker
          value={values.resources ?? []}
          saved={resources.saved}
          window={windowOf(values, viewerZone)}
          excludeEventId={resources.excludeEventId}
          scope={resources.scope}
          onShowUsage={resources.onShowUsage}
          onChange={(next) => setField('resources', next)}
        />
      )}

      {features.links && !isRequest && (
        <LinksField links={values.links} error={errors.links} onChange={(links) => setField('links', links)} />
      )}

      <FormField label={isRequest ? m.peers.note : m.events.description} error={errors.description}>
        <TextArea
          className="eventDescription"
          name="description"
          maxLength={EVENT_DESCRIPTION_MAX_LENGTH}
          value={values.description}
          onChange={(event) => setField('description', event.target.value)}
        />
      </FormField>
    </>
  )
}
