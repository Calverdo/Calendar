import { useMemo, useState } from 'react'
import { Button } from '../../../components/Button.tsx'
import { ConfirmModal } from '../../../components/ConfirmModal.tsx'
import { LinkField } from '../../../components/LinkField.tsx'
import { Form } from '../../../components/Form.tsx'
import { FormActions } from '../../../components/FormActions.tsx'
import { FormField } from '../../../components/FormField.tsx'
import { TextArea } from '../../../components/Input.tsx'
import { RemoveButton } from '../../../components/RemoveButton.tsx'
import { Tabs } from '../../../components/Tabs.tsx'
import { ActionFeedback } from '../../../components/StatusMessage.tsx'
import { useHost } from '../../../context/HostContext.ts'
import { useViewerTimeZone } from '../../../context/TimeZoneContext.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'
import { formatTimeZoneLabel } from '../../../utils/timeZone.ts'
import { validateEmail } from '../../../utils/validation.ts'
import type { PollsState } from '../hooks/usePolls.ts'
import {
  bestOptionIds,
  buildPollLink,
  getPollPath,
  MAX_POLL_INVITES,
  parseEmailList,
  POLL_ANSWERS,
  tallyVotes,
  type Poll,
  type PollMember,
  type PollOption,
} from '../utils/poll.ts'
import { MemberInvite } from './MemberInvite.tsx'
import { useOptionLabel } from './useOptionLabel.ts'

export type PollTab = 'results' | 'invite'

type PollDetailsProps = {
  poll: Poll
  polls: PollsState
  initialTab: PollTab
  loadMembers?: () => Promise<PollMember[]>
  currentUserEmail: string | null
  onEdit: () => void
  onRemoved: () => void
}

type Pending =
  | { kind: 'close'; option: PollOption }
  | { kind: 'renew' }
  | { kind: 'remove' }
  | { kind: 'removeResponse'; id: string; name: string }

function InviteForm({ poll, polls }: { poll: Poll; polls: PollsState }) {
  const { m } = useI18n()
  const text = m.polls.details
  const [value, setValue] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [sent, setSent] = useState<number | null>(null)
  const action = useAsyncAction(async (emails: string[]) => {
    await polls.invite(poll.id, emails)
    setSent(emails.length)
    setValue('')
  })

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        setSent(null)
        const emails = parseEmailList(value)
        const invalid = emails.find((email) => validateEmail(email, m))
        const next =
          emails.length === 0
            ? text.inviteEmpty
            : emails.length > MAX_POLL_INVITES
              ? text.inviteTooMany(MAX_POLL_INVITES)
              : invalid
                ? text.inviteInvalid(invalid)
                : null
        setProblem(next)
        if (!next) void action.run(emails)
      }}
    >
      <FormField label={text.inviteLabel} error={problem ?? undefined}>
        <TextArea
          name="pollInvitees"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setProblem(null)
          }}
        />
      </FormField>
      <p className="formHint">
        {text.inviteHint}
        {poll.invitees.length > 0 && ` ${text.invitees(poll.invitees.length)}.`}
      </p>
      <ActionFeedback error={action.error} success={sent !== null && text.inviteSent(sent)} />
      <FormActions isPending={action.isPending} submitLabel={text.inviteSend} pendingLabel={text.inviteSending} />
    </Form>
  )
}

