import { useState } from 'react'
import { Warning } from '@phosphor-icons/react'
import { label } from '@/lib/incidents'
import { afterEach, dayOf, dayText, headline, seriesOf, type Series } from '@/lib/overviewChart'
import type { ProblemDetailData } from '@/lib/problems'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const Act = ({ color }: { color: string }) => <Warning weight="fill" className="size-4 shrink-0" style={{ color }} aria-hidden />

/** The History column's "Trend" section (owner, 2026-11-30: C3 from `/#overview-chart`; "Reports over time" for part of that day), under the overview unless moved. */
export function TrendSection({ detail, status }: { detail: ProblemDetailData | null; status: ProblemStatus }) {
  const [today] = useState(() => new Date().toISOString())
  return (
    <div className="p-4">
      {detail ? <RunningTotal series={seriesOf(detail, label)} color={`var(${PROBLEM_STATUS[status].token})`} today={today} /> : <p className="text-meta text-muted-foreground">Loading…</p>}
    </div>
  )
}

/** The sentence; the running total (one step per report, flat while nothing happens) with each action where it happened; then each action with the reports that followed it. `color` is the recurrence's status color. */
export function RunningTotal({ series, color, today }: { series: Series; color: string; today: string }) {
  const said = headline(series, today)
  const actions = afterEach(series)
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-col">
        <span className="text-body-sm-medium text-(--fg-primary)">{said.main}</span>
        {said.quiet && <span className="text-caption text-(--fg-secondary)">{said.quiet}</span>}
      </p>
      {series.reports.length > 0 && <Chart series={series} color={color} today={today} />}
      {actions.length > 0 && (
        <ul aria-label="Actions" className="flex flex-col">
          {actions.map((a) => (
            <li key={a.at} className="flex items-center gap-2 border-t border-(--neutral-700) py-1.5 text-body-sm">
              <Act color={color} />
              <span className="text-(--fg-primary)">{a.name}</span>
              <span className="flex-1 text-(--fg-tertiary)">{dayText(dayOf(a.at))}</span>
              <span className="whitespace-nowrap text-(--fg-secondary)">{a.reports ? `${plural(a.reports, 'report')} after` : 'None after'}</span>
            </li>
          ))}
        </ul>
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
  const y = (k: number) => 100 - (k / n) * 82 // room above the line for the total
  const upTo = (day: number) => days.filter((d) => d <= day).length
  const line = days.reduce((d, day, i) => `${d} H ${x(day)} V ${y(i + 1)}`, `M 0 ${y(0)}`) + ' H 100'
  return (
    <div role="img" aria-label={`Running total: ${plural(n, 'report')} from ${dayText(days[0])} to ${dayText(to)}.`} className="flex flex-col gap-1">
      <div className="relative mx-2 h-24 border-b border-(--neutral-700)">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
          <path d={`${line} V 100 H 0 Z`} fill="var(--cobalt-200)" opacity="0.12" />
          <path d={line} fill="none" stroke="var(--cobalt-200)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* each action sits on the line, where the total stood that day */}
        {actions.map((a) => (
          <span key={a.at} className="absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-(--neutral-900)" style={{ left: `${x(dayOf(a.at))}%`, top: `${y(upTo(dayOf(a.at)))}%` }} title={`${dayText(dayOf(a.at))}: ${a.name} · ${plural(a.reports, 'report')} after`}>
            <Act color={color} />
          </span>
        ))}
        {/* pointing at a day with reports shows its total */}
        {[...new Set(days)].map((d) => <span key={d} className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--cobalt-200) opacity-0 hover:opacity-100" style={{ left: `${x(d)}%`, top: `${y(upTo(d))}%` }} title={`${dayText(d)}: ${plural(upTo(d), 'report')} so far`} />)}
        <span className="absolute right-0 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-(--cobalt-200) ring-2 ring-(--neutral-900)" style={{ top: `${y(n)}%` }} />
        <span className="absolute right-0 -translate-y-full pb-1.5 text-caption-strong text-(--fg-primary) [text-box:trim-both_cap_alphabetic]" /* Figma: the text is trimmed to its cap height, so it sits 6 px over the end dot's center line */ style={{ top: `${y(n)}%` }}>{n}</span>
      </div>
      <div className="flex justify-between text-caption text-(--fg-tertiary)">
        <span>{dayText(from)}</span>
        <span>{dayText(to)}</span>
      </div>
    </div>
  )
}
