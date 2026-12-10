import { DecisionButtons } from '../../../components/DecisionButtons.tsx'
import { ItemList } from '../../../components/ItemList.tsx'
import { PageSection } from '../../../components/PageSection.tsx'
import { useI18n } from '../../../i18n/index.ts'
import { timeToMinutes } from '../../../utils/date.ts'
import type { ResourceDecision, ResourceRequest } from '../utils/resources.ts'

type ResourceRequestsProps = {
  requests: readonly ResourceRequest[]
  onDecide: (request: ResourceRequest, decision: ResourceDecision) => Promise<void>
}

export function ResourceRequests({ requests, onDecide }: ResourceRequestsProps) {
  const { m, format } = useI18n()
  const text = m.resources.requests

  const period = (request: ResourceRequest) => {
    const days =
      request.startDate === request.endDate
        ? format.fullDay(request.startDate)
        : `${format.fullDay(request.startDate)} – ${format.fullDay(request.endDate)}`
    if (request.allDay) return days
    return `${days}, ${format.time(timeToMinutes(request.start))} – ${format.time(timeToMinutes(request.end))}`
  }

  return (
    <PageSection title={text.title} description={text.description}>
      <ItemList items={requests} empty={text.empty} className="resourceRequests">
        {(request) => (
          <li key={`${request.eventId}:${request.resourceId}`} className="resourceRequest">
            <p className="resourceRequestTitle">
              <strong>{request.resourceName}</strong> · {request.title}
            </p>
            <p className="resourceMeta">
              {[
                period(request),
                request.recurring && text.recurring,
                request.bookedBy && text.by(request.bookedBy.name),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <DecisionButtons
              labels={{
                accept: text.confirm,
                accepting: text.confirming,
                decline: text.decline,
                declining: text.declining,
              }}
              onAccept={() => onDecide(request, 'confirmed')}
              onDecline={() => onDecide(request, 'declined')}
            />
          </li>
        )}
      </ItemList>
    </PageSection>
  )
}
