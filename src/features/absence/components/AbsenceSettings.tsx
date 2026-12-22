import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { FormField } from '../../../components/FormField.tsx'
import { DateInput } from '../../../components/DateInput.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { SegmentedField } from '../../../components/SegmentedField.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import { ABSENCE_SECTION } from '../../../config/routes.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { ABSENCE_DURATIONS, getAbsenceUntil, MAX_ABSENCE_DAYS, type AbsenceDuration } from '../../../domain/absence.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { addDaysToISODate } from '../../../utils/date.ts'
import { fromInstant } from '../../../utils/timeZone.ts'
import { useAbsence } from '../context/AbsenceContext.ts'
import { useAbsenceLabel } from '../hooks/useAbsenceLabel.ts'

export function AbsenceSettings() {
  const { m } = useI18n()
  const text = m.absence
  const timeZone = useViewerTimeZone()
  const { absence, set, end } = useAbsence()
  const label = useAbsenceLabel()
  const [today] = useState(() => fromInstant(Date.now(), timeZone).date)
  const lastAllowed = addDaysToISODate(today, MAX_ABSENCE_DAYS)
  const [duration, setDuration] = useState<AbsenceDuration>('day')
  const [date, setDate] = useState(addDaysToISODate(today, 1))
  const [dateError, setDateError] = useState<string | undefined>()
  const save = useAsyncAction(() => set(getAbsenceUntil(duration, today, date, timeZone)))
  const finish = useAsyncAction(end)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (duration === 'date' && !(date >= today && date <= lastAllowed)) {
      setDateError(text.invalidDate)
      return
    }
    void save.run()
  }

  return (
    <PageSection title={text.title} description={text.description} anchor={ABSENCE_SECTION}>
      <form className="formSection" onSubmit={submit} noValidate>
        {absence && (
          <p>
            <strong>{label(absence, true)}</strong>
          </p>
        )}
        <SegmentedField
          label={text.duration}
          value={duration}
          options={ABSENCE_DURATIONS.map((value) => ({ value, label: text.durations[value] }))}
          onChange={setDuration}
        />
        {duration === 'date' && (
          <FormField label={text.lastDay} error={dateError}>
            <DateInput
              name="absenceLastDay"
              value={date}
              min={today}
              max={lastAllowed}
              aria-invalid={Boolean(dateError)}
              onValueChange={(next) => {
                setDate(next)
                setDateError(undefined)
              }}
            />
          </FormField>
        )}
        <ErrorMessage message={save.error ?? finish.error} />
        {absence && (
          <Button
            variant="outline"
            isPending={finish.isPending}
            pendingLabel={text.ending}
            onClick={() => void finish.run()}
          >
            {text.end}
          </Button>
        )}
        <FormActions isPending={save.isPending} submitLabel={absence ? m.common.save : text.start} />
      </form>
    </PageSection>
  )
}
