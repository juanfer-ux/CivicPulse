import { CategoryMatch } from '@/components/CategoryMatch'
import { stats } from '@/components/ProblemDetail'
import type { Incident } from '@/lib/incidents'
import type { Shape } from '@/lib/modules'
import type { ProblemRow } from '@/lib/problems'

const label = (s: string) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
/** An incident's own numbers, all read from its row (no new data): the AI's confidence, how long after it happened it was reported, its validation and its status. */
const incidentStats = (i: Incident) => [
  { label: 'AI category match', value: <CategoryMatch confidence={i.ai_confidence} /> },
  { label: 'Reported after', value: `${Math.max(0, Math.round((new Date(i.reported_at).getTime() - new Date(i.occurred_at).getTime()) / 3600000))} h` },
  { label: 'Validation', value: label(i.validation_status) },
  { label: 'Status', value: label(i.status) },
]

/** The Numbers module: a recurrence's five numbers (the same ones as the header's column), laid out for its area: a column in three columns, with the last two of five sharing the second row (Figma Module Card, 2026-11-28: no icons), the bottom strip (4:2) in one row of five. */
export default function NumbersModule({ problem, incident, shape }: { problem?: ProblemRow; incident?: Incident; shape: Shape }) {
  const big = shape === '4:4'
  const items = problem ? stats(problem) : incident ? incidentStats(incident) : []
  const halves = shape === '4:3' && items.length === 5
  const cols = shape === '4:2' ? 'grid-cols-5' : big ? 'grid-cols-2' : halves ? 'grid-cols-6' : 'grid-cols-3'
  return (
    <dl className={`grid gap-x-3 gap-y-2 ${cols}`}>
      {items.map((x, n) => (
        <div key={x.label} className={`flex min-w-0 flex-col gap-0.5 ${halves ? (n < 3 ? 'col-span-2' : 'col-span-3') : ''}`}>
          <dt className="truncate text-meta text-(--fg-secondary)">{x.label}</dt>
          <dd className={`truncate text-(--fg-primary) ${big ? 'text-heading' : 'text-subtitle'}`}>{x.value}</dd>
        </div>
      ))}
    </dl>
  )
}
