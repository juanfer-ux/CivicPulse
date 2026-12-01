import { RunningTotal } from '@/components/TrendSection'
import { OVERVIEW_DEMO } from '@/lib/overviewDemo'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'

/** Gallery `/#overview-chart` (owner, 2026-11-30): the History column's "Trend" section for all ten recurrences, with their real dates and no sign-in. */
const TODAY = '2026-11-30T17:00:00Z'

export function OverviewChartGallery() {
  return (
    <main className="flex h-screen flex-col gap-5 overflow-auto bg-(--neutral-900) p-5 text-(--neutral-100)">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading">Trend</h1>
        <p className="text-body-sm text-(--fg-secondary)">Real dates from the database (synthetic data), up to 30 Nov. Triangles are actions, in the recurrence’s status color. Point at a mark for its detail.</p>
      </header>
      <div className="flex flex-wrap gap-3">
        {OVERVIEW_DEMO.map((r) => {
          const status = r.status as ProblemStatus
          return (
            <figure key={r.address} className="flex w-[360px] shrink-0 flex-col gap-3 border-l border-(--neutral-500) bg-(--neutral-900) p-4">
              <figcaption className="flex flex-col gap-0.5">
                <span className="text-subtitle text-(--fg-emphasis)">{r.address}</span>
                <span className="text-caption text-(--fg-tertiary)">{r.category === 'parking' ? 'Parking' : 'Dumping'} · {PROBLEM_STATUS[status].label}</span>
              </figcaption>
              <RunningTotal series={{ reports: [...r.reports], actions: r.actions.map(([at, name]) => ({ at, name })) }} color={`var(${PROBLEM_STATUS[status].token})`} today={TODAY} />
            </figure>
          )
        })}
      </div>
    </main>
  )
}
