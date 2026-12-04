import { useEffect, useMemo, useRef, useState } from 'react'
import { CartesianGrid, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from 'recharts'
import { Plate } from '@/components/Plate'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Warning } from '@phosphor-icons/react'
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart'
import { label } from '@/lib/incidents'
import type { ProblemDetailData } from '@/lib/problems'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'
import { buildTimeline, tickLabel, type Lane, type TimelinePoint } from '@/lib/timeline'

const tick = { fill: 'var(--fg-secondary)', fontSize: 13 }
/** One look per lane, in the answer charts' cobalt shades (owner, 2026-11-30; the recurrence's status color before). The legend and the marks read the same table. */
const MARK: Record<Exclude<Lane, 'intervention'>, string> = { occurrence: 'var(--cobalt-200)', report: 'var(--cobalt-400)', event: 'var(--cobalt-100)' }
const LANE_PX = 44
type ShapeProps = { cx?: number; cy?: number; size?: number; payload?: TimelinePoint }

/**
 * A problem's whole history as one chart (owner, 2026-11-02): a time axis to scale with a lane for the occurrences (dot size = reports), one for the reports
 * themselves, one for the interventions and one for events. Hover tells what a mark is; a click on a report opens it, a click on anything else asks the occurrences history to scroll to it.
 * With many occurrences the chart gets wider and the box scrolls sideways. Drawn like an answer chart (owner, 2026-11-30): the caller puts it in the dark chart box.
 */
