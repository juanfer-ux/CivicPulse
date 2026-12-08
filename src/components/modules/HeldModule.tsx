import { useState } from 'react'
import { ModuleRows } from '@/components/modules/ModuleRows'
import { label } from '@/lib/incidents'
import { heldAfter } from '@/lib/moduleData'
import type { Shape } from '@/lib/modules'
import { dayOf, dayText, seriesOf } from '@/lib/overviewChart'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import { useProblemDetail } from '@/lib/useProblemDetail'

/** "Did actions hold?": for each action on the recurrence, how long until it came back. */
export default function HeldModule({ problem, openDetail, shape }: { problem: ProblemRow; openDetail: ProblemDetailData | null; shape: Shape }) {
  const detail = useProblemDetail(problem.id, openDetail)
  const [today] = useState(() => new Date().toISOString())
  if (!detail) return <p className="text-meta text-muted-foreground">Loading…</p>
  const rows = heldAfter(seriesOf(detail, label), today).slice(0, 4)
  if (!rows.length) return <p className="text-meta text-muted-foreground">No action has been taken on this recurrence yet.</p>
  const max = Math.max(1, ...rows.map((r) => r.days))
  return <ModuleRows label="How long each action held" shape={shape} rows={rows.map((r) => ({ key: r.at, name: r.name, value: `${r.days} ${r.days === 1 ? 'day' : 'days'}`, share: r.days / max, note: `${dayText(dayOf(r.at))} · ${r.back ? 'then it came back' : 'no report since'}` }))} />
}
