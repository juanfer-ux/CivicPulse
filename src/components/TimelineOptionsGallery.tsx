import { Fragment, type ReactNode } from 'react'
import { Warning } from '@phosphor-icons/react'
import { ProblemTimeline } from '@/components/ProblemTimeline'
import { TimelineViewChart } from '@/components/TimelineViews'
import { ACTIONS, DAY, DEMO_DETAIL, END, REPORTS } from '@/lib/demoTimeline'

/** Gallery `/#timeline-options` (owner, 2026-11-30): ways to show a recurrence's history, in the answer charts' box, cobalt shades, plate tags and status triangle. C to E are the app's own views (picked the same day); B is only here. F, the story in words, was removed: the History column already tells it. Data: the narrow-street demo (supabase/seed/narrow_street_demo.sql), counted back from 29 Nov 2026. */
const date = (ago: number) => new Date(END - ago * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' })
const RED = 'var(--map-problem-active)'

const Act = () => (
  <span className="grid place-items-center">
    <Warning weight="fill" className="size-4" style={{ color: RED }} aria-hidden />
  </span>
)

/** B: the history cut at each action, to read whether it worked. */
function Chapters() {
  const bounds = [-Infinity, ...ACTIONS.map((a) => a.at), Infinity] // by time: an action is the same day as the last report before it
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-sm-medium text-foreground">Reported again after all 3 actions; 5 reports since the tow.</p>
      <ol className="flex items-stretch gap-2">
        {bounds.slice(0, -1).map((from, i) => {
          const own = REPORTS.filter((r) => r.at > from && r.at <= bounds[i + 1])
          const act = ACTIONS[i]
          return (
            <Fragment key={from}>
              <li className="flex min-w-0 flex-1 flex-col gap-1 rounded-sm bg-(--neutral-800) p-3">
                <span className="text-caption-medium text-(--fg-tertiary)">{i === 0 ? 'Before any action' : `After the ${ACTIONS[i - 1].name.toLowerCase()}`}</span>
                <span className="text-heading text-(--fg-emphasis)">{own.length}</span>
                <span className="text-meta text-(--fg-secondary)">{own.length === 1 ? 'Report' : 'Reports'} · {new Set(own.map((r) => r.plate)).size} vehicles</span>
              </li>
              {act && (
                <li className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 text-center">
                  <Act />
                  <span className="text-meta-medium text-foreground">{act.name}</span>
                  <span className="text-caption text-(--fg-secondary)">{act.outcome}</span>
                  <span className="text-caption text-(--fg-tertiary)">{date(act.ago)}</span>
                </li>
              )}
            </Fragment>
          )
        })}
      </ol>
    </div>
  )
}

function Option({ name, answers, note, children }: { name: string; answers: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-subtitle text-(--fg-emphasis)">{name}</h2>
        <p className="text-body-sm text-(--fg-secondary)"><span className="text-body-sm-strong text-foreground">Answers:</span> {answers} {note}</p>
      </div>
      <div className="w-full rounded-lg border border-(--neutral-700) bg-(--neutral-900) p-[15px]">{children}</div>
    </section>
  )
}

export function TimelineOptionsGallery() {
  return (
    <main className="mx-auto flex w-full max-w-[880px] flex-col gap-10 p-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading">Recurrence timeline: five ways to show it</h1>
        <p className="text-body-sm text-muted-foreground">The same demo history (14 reports, 10 vehicles, 3 actions) at the conversation width, 840 px. Point at a mark for its detail.</p>
      </header>
      <Option name="A · Lanes (in the app now)" answers="What happened, in what order?" note="Complete, but the reader has to work out the conclusion."><ProblemTimeline detail={DEMO_DETAIL} status="active" onSelectIncident={() => {}} /></Option>
      <Option name="B · Chapters between actions" answers="Did anything we did work?" note="The clearest case for a new measure; loses times and plates."><Chapters /></Option>
      <Option name="C · One lane per vehicle" answers="Is it the same vehicle?" note="Repeat offenders stand out at once; grows tall with many vehicles."><TimelineViewChart detail={DEMO_DETAIL} status="active" view="vehicles" /></Option>
      <Option name="D · Time of day" answers="When should someone be there?" note="Shows the two peaks for patrols; says little about vehicles."><TimelineViewChart detail={DEMO_DETAIL} status="active" view="time" /></Option>
      <Option name="E · Calendar" answers="How often, and on which weekdays?" note="Good over months; small histories look empty."><TimelineViewChart detail={DEMO_DETAIL} status="active" view="calendar" /></Option>
    </main>
  )
}