export function ProblemTimeline({ detail, status, onSelectIncident, onPick }: { detail: ProblemDetailData; status: ProblemStatus; onSelectIncident: (id: string) => void; onPick?: (id: string) => void }) {
  const tl = useMemo(() => buildTimeline(detail, label), [detail])
  const [pick, setPick] = useState<string | null>(null)
  // The vehicle being pointed at, or pinned by a click: its marks stay, the rest fade (owner, 2026-11-30).
  const [pinned, setPinned] = useState<string | null>(null)
  const [pointed, setPointed] = useState<string | null>(null)
  const plate = pointed ?? pinned
  const statusColor = `var(${PROBLEM_STATUS[status].token})` // an intervention is the recurrence's triangle, in its status color (owner, 2026-11-30; a diamond before)
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth // many occurrences: open at the latest end
  }, [tl])
  const sel = tl.points.find((p) => p.id === pick) ?? [...tl.points].reverse().find((p) => p.lane === 'occurrence') ?? null
  const occurrenceId = sel?.occurrenceId
  const inLane = (lane: Lane) => tl.points.filter((p) => p.lane === lane)
  const maxReports = Math.max(1, ...inLane('occurrence').map((p) => p.size))
  const config = { occurrence: { label: 'Occurrences', color: MARK.occurrence } } satisfies ChartConfig

  const hit = (d: unknown) => {
    const p = ((d as { payload?: TimelinePoint }).payload ?? d) as TimelinePoint
    if (p.incidentId) onSelectIncident(p.incidentId)
    else {
      setPick(p.id)
      onPick?.(p.id) // the occurrences history scrolls to it
    }
  }
  /** A round mark: filled, hollow when the report only needs review, with a ring when it belongs to the selected occurrence. */
  const dot = (fill: string) => (props: ShapeProps) => {
    const { cx = 0, cy = 0, size = 30, payload } = props
    const ring = !!payload && (plate ? payload.plate === plate : payload.id === sel?.id || (payload.lane === 'report' && !!occurrenceId && payload.occurrenceId === occurrenceId))
    return (
      <circle cx={cx} cy={cy} r={Math.sqrt(size / Math.PI)} fill={payload?.proposed ? 'none' : fill} stroke={payload?.proposed ? fill : ring ? 'var(--neutral-100)' : 'none'} strokeWidth={1.5} opacity={plate && payload?.plate !== plate ? 0.25 : 1} className="cursor-pointer" />
    )
  }

  if (!tl.points.length) return <p className="text-meta text-muted-foreground">No history yet.</p>

  return (
    <div className="flex flex-col gap-3">
      {tl.summary && <p className="text-body-sm-medium text-foreground">{tl.summary}</p>}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-meta text-muted-foreground" aria-hidden>
        {tl.lanes.map((l) => (
          <li key={l.lane} className="flex items-center gap-2">
            {l.lane === 'intervention' ? <Warning weight="fill" className="fill-stroke fill-stroke-out size-4 shrink-0" style={{ color: statusColor }} aria-hidden /> : <span className={`size-2 shrink-0 ${l.lane === 'event' ? '' : 'rounded-full'}`} style={{ background: MARK[l.lane] }} />}
            {l.label}
            <span className="text-meta-medium tabular-nums text-foreground">{inLane(l.lane).length}</span>
            {l.lane === 'report' && inLane('report').some((p) => p.proposed) && ' (hollow: needs review)'}
          </li>
        ))}
      </ul>
      <ScrollArea viewportRef={scroller} horizontal role="img" aria-label={`History chart: ${inLane('occurrence').length} Occurrences, ${inLane('report').length} Reports, ${inLane('intervention').length} Interventions. The same history is in the list below.`}>
        <div style={{ minWidth: tl.minWidth }}>
          <ChartContainer config={config} className="w-full" style={{ height: tl.lanes.length * LANE_PX + 32 }}>
            <ScatterChart margin={{ top: 8, right: 28, bottom: 0, left: 28 }}> {/* room for the first and last date, which were cut (2026-11-30) */}
              <CartesianGrid horizontal={false} stroke="var(--neutral-700)" />
              <XAxis type="number" dataKey="t" domain={tl.domain} ticks={tl.ticks} interval={0} tickFormatter={(t: number) => tickLabel(t, tl.mode, tl.withYear)} tickLine={false} axisLine={false} tick={tick} />
              <YAxis type="number" dataKey="y" domain={[-0.6, tl.lanes.length - 0.4]} hide />
              <ZAxis zAxisId="reports" type="number" dataKey="size" domain={[0, maxReports]} range={[60, 420]} />
              <ZAxis zAxisId="mark" type="number" dataKey="size" domain={[0, 1]} range={[50, 50]} />
              {tl.lanes.map((l) => <ReferenceLine key={l.lane} y={l.y} stroke="var(--neutral-700)" />)}
              <ChartTooltip cursor={false} content={({ active, payload }) => (active && payload?.length ? <div className="max-w-[320px] rounded-lg border border-(--neutral-700) bg-background px-2.5 py-1.5 text-meta text-foreground shadow-xl">{(payload[0].payload as TimelinePoint).text}</div> : null)} />
              <Scatter isAnimationActive={false} data={inLane('occurrence')} zAxisId="reports" shape={dot(MARK.occurrence)} onClick={hit} />
              <Scatter isAnimationActive={false} data={inLane('report')} zAxisId="mark" shape={dot(MARK.report)} onClick={hit} />
              <Scatter isAnimationActive={false} data={inLane('intervention')} zAxisId="mark" shape={({ cx = 0, cy = 0 }: ShapeProps) => <Warning x={cx - 8} y={cy - 8} width={16} height={16} weight="fill" color={statusColor} className="fill-stroke fill-stroke-out cursor-pointer" />} onClick={hit} />
              <Scatter isAnimationActive={false} data={inLane('event')} zAxisId="mark" fill={MARK.event} shape="square" onClick={hit} />
            </ScatterChart>
          </ChartContainer>
        </div>
      </ScrollArea>
      {/* The plates, in a row under the chart: under each dot they would cover each other when two vehicles are reported the same day. */}
      {tl.vehicles.length > 0 && (
        <ul className="flex flex-wrap gap-x-3 gap-y-2" aria-label="Vehicles">
          {tl.vehicles.map((v) => (
            <li key={v.plate}>
              <button type="button" aria-pressed={pinned === v.plate} onClick={() => setPinned((p) => (p === v.plate ? null : v.plate))} onPointerEnter={() => setPointed(v.plate)} onPointerLeave={() => setPointed(null)} onFocus={() => setPointed(v.plate)} onBlur={() => setPointed(null)} className={`flex cursor-pointer items-center gap-1.5 rounded-sm p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring ${pinned === v.plate ? 'bg-(--neutral-700)' : 'hover:bg-(--neutral-800)'}`}>
                <Plate p={v.plate} />
                <span className="text-meta text-muted-foreground">{v.days > 1 ? `${v.days} days` : v.firstDay}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
