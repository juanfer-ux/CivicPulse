import { TimelineViewChart } from '@/components/TimelineViews'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import type { TimelineView } from '@/lib/timelineViews'
import { useProblemDetail } from '@/lib/useProblemDetail'

/** The Recurrence timeline module: the chart that was added from the answer (owner, 2026-12-04: it had drawn the old lanes), for any recurrence. It fills its box, so on the bottom strip it uses the whole width and height. */
export default function TimelineModule({ problem, openDetail, view }: { problem: ProblemRow; openDetail: ProblemDetailData | null; view: TimelineView }) {
  const detail = useProblemDetail(problem.id, openDetail) // `openDetail` is passed only when this recurrence is the open one
  if (!detail) return <p className="text-meta text-muted-foreground">Loading…</p>
  return <TimelineViewChart fill detail={detail} status={problem.status} view={view} />
}
