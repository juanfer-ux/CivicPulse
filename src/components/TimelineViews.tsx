import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Warning } from '@phosphor-icons/react'
import { Plate } from '@/components/Plate'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { label } from '@/lib/incidents'
import type { ProblemDetailData } from '@/lib/problems'
import { pickReport, previewReports, useReportLink } from '@/lib/reportLink'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'
import { tickLabel, type Timeline } from '@/lib/timeline'
import { PEAKS, byDay, calendar, timeSummary, timelineData, type Action, type Report, type TimelineView } from '@/lib/timelineViews'

/** The three views of a recurrence's history (owner, 2026-11-30, picked from `/#timeline-options`), in the answer charts' cobalt shades; plates as History draws them, actions as the recurrence's triangle in its status color. The caller puts one in the chart box and says what it shows (`timelineTalk`). */

const Act = ({ color, title }: { color: string; title?: string }) => (
  <span title={title} className="grid place-items-center">
    <Warning weight="fill" className="fill-stroke fill-stroke-out size-4" style={{ color }} aria-hidden />
  </span>
)
const actionText = (a: Action) => `${a.date} · ${a.name} · ${a.agency} · Outcome: ${a.outcome}`

/** Where a moment sits across a plot, in %. */
const across = (tl: Timeline) => (t: number) => ((t - tl.domain[0]) / (tl.domain[1] - tl.domain[0])) * 100
/** The actions under a plot, then the dates; indented like the plot above. */
function Under({ tl, actions, color }: { tl: Timeline; actions: Action[]; color: string }) {
  const x = across(tl)
  return (
    <div className="mr-6 ml-24">
      <div className="relative h-5">
        {actions.map((a) => <span key={a.id} className="absolute -translate-x-1/2" style={{ left: `${x(a.at)}%` }}><Act color={color} title={actionText(a)} /></span>)}
      </div>
      <div className="relative h-5 text-body-sm text-(--fg-secondary)" aria-hidden>
        {tl.ticks.map((t) => <span key={t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(t)}%` }}>{tickLabel(t, tl.mode, tl.withYear)}</span>)}
      </div>
    </div>
  )
}
const ActionLines = ({ tl, actions, color }: { tl: Timeline; actions: Action[]; color: string }) => actions.map((a) => <span key={a.id} className="absolute inset-y-0 border-l border-dashed opacity-60" style={{ left: `${across(tl)(a.at)}%`, borderColor: color }} aria-hidden />)

/** The plot's grid (owner, 2026-12-08): a thin frame and a line at each date under it, the same quiet line as the rows and hours. A ring, not a border, so nothing shifts. */
const Grid = ({ tl }: { tl: Timeline }) => (
  <span className="pointer-events-none absolute inset-0 ring-1 ring-(--neutral-700) ring-inset" aria-hidden>
    {tl.ticks.map((t) => <span key={t} className="absolute inset-y-0 border-l border-(--neutral-700)" style={{ left: `${across(tl)(t)}%` }} />)}
  </span>
)

/** `fill`: the chart takes the height of its box (a docked module) instead of its own fixed size, so on the bottom strip it uses the whole width and height (owner, 2026-12-04). */
type Props = { tl: Timeline; reports: Report[]; actions: Action[]; color: string; fill?: boolean }

/** One row per vehicle, one mark per day it was reported. */
function Vehicles({ tl, reports, actions, color, fill }: Props) {
  const x = across(tl)
  if (!tl.vehicles.length) return <p className="text-meta text-muted-foreground">No plates are recorded for this recurrence.</p>
  return (
    <div className={`flex flex-col gap-3 ${fill ? 'h-full' : ''}`}>
      <ScrollArea className={fill ? 'min-h-0 flex-1' : undefined} viewportClassName={`${fill ? '' : 'max-h-[320px]'} [&>div]:!block`}>
        <div className="relative flex flex-col">
          <div className="pointer-events-none absolute inset-y-0 right-6 left-24"><Grid tl={tl} /><ActionLines tl={tl} actions={actions} color={color} /></div>
          {tl.vehicles.map((v) => (
            <div key={v.plate} className="flex h-7 items-center gap-3 rounded-sm hover:bg-(--neutral-800)">
              <span className="w-[84px] shrink-0"><Plate p={v.plate} /></span>
              <span className="relative mr-6 h-full flex-1 after:absolute after:inset-x-0 after:top-1/2 after:h-px after:bg-(--neutral-700)">
                {byDay(reports.filter((r) => r.plate === v.plate)).map((day) => {
                  const text = `${v.plate} · ${day[0].date} · ${day.map((r) => r.clock).join(', ')}`
                  return <span key={day[0].day} role="img" aria-label={text} title={text} className="absolute top-1/2 z-10 flex h-4 min-w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-(--cobalt-200) px-1 text-caption-sm-strong text-(--neutral-900)" style={{ left: `${x(day[0].at)}%` }}>{day.length}</span>
                })}
              </span>
            </div>
          ))}
        </div>
      </ScrollArea>
      <Under tl={tl} actions={actions} color={color} />
    </div>
  )
}

/** The date across, the time of day down. */
function TimeOfDay({ tl, reports, actions, color, fill }: Props) {
  const x = across(tl)
  const summary = timeSummary(reports)
  const lo = Math.max(0, Math.floor(Math.min(24, ...reports.map((r) => r.hour))) - 1)
  const hi = Math.min(24, Math.ceil(Math.max(0, ...reports.map((r) => r.hour))) + 1)
  const y = (h: number) => ((h - lo) / (hi - lo || 1)) * 100
  const step = hi - lo > 12 ? 4 : 2
  const hours = Array.from({ length: 25 }, (_, h) => h).filter((h) => h % step === 0 && h > lo && h < hi)
  return (
    <div className={`flex flex-col gap-3 ${fill ? 'h-full' : ''}`}>
      <div className={`mr-6 flex gap-3 ${fill ? 'min-h-0 flex-1' : ''}`} role="img" aria-label={summary.text}>
        <div className={`relative ${fill ? '' : 'h-56'} w-[84px] shrink-0 text-body-sm text-(--fg-secondary)`} aria-hidden>
          {hours.map((h) => <span key={h} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(h)}%` }}>{h}:00</span>)}
        </div>
        <div className={`relative ${fill ? '' : 'h-56'} flex-1 overflow-hidden`}>
          <Grid tl={tl} />
          {hours.map((h) => <span key={h} className="absolute inset-x-0 border-t border-(--neutral-700)" style={{ top: `${y(h)}%` }} aria-hidden />)}
          {summary.peaked && PEAKS.filter((p) => p.to > lo && p.from < hi).map((p) => (
            <span key={p.name} className="absolute inset-x-0 rounded-sm bg-(--cobalt-400)/15" style={{ top: `${y(Math.max(lo, p.from))}%`, height: `${y(Math.min(hi, p.to)) - y(Math.max(lo, p.from))}%` }}>
              <span className="absolute top-1 right-2 text-caption text-(--fg-secondary)">{p.name}</span>
            </span>
          ))}
          <ActionLines tl={tl} actions={actions} color={color} />
          {reports.map((r) => <span key={r.reference} className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--cobalt-200) ring-2 ring-(--neutral-900)" style={{ left: `${x(r.at)}%`, top: `${y(r.hour)}%` }} title={`${r.reference}${r.plate ? ` · ${r.plate}` : ''} · ${r.date}, ${r.clock}`} />)}
        </div>
      </div>
      <Under tl={tl} actions={actions} color={color} />
    </div>
  )
}

