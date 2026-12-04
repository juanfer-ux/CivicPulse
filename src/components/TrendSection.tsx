import { useState } from 'react'
import { ArrowUp, Warning } from '@phosphor-icons/react'
import { label } from '@/lib/incidents'
import { afterEach, dayOf, dayText, headline, seriesOf, type Series } from '@/lib/overviewChart'
import type { ProblemDetailData } from '@/lib/problems'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const Act = ({ color }: { color: string }) => <Warning weight="fill" className="fill-stroke fill-stroke-out size-4 shrink-0" style={{ color }} aria-hidden />

/** The History column's "Trend" section (owner, 2026-11-30: C3 from `/#overview-chart`; "Reports over time" for part of that day), under the overview unless moved. */
export function TrendSection({ detail, status }: { detail: ProblemDetailData | null; status: ProblemStatus }) {
  const [today] = useState(() => new Date().toISOString())
  return (
    <div className="bg-(--neutral-900) p-4"> {/* Figma Trend Section (2026-12-02, latest): the body is `neutral-900` again and the actions table box is `neutral-800` (the other way round for a moment) */}
      {detail ? <RunningTotal series={seriesOf(detail, label)} color={`var(${PROBLEM_STATUS[status].token})`} today={today} /> : <p className="text-meta text-muted-foreground">Loading…</p>}
    </div>
  )
}

/** The sentence with its arrow; the running total with each action on the line; then the actions as a table, newest first, with the reports that followed each (owner's Figma Trend Section, 2026-12-01). `color` is the recurrence's status color. */
export function RunningTotal({ series, color, today }: { series: Series; color: string; today: string }) {
  const said = headline(series, today)
  const actions = afterEach(series).reverse()
  const rising = said.main.startsWith('No') ? false : !said.main.includes('no action')
  return (
    <div className="flex flex-col gap-4"> {/* Figma Trend Section (2026-12-03): 16 px between the summary and the table */}
      <div className="flex flex-col">
        <p className="flex items-center gap-1">
          <span className="grid size-6 shrink-0 place-items-center">{rising && <ArrowUp className="size-4 text-(--red-400)" aria-hidden />}</span>
          <span className="flex flex-col">
            <span className="text-body-sm-medium text-(--fg-primary)">{said.main}</span>
            {said.quiet && <span className="text-caption text-(--fg-secondary)">{said.quiet}</span>}
          </span>
        </p>
        {series.reports.length > 0 && <Chart series={series} color={color} today={today} />}
      </div>
      {actions.length > 0 && (
        <div> {/* Figma Action Report List (2026-12-03, latest): no fill, no outline, no 4 px frame around it; 268 wide. The header keeps only a 1 px `neutral-500` line under it, the rows have no lines between them */}
          <div className="flex justify-between gap-2.5 border-b border-(--neutral-500) px-1.5 py-2.5 text-caption text-(--fg-secondary)"><span>Action</span><span>Reports</span></div>
          <ul aria-label="Actions" className="flex flex-col py-1">
            {actions.map((a) => (
              <li key={a.at} className="flex items-center gap-1 py-2.5"> {/* Figma Report Action Row: 10 px above and below, 4 px between the mark and the text */}
                <span className="flex items-start self-stretch px-1 py-0.5"><Act color={color} /></span> {/* the mark is at the top of the row */}
                <div className="flex min-w-0 flex-1 items-center gap-6">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-body-sm text-(--fg-secondary)">{a.name}</span>
                    <span className="text-caption-medium text-(--fg-tertiary)">{dayText(dayOf(a.at))}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1 px-1.5 whitespace-nowrap">
                    <span className="text-right text-body-sm-medium text-(--fg-emphasis)">{a.reports ? `${a.reports} New` : 'None after'}</span>
                    {a.reports > 0 && <span className="text-caption text-(--fg-secondary)">After {plural(a.days, 'day')}</span>}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Chart({ series, color, today }: { series: Series; color: string; today: string }) {
  const days = series.reports.map(dayOf).sort((a, b) => a - b)
  const actions = afterEach(series)
  const n = days.length
  const acted = actions.map((a) => dayOf(a.at))
  const from = Math.min(days[0], ...acted)
  const to = Math.max(dayOf(today), days[n - 1], ...acted)
  const x = (day: number) => ((day - from) / (to - from || 1)) * 100
  const y = (k: number) => 100 - (k / n) * 85 // Figma: the line tops out 14 px down a 92 px plot (85 %), room above it for the total
  const upTo = (day: number) => days.filter((d) => d <= day).length
  const line = days.reduce((d, day, i) => `${d} H ${x(day)} V ${y(i + 1)}`, `M 0 ${y(0)}`) + ' H 100'
  return (
    <div role="img" aria-label={`Running total: ${plural(n, 'report')} from ${dayText(days[0])} to ${dayText(to)}.`} className="flex flex-col gap-1.5">
      <div className="flex flex-col gap-3 px-2 pt-0.5 pb-2"> {/* Figma plot area: 8 px at the sides and bottom, 2 px above */}
        <span className="text-right text-subtitle-strong text-(--fg-emphasis)">{n}</span>
        <div className="relative h-[93px] border-b border-(--neutral-500)">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
            <path d={`${line} V 100 H 0 Z`} fill="var(--cobalt-600)" opacity="0.35" />
            <path d={line} fill="none" stroke="var(--cobalt-100)" strokeWidth="1.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* each action sits on the line, where the total stood that day */}
          {actions.map((a) => (
            <span key={a.at} className="absolute grid size-[22px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-xs" style={{ left: `${x(dayOf(a.at))}%`, top: `${y(upTo(dayOf(a.at)))}%` }} title={`${dayText(dayOf(a.at))}: ${a.name} · ${plural(a.reports, 'report')} after`}>
              <Act color={color} />
            </span>
          ))}
          {/* pointing at a day with reports shows its total */}
          {[...new Set(days)].map((d) => <span key={d} className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--cobalt-200) opacity-0 hover:opacity-100" style={{ left: `${x(d)}%`, top: `${y(upTo(d))}%` }} title={`${dayText(d)}: ${plural(upTo(d), 'report')} so far`} />)}
          <span className="absolute right-0 size-1.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-(--cobalt-200) ring-1 ring-(--neutral-900)" style={{ top: `${y(n)}%` }} />
        </div>
      </div>
      <div className="flex justify-between text-caption text-(--fg-secondary)">
        <span>{dayText(from)}</span>
        <span>{dayText(to)}</span>
      </div>
    </div>
  )
}
