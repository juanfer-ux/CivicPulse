import { ProblemTimeline } from '@/components/ProblemTimeline'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import { useProblemDetail } from '@/lib/useProblemDetail'

/** The Recurrence timeline module: the same chart as the history card, for any recurrence. The zone gives it a box; the chart scrolls inside when the box is short. */
export default function TimelineModule({ problem, openDetail }: { problem: ProblemRow; openDetail: ProblemDetailData | null }) {
  const detail = useProblemDetail(problem.id, openDetail) // `openDetail` is passed only when this recurrence is the open one
  if (!detail) return <p className="text-meta text-muted-foreground">Loading…</p>
  return (
    <ScrollArea className="h-full w-full" viewportClassName="[&>div]:!block"> {/* Radix wraps the content in a table, which would let the chart shrink instead of filling the width */}
      <ProblemTimeline detail={detail} status={problem.status} onSelectIncident={() => {}} />
    </ScrollArea>
  )
}
