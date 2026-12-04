import { TimelineViewChart } from '@/components/TimelineViews'
import { useModules } from '@/components/modules/ModulesProvider'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import { useProblemDetail } from '@/lib/useProblemDetail'

/** The Recurrence timeline module: the chart that was added from the answer (owner, 2026-12-04: it had drawn the old lanes), for any recurrence. It fills its box, so on the bottom strip it uses the whole width and height. */
export default function TimelineModule({ problem, openDetail }: { problem: ProblemRow; openDetail: ProblemDetailData | null }) {
  const detail = useProblemDetail(problem.id, openDetail) // `openDetail` is passed only when this recurrence is the open one
  const { timelineView } = useModules()
  if (!detail) return <p className="text-meta text-muted-foreground">Loading…</p>
  return <TimelineViewChart fill detail={detail} status={problem.status} view={timelineView} />
}