/** The calendar's hover card, in the look of the map's hover cards (Figma Recurrence Card / Incident Hover Card, owner 2026-12-04): `neutral-800`, a 1 px `neutral-600` line, a shadow, the title over what happened that day (the weekday and date, then the reports in `fg-primary`, each action in `fg-secondary` with its triangle). */
function DayCard({ cell, color, children }: { cell: ReturnType<typeof calendar>['cells'][number]; color: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top" className="flex w-60 flex-col gap-3 rounded-md border border-(--neutral-600) px-[11px] py-[15px] shadow-lg">
        <p className="px-1 text-body-medium text-(--fg-primary)">{cell.full}</p>
        <div className="flex flex-col gap-0.5 px-1 text-body-sm">
          {cell.reports > 0 && <p className="text-(--fg-primary)">{cell.reports} {cell.reports === 1 ? 'report' : 'reports'}</p>}
          {cell.actions.map((a) => <p key={a.id} className="flex items-center gap-1.5 text-(--fg-secondary)"><Act color={color} />{a.name} · {a.outcome}</p>)}
        </div>
      </TooltipContent>
    </Tooltip>
  )
}

/** 0, 1, 2, 3 or more reports on a day (owner, 2026-12-04, option C "pale top" of `/#timeline-options`): the widest steps. The action triangle is the status's 400 step (`Weeks` gets it as `color`), centered, with a 1.6 px outside outline in its 900 step in the cells only. */
const TONE = ['var(--neutral-800)', 'var(--cobalt-500)', 'var(--cobalt-400)', 'var(--cobalt-200)']
/** A calendar, one column a week; a long history scrolls sideways. With its recurrence open it drives the map (owner, 2026-12-01): pointing at a day lights its reports, a click opens the first and a second click closes it; a click on an action lights the reports that followed it. The open report's day has a ring. */
function Weeks({ reports, actions, color, fill }: Props) {
  const c = calendar(reports, actions)
  const link = useReportLink()
  const live = new Set(link.ids)
  const linked = reports.some((r) => live.has(r.id))
  const [pointed, setPointed] = useState<number | null>(null)
  const [pin, setPin] = useState<{ i: number; open: string | null } | null>(null) // the action whose reports are lit, until another report is opened or closed
  const pinned = pin && pin.open === link.open ? pin.i : null
  const lit = (i: number | null) => {
    const cell = i === null ? undefined : c.cells[i]
    return cell ? (cell.reports ? cell.ids : cell.followed).filter((id) => live.has(id)) : []
  }
  const preview = linked ? lit(pointed ?? pinned) : []
  const key = preview.join()
  useEffect(() => previewReports(key ? key.split(',') : []), [key])
  useEffect(() => () => previewReports([]), [])
  const followed = linked && pinned !== null ? new Set(c.cells[pinned]?.followed) : null
  return (
    <TooltipProvider><div className={`flex flex-col gap-3 ${fill ? 'h-full' : ''}`}>
      <div className={`flex gap-3 ${fill ? 'min-h-0 flex-1' : ''}`}>
        <div className="flex flex-col gap-1" aria-hidden>
          <span className="h-4" /> {/* the height of the dates over the columns */}
          <div className={`grid ${fill ? 'min-h-0 flex-1 grid-rows-7 py-0.5' : 'grid-rows-[repeat(7,20px)]'} gap-1 text-caption text-(--fg-tertiary)`}>
            {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((d, i) => <span key={i} className="flex items-center">{d}</span>)}
          </div>
        </div>
        <ScrollArea horizontal className="min-w-0 flex-1" viewportClassName={`[&>div]:!block ${fill ? '[&>div]:!h-full' : ''}`}>
          <div className={`flex flex-col gap-1 ${fill ? 'h-full' : ''}`}>
          <div className="grid h-4 shrink-0 gap-1 px-0.5 text-caption whitespace-nowrap text-(--fg-tertiary)" style={{ gridTemplateColumns: `repeat(${c.weeks}, minmax(14px, 1fr))` }} aria-hidden> {/* each column is a week: its first Monday is named at the start and where a month begins */}
            {c.starts.map((s, w) => <span key={w}>{s}</span>)}
          </div>
          <div role={linked ? 'group' : 'img'} aria-label={c.text} className={`grid grid-flow-col ${fill ? 'min-h-0 flex-1 grid-rows-7' : 'grid-rows-[repeat(7,20px)]'} gap-1 p-0.5`} style={{ gridTemplateColumns: `repeat(${c.weeks}, minmax(14px, 1fr))` }}>
            {c.cells.map((cell, i) => {
              const text = [cell.reports ? `${cell.reports} ${cell.reports === 1 ? 'report' : 'reports'}` : null, ...cell.actions.map((a) => `${a.name} (${a.outcome})`)].filter(Boolean).join(' · ')
              const card = (el: ReactNode) => (text ? <DayCard key={i} cell={cell} color={color}>{el}</DayCard> : el) // a day with nothing has no card
              const mine = cell.ids.filter((id) => live.has(id))
              const opened = linked && !!link.open && mine.includes(link.open)
              const act = cell.actions.length > 0 && <span className="grid place-items-center [&_path]:stroke-[3.2px]! [&_path]:stroke-[color:var(--tri-line)]!" style={{ '--tri-line': color.replace('400', '900') } as CSSProperties}><Act color={color} /></span> // 1.6 px outside the triangle (stroke 3.2, painted under the fill) in the status's 900 step, red-900 for active, so it reads on any tone (owner, 2026-12-04, a try; black at 2 and 3 px, red-900 at 1 px, the box and the corner were dropped)
              const look = { background: TONE[Math.min(cell.reports, 3)] }
              const title = text ? `${cell.full} · ${text}` : undefined
              if (!linked || !(mine.length || (cell.actions.length && !cell.reports))) return card(<span key={i} className={`relative grid place-items-center rounded-[3px] ${followed && cell.reports ? 'opacity-40' : ''}`} style={look}>{act}</span>)
              const faded = !!followed && cell.reports > 0 && !mine.some((id) => followed.has(id))
              return card(
                <button
                  key={i}
                  type="button"
                  className={`relative grid cursor-pointer place-items-center rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring ${opened || pinned === i ? 'ring-2 ring-(--neutral-100)' : 'hover:ring-1 hover:ring-(--neutral-300)'} ${faded ? 'opacity-40' : ''}`}
                  style={look}
                  aria-label={title}
                  aria-pressed={mine.length ? opened : pinned === i}
                  onPointerEnter={() => setPointed(i)}
                  onPointerLeave={() => setPointed(null)}
                  onFocus={() => setPointed(i)}
                  onBlur={() => setPointed(null)}
                  onKeyDown={(e) => e.key === 'Escape' && setPin(null)}
                  onClick={() => {
                    if (!mine.length) return setPin(pinned === i ? null : { i, open: link.open })
                    setPin(null)
                    pickReport(opened ? link.open! : mine[0])
                  }}
                >
                  {act}
                </button>,
              )
            })}
          </div>
          </div>
        </ScrollArea>
      </div>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-meta whitespace-nowrap text-muted-foreground">
        <li>One column a week, from Monday</li>
        {[1, 2, 3].map((n) => <li key={n} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: TONE[n] }} />{n === 3 ? '3 or more reports' : n === 1 ? '1 report' : '2 reports'}</li>)}
        <li className="flex items-center gap-2"><Act color={color} />Action</li>
      </ul>
    </div></TooltipProvider>
  )
}

const VIEWS = { vehicles: Vehicles, time: TimeOfDay, calendar: Weeks }

export function TimelineViewChart({ detail, status, view, fill }: { detail: ProblemDetailData; status: ProblemStatus; view: TimelineView; fill?: boolean }) {
  const data = useMemo(() => timelineData(detail, label), [detail])
  const View = VIEWS[view]
  if (!data.reports.length) return <p className="text-meta text-muted-foreground">No history yet.</p>
  return <View {...data} fill={fill} color={`var(${view === 'calendar' ? PROBLEM_STATUS[status].outline.replace('600', '400') : PROBLEM_STATUS[status].token})`} />
}
