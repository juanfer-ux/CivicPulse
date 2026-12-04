import { Fragment, useState, type ReactNode } from 'react'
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


/** E2: colors and placement of a calendar day's action triangle (owner, voice call, 2026-12-04): which cobalts for 1, 2 and 3+ reports, which red for the triangle, and where it sits, with the contrast read from the live tokens (WCAG: 3:1 is the minimum for a graphic). Mock only; the app's `Weeks` keeps its own tones. */
type Tones = { name: string; cells: [string, string, string]; tri: string; note: string }
const PALETTES: Tones[] = [
  { name: 'A · Before today', cells: ['cobalt-500', 'cobalt-300', 'cobalt-200'], tri: 'red-300', note: 'Steps are clear; the triangle vanishes on the light cells.' },
  { name: 'B · Darker cells', cells: ['cobalt-600', 'cobalt-500', 'cobalt-400'], tri: 'red-300', note: 'Triangle reads everywhere; the three levels sit close.' },
  { name: 'C · Pale top (in the code now)', cells: ['cobalt-500', 'cobalt-300', 'cobalt-100'], tri: 'red-400', note: 'Widest steps; the triangle is weakest on the pale cell.' },
  { name: 'D · Light ramp, dark red', cells: ['cobalt-400', 'cobalt-200', 'cobalt-100'], tri: 'red-700', note: 'Dark red holds on both light cells; weaker on the 1-report cell.' },
  { name: 'E · Dark ramp, light red', cells: ['cobalt-800', 'cobalt-600', 'cobalt-400'], tri: 'red-200', note: 'Light red on dark blues; every step is subtle.' },
  { name: 'F · Wide ramp, mid red', cells: ['cobalt-700', 'cobalt-400', 'cobalt-200'], tri: 'red-500', note: 'Big steps; red-500 is mid-way, so it is weakest in the middle.' },
]
const PLACES = [
  { name: 'Centered', at: '' },
  { name: 'Corner, half out', at: 'absolute -top-1 -right-1' },
  { name: 'Corner, mostly out', at: 'absolute -top-2 -right-2' },
]
const DAYS: [number, number, number, boolean][] = [[0, 2, 3, true], [3, 1, 2, false], [3, 3, 1, true], [6, 2, 3, true], [6, 4, 0, true], [9, 3, 1, false], [9, 4, 2, true], [10, 2, 1, false]] // week, weekday, reports, action
/** A token's hex, read live so the numbers follow the real palette. */
const hex = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim()
const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(hex(a)), lum(hex(b))]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
function CalendarMock({ p, at }: { p: Tones; at: string }) {
  const tone = ['neutral-800', ...p.cells]
  return (
    <div className="grid grid-flow-col grid-rows-[repeat(7,20px)] gap-1 p-2" style={{ gridTemplateColumns: 'repeat(12, 24px)' }}>
      {Array.from({ length: 84 }, (_, i) => {
        const d = DAYS.find(([w, r]) => w * 7 + r === i)
        const tri = d?.[3] && <Warning weight="fill" className={`fill-stroke fill-stroke-out size-4 ${at ? `${at} z-10` : ''}`} style={{ color: `var(--${p.tri})` }} aria-hidden />
        return <span key={i} className="relative grid place-items-center rounded-[3px]" style={{ background: `var(--${tone[d?.[2] ?? 0]})` }}>{tri}</span>
      })}
    </div>
  )
}
const Ratio = ({ a, b }: { a: string; b: string }) => {
  const r = ratio(a, b)
  return <span className={r >= 3 ? 'text-(--green-400)' : 'text-(--yellow-400)'}>{r.toFixed(1)}</span>
}
function ColorsAndPlacement() {
  const [place, setPlace] = useState(0)
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-subtitle text-(--fg-emphasis)">E2 · Calendar: colors and placement of the action</h2>
        <p className="text-body-sm text-(--fg-secondary)"><span className="text-body-sm-strong text-foreground">Answers:</span> Which cobalts for 1, 2 and 3+ reports and which red keep the action visible? Numbers are the triangle's fill against each cell (green 3:1 or more, yellow below), then the step between cells. The black outline helps where the fill is weak.</p>
      </div>
      <div className="flex gap-2" role="group" aria-label="Placement">
        {PLACES.map((x, i) => <button key={x.name} type="button" aria-pressed={place === i} onClick={() => setPlace(i)} className={`rounded-md border border-(--neutral-600) px-3 py-1 text-body-sm ${place === i ? 'bg-(--neutral-600)' : 'bg-(--neutral-900) hover:bg-(--neutral-700)'}`}>{x.name}</button>)}
      </div>
      <div className="flex flex-wrap gap-3">
        {PALETTES.map((p) => (
          <div key={p.name} className="flex w-[372px] flex-col gap-2 rounded-lg border border-(--neutral-700) bg-(--neutral-900) p-[15px]">
            <span className="text-body-sm-medium text-foreground">{p.name}</span>
            <span className="text-caption text-(--fg-tertiary)">{p.cells.join(' · ')} · triangle {p.tri}</span>
            <CalendarMock p={p} at={PLACES[place].at} />
            <dl className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-x-3 gap-y-0.5 text-caption text-(--fg-secondary)">
              <dt className="text-(--fg-tertiary)">Triangle on</dt><dd>empty</dd><dd>1</dd><dd>2</dd><dd>3+</dd>
              <dt className="text-(--fg-tertiary)">Contrast</dt>
              {['neutral-800', ...p.cells].map((c) => <dd key={c}><Ratio a={p.tri} b={c} /></dd>)}
              <dt className="text-(--fg-tertiary)">Step to next</dt><dd />
              <dd><Ratio a={p.cells[0]} b={p.cells[1]} /></dd><dd><Ratio a={p.cells[1]} b={p.cells[2]} /></dd><dd />
            </dl>
            <p className="text-caption text-(--fg-secondary)">{p.note}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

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
      <ColorsAndPlacement />
    </main>
  )
}
