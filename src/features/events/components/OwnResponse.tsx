import { useState } from 'react'
import { SegmentedControl } from '../../../components/SegmentedControl.tsx'
import { ErrorMessage } from '../../../components/StatusMessage.tsx'
import type { AttendeeStatus } from '../../../domain/event.ts'
import { useAsyncAction } from '../../../hooks/useAsyncAction.ts'
import { useI18n } from '../../../i18n/index.ts'

export type EventAnswer = Exclude<AttendeeStatus, 'needsAction'>

const ANSWERS: readonly EventAnswer[] = ['accepted', 'tentative', 'declined']
const NO_ANSWER = ''

const isAnswer = (value: string): value is EventAnswer => (ANSWERS as readonly string[]).includes(value)

type OwnResponseProps = {
  status: AttendeeStatus
  onRespond: (status: EventAnswer) => Promise<void>
}

export function OwnResponse({ status, onRespond }: OwnResponseProps) {
  const { m } = useI18n()
  const [answer, setAnswer] = useState(status)
  const { run, error } = useAsyncAction(async (next: EventAnswer) => {
    const previous = answer
    setAnswer(next)
    try {
      await onRespond(next)
    } catch (caught) {
      setAnswer(previous)
      throw caught
    }
  })

  return (
    <div className="ownResponse">
      <span className="ownResponseLabel" aria-hidden="true">
        {m.events.yourResponse}
      </span>
      <SegmentedControl<EventAnswer | typeof NO_ANSWER>
        label={m.events.yourResponse}
        value={isAnswer(answer) ? answer : NO_ANSWER}
        options={ANSWERS.map((value) => ({ value, label: m.events.respond[value] }))}
        onChange={(next) => {
          if (isAnswer(next) && next !== answer) void run(next)
        }}
      />
      <ErrorMessage message={error} />
    </div>
  )
}
