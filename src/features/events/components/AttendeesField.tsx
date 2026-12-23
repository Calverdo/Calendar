import { SelectField } from '../../../components/SelectField.tsx'
import { Button } from '../../../components/Button.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { type Attendee } from '../../../domain/event.ts'
import { MAX_ATTENDEES } from '../../../domain/eventLimits.ts'
import { CloseButton } from '../../../components/RemoveButton.tsx'
import { isAbsentAt, type Absence } from '../../../domain/absence.ts'
import { useAbsenceLabel } from '../../absence/index.ts'

export type AttendeeCandidate = { email: string; name: string; absence?: Absence | null }

const ADD = ''

type AttendeesFieldProps = {
  attendees: readonly Attendee[]
  candidates: readonly AttendeeCandidate[]
  startsAt: number | null
  onChange: (attendees: Attendee[]) => void
}

const candidateLabel = ({ email, name }: AttendeeCandidate) => (name ? `${name} (${email})` : email)

export function AttendeesField({ attendees, candidates, startsAt, onChange }: AttendeesFieldProps) {
  const { m, format } = useI18n()
  const invited = new Set(attendees.map(({ email }) => email))
  const absenceLabel = useAbsenceLabel()
  const isAway = (candidate: AttendeeCandidate): candidate is AttendeeCandidate & { absence: Absence } =>
    startsAt !== null && isAbsentAt(candidate.absence, startsAt)
  const available = candidates.filter(({ email }) => !invited.has(email.toLowerCase()))
  const invitable = available.filter((candidate) => !isAway(candidate))
  const away = available.filter(isAway)
  const absenceOf = new Map(candidates.map(({ email, absence }) => [email.toLowerCase(), absence]))
  const accepted = attendees.filter(({ status }) => status === 'accepted').length

  const add = (email: string) => {
    const candidate = invitable.find((entry) => entry.email === email)
    if (candidate && attendees.length < MAX_ATTENDEES)
      onChange([...attendees, { email: candidate.email.toLowerCase(), name: candidate.name, status: 'needsAction' }])
  }

  const addAll = () =>
    onChange([
      ...attendees,
      ...invitable
        .slice(0, MAX_ATTENDEES - attendees.length)
        .map(({ email, name }) => ({ email: email.toLowerCase(), name, status: 'needsAction' as const })),
    ])

  return (
    <fieldset className="attendees">
      <legend className="label">
        {m.events.attendees}
        {attendees.length > 0 && (
          <span className="attendeesSummary"> · {m.events.attendeeSummary(accepted, attendees.length)}</span>
        )}
      </legend>

      {attendees.length > 0 && (
        <ul className="attendeeList">
          {attendees.map((attendee) => {
            const absence = absenceOf.get(attendee.email)
            return (
              <li key={attendee.email} className="attendee">
                <span className="attendeeName">
                  {attendee.name || attendee.email}
                  {attendee.name && <span className="attendeeEmail">{attendee.email}</span>}
                  {absence && <span className="attendeeEmail">{absenceLabel(absence)}</span>}
                </span>
                <span className={`attendeeStatus attendeeStatus--${attendee.status}`}>
                  {m.events.attendeeStatus[attendee.status]}
                </span>
                <CloseButton
                  label={m.events.removeAttendee(attendee.name || attendee.email)}
                  onClick={() => onChange(attendees.filter((entry) => entry !== attendee))}
                />
              </li>
            )
          })}
        </ul>
      )}

      {candidates.length > 0 &&
        (available.length > 0 ? (
          <div className="attendeeAdd">
            <SelectField
              label={m.events.addAttendee}
              name="addAttendee"
              value={ADD}
              options={[
                { value: ADD, label: '…' },
                ...invitable.map((candidate) => ({ value: candidate.email, label: candidateLabel(candidate) })),
                ...away.map((candidate) => ({
                  value: candidate.email,
                  label: m.events.awayCandidate(candidateLabel(candidate), absenceLabel(candidate.absence)),
                  disabled: true,
                })),
              ]}
              onChange={add}
            />
            {invitable.length > 1 && attendees.length < MAX_ATTENDEES && (
              <Button variant="outline" className="button--small" onClick={addAll}>
                {m.events.inviteAll(invitable.length)}
              </Button>
            )}
            {away.length > 0 && (
              <p className="formHint">
                {m.events.awaySkipped(format.list(away.map(({ name, email }) => name || email)))}
              </p>
            )}
          </div>
        ) : (
          <p className="formHint">{m.events.allMembersInvited}</p>
        ))}
    </fieldset>
  )
}
