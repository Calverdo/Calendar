import { useState } from 'react'
import { FormField } from '../../../components/FormField.tsx'
import { TimeInput } from '../../../components/DateInput.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { SelectField } from '../../../components/SelectField.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { isPlanningTime, type DailyDigest } from '../../../domain/preferences.ts'
import { usePreferences } from '../hooks/usePreferences.ts'

type DailyDigestSettingsProps = {
  canPush: boolean
  canEmail: boolean
  emailVerified: boolean
}

export function DailyDigestSettings({ canPush, canEmail, emailVerified }: DailyDigestSettingsProps) {
  const { m } = useI18n()
  const text = m.settings.digest
  const { preferences, updatePreferences } = usePreferences()
  const { run, isPending, error } = useAsyncAction(updatePreferences)
  const [time, setTime] = useState(preferences.dailyDigestTime)
  const channels: readonly DailyDigest[] = [
    'off',
    ...(canPush ? (['push'] as const) : []),
    ...(canEmail ? (['email'] as const) : []),
    ...(canPush && canEmail ? (['both'] as const) : []),
  ]
  const value = channels.includes(preferences.dailyDigest) ? preferences.dailyDigest : 'off'
  const usesEmail = value === 'email' || value === 'both'

  const changeTime = (next: string) => {
    setTime(next)
    if (isPlanningTime(next) && next !== preferences.dailyDigestTime) void run({ dailyDigestTime: next })
  }

  if (channels.length === 1) return null
  return (
    <PageSection title={text.title} description={text.description}>
      <div className="formRow">
        <SelectField
          label={text.channel}
          name="dailyDigest"
          value={value}
          options={channels.map((channel) => ({ value: channel, label: text.channels[channel] }))}
          onChange={(dailyDigest) => void run({ dailyDigest })}
        />
        {value !== 'off' && (
          <FormField label={text.time}>
            <TimeInput
              name="dailyDigestTime"
              step={900}
              value={time}
              disabled={isPending}
              aria-invalid={!isPlanningTime(time)}
              onValueChange={(next) => changeTime(next)}
            />
          </FormField>
        )}
      </div>
      {value !== 'off' && <p className="formHint">{text.hint}</p>}
      {usesEmail && !emailVerified && <p className="formHint">{m.settings.notifications.unverified}</p>}
      <ErrorMessage message={error} />
    </PageSection>
  )
}