export function PollDetails({
  poll,
  polls,
  initialTab,
  loadMembers,
  currentUserEmail,
  onEdit,
  onRemoved,
}: PollDetailsProps) {
  const i18n = useI18n()
  const { m } = i18n
  const text = m.polls.details
  const { links } = useHost()
  const viewerTimeZone = useViewerTimeZone()
  const labelOf = useOptionLabel(poll.durationMinutes, poll.timeZone)
  const [pending, setPending] = useState<Pending | null>(null)
  const [tab, setTab] = useState<PollTab>(initialTab)
  const url = buildPollLink(poll.token, links, window.location.href)
  const link = url ?? getPollPath(poll.token)
  const tallies = useMemo(() => tallyVotes(poll.options, poll.responses), [poll.options, poll.responses])
  const best = useMemo(() => bestOptionIds(tallies), [tallies])
  const isOpen = poll.status === 'open'
  const chosen = poll.options.find((option) => option.id === poll.chosenOptionId) ?? null

  const invite = (
    <div className="pollDetails">
      <section className="pollSection">
        <LinkField
          label={url ? text.link : text.pathLabel}
          value={link}
          copyLabel={text.copy}
          open={url ? { url, label: text.open } : null}
        >
          <Button variant="outline" onClick={() => setPending({ kind: 'renew' })}>
            {text.renew}
          </Button>
        </LinkField>
      </section>
      {loadMembers && (
        <MemberInvite poll={poll} polls={polls} loadMembers={loadMembers} currentUserEmail={currentUserEmail} />
      )}
      <section className="pollSection">
        <h3 className="formSubtitle">{loadMembers ? text.inviteOthers : text.invite}</h3>
        <InviteForm poll={poll} polls={polls} />
      </section>
    </div>
  )

  const results = (
    <div className="pollDetails">
      <section className="pollSection" aria-label={text.results}>
        {viewerTimeZone !== poll.timeZone && (
          <p className="formHint">{m.polls.public.timeZoneHint(formatTimeZoneLabel(viewerTimeZone))}</p>
        )}
        <ul className="pollResults">
          {poll.options.map((option) => {
            const tally = tallies.get(option.id) ?? { yes: 0, maybe: 0, no: 0 }
            const total = Math.max(poll.responses.length, 1)
            return (
              <li
                key={option.id}
                className="pollResult"
                data-best={best.has(option.id) || undefined}
                data-chosen={option.id === poll.chosenOptionId || undefined}
              >
                <div className="pollResultHeader">
                  <span className="pollResultTime">{labelOf(option)}</span>
                  {best.has(option.id) && <span className="badge">{text.best}</span>}
                </div>
                <div className="pollBar" aria-hidden="true">
                  <span className="pollBarYes" style={{ width: `${(tally.yes / total) * 100}%` }} />
                  <span className="pollBarMaybe" style={{ width: `${(tally.maybe / total) * 100}%` }} />
                </div>
                <p className="pollResultCounts">{m.polls.public.counts(tally.yes, tally.maybe)}</p>
                {POLL_ANSWERS.filter((answer) => answer !== 'no').map((answer) => {
                  const names = poll.responses
                    .filter((response) => response.votes[option.id] === answer)
                    .map((response) => response.name)
                  return names.length > 0 ? (
                    <p key={answer} className="formHint">
                      {text.answeredBy(m.polls.answers[answer], i18n.format.list(names))}
                    </p>
                  ) : null
                })}
                {isOpen && (
                  <div className="buttonRow">
                    <Button variant="outline" onClick={() => setPending({ kind: 'close', option })}>
                      {text.choose}
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
      <section className="pollSection">
        <h3 className="formSubtitle">{text.respondents}</h3>
        {poll.responses.length === 0 ? (
          <p className="emptyHint">{text.noResponses}</p>
        ) : (
          <ul className="itemList">
            {poll.responses.map((response) => (
              <li key={response.id} className="itemRow">
                <span className="itemRowMain">
                  <span className="itemRowTitle">{response.name}</span>
                  <span className="itemRowMeta">
                    {[response.email, response.isUser ? text.signedIn : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <RemoveButton
                  label={text.removeResponse(response.name)}
                  onClick={() => setPending({ kind: 'removeResponse', id: response.id, name: response.name })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )

  return (
    <div className="pollDetails">
      {chosen && (
        <div className="pollChosen" role="status">
          <p className="pollChosenTitle">{text.chosen(labelOf(chosen))}</p>
          {poll.eventId && <p className="formHint">{text.eventCreated}</p>}
        </div>
      )}
      {isOpen ? (
        <Tabs
          label={text.tabsLabel}
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'results', label: text.tabs.results(poll.responses.length), content: results },
            { value: 'invite', label: text.tabs.invite, content: invite },
          ]}
        />
      ) : (
        results
      )}
      <div className="buttonRow">
        {isOpen && (
          <Button variant="outline" onClick={onEdit}>
            {text.edit}
          </Button>
        )}
        <Button variant="dangerOutline" onClick={() => setPending({ kind: 'remove' })}>
          {text.remove}
        </Button>
      </div>
      {pending?.kind === 'close' && (
        <ConfirmModal
          title={text.chooseTitle}
          confirmLabel={text.choose}
          pendingLabel={text.choosing}
          tone="neutral"
          onConfirm={async () => {
            await polls.close(poll.id, pending.option.id)
          }}
          onClose={() => setPending(null)}
        >
          {text.chooseMessage(labelOf(pending.option))}
        </ConfirmModal>
      )}
      {pending?.kind === 'renew' && (
        <ConfirmModal
          title={text.renewTitle}
          confirmLabel={text.renew}
          pendingLabel={text.renewing}
          onConfirm={async () => {
            await polls.renew(poll.id)
          }}
          onClose={() => setPending(null)}
        >
          {text.renewMessage}
        </ConfirmModal>
      )}
      {pending?.kind === 'remove' && (
        <ConfirmModal
          title={text.removeTitle}
          confirmLabel={text.remove}
          pendingLabel={text.removing}
          onConfirm={async () => {
            await polls.remove(poll.id)
            onRemoved()
          }}
          onClose={() => setPending(null)}
        >
          {text.removeMessage(poll.title)}
        </ConfirmModal>
      )}
      {pending?.kind === 'removeResponse' && (
        <ConfirmModal
          title={text.removeResponseTitle}
          confirmLabel={text.removeResponse(pending.name)}
          pendingLabel={text.removingResponse}
          onConfirm={async () => {
            await polls.removeResponse(poll.id, pending.id)
          }}
          onClose={() => setPending(null)}
        >
          {text.removeResponseMessage(pending.name)}
        </ConfirmModal>
      )}
    </div>
  )
}
