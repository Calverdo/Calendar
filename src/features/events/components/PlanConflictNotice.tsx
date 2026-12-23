import { Button } from '../../../components/Button.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { useOverlapQuery } from '../hooks/useOverlapQuery.ts'
import type { EventInput } from '../../../domain/event.ts'
import type { OverlapQuery } from '../../../domain/overlap.ts'

export type PlanConflict = { taskId: string; title: string }

export type PlanConflictCheck = (query: OverlapQuery) => Promise<readonly PlanConflict[]>

export const REPLAN_SUBMITTER = 'replanTask'

const NONE: readonly PlanConflict[] = []

type PlanConflictNoticeProps = {
  values: EventInput
  check: PlanConflictCheck
  canReplan: boolean
  isPending: boolean
}

export function PlanConflictNotice({ values, check, canReplan, isPending }: PlanConflictNoticeProps) {
  const { m, format } = useI18n()
  const conflicts = useOverlapQuery(values, check, NONE)

  if (conflicts.length === 0) return null
  const titles = format.list(conflicts.map(({ title }) => m.events.planConflictTask(title)))
  return (
    <div className="overlapNotice planConflictNotice" role="status">
      <p>{m.events.planConflict(titles)}</p>
      {canReplan && (
        <Button
          type="submit"
          variant="outline"
          name={REPLAN_SUBMITTER}
          value={conflicts[0].taskId}
          disabled={isPending}
        >
          {m.events.saveAndReplan}
        </Button>
      )}
    </div>
  )
}
