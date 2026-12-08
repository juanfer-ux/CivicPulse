import type { ReactNode, Ref } from 'react'
import { ToolsWindowHeader } from '@/components/ToolsWindowHeader'
import { useRef, Fragment } from 'react'
import { ArrowUUpLeft, ArrowsClockwise, Bus, Calendar, CalendarCheck, CarProfile, ClockCounterClockwise, FileText, Motorcycle, Stack, SteeringWheel, Truck, Van, Sparkle, Wrench, X, UserCheck, type Icon, type IconWeight, Scroll, Question, Siren } from '@phosphor-icons/react'
import exampleParking from '@/assets/example-parking.jpg'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Card } from '@/components/ui/card'
import { ProblemStatusPill } from '@/components/ProblemStatusPill'
import { MediaGallery } from '@/components/MediaGallery'
import { CategoryMatch, ValidationStatus } from '@/components/CategoryMatch'
import { label, type Incident } from '@/lib/incidents'
import type { ProblemRow, ProblemEvent, ProblemDetailData } from '@/lib/problems'
import { useRestoreFocus } from '@/lib/useRestoreFocus'

// Header (owner, 2026-11-08): option 3 of the header gallery (/#header) is the default on desktop; /?header=1 draws the strip option and /?header=0 today's 400 px card.
export const HEADER = new URLSearchParams(location.search).get('header') ?? '3'
const WIDE = HEADER === '1' || HEADER === '3'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/**
 * The recurrence (decision 0030). On desktop it is the two buttons on the map's top line plus the floating Overview card at the top left (back since 2026-12-03, owner; it had gone to the History column on 2026-11-30, where it is off now); History lives in the right sidebar. Phones, and `/?header=0`, show the facts card.
 */
export function ProblemDetail({
  problem,
  localityName,
  categoryName,
  onClose,
  onShowHistory,
  detail,
}: {
  detail?: ProblemDetailData | null // its newest report and latest status event fill the floating Overview
  onShowHistory?: () => void // offered while History is put away (a solution is drawn, owner 2026-11-29)
  problem: ProblemRow
  localityName: string | undefined
  categoryName: string | undefined
  onClose: () => void
}) {
  const actionsOnly = WIDE
  const panel = useRef<HTMLDivElement>(null) // focus goes to what is on screen: the buttons on desktop, the card elsewhere
  useRestoreFocus(panel)
  return (
    <>
    {WIDE && <CaseActions kind="recurrence" ref={actionsOnly ? panel : undefined} label="Recurrence" onClose={onClose} onShowHistory={onShowHistory} />}
    {WIDE && <RecurrenceOverview problem={problem} detail={detail} />}
    <Card
      ref={actionsOnly ? undefined : panel}
      tabIndex={-1}
      role="region"
      data-float="left"
      aria-label="Recurrence details"
      className={`max-h-[45%] shrink-0 gap-0 overflow-auto bg-card/95 py-0 outline-none ${WIDE ? 'desk:hidden!' : 'desk:absolute desk:top-[calc(var(--map-pad)+var(--banner-offset,0px))] desk:left-(--col-left) desk:z-20 desk:max-h-[calc(100%-var(--map-pad)-var(--map-pad)-var(--banner-offset,0px))] desk:w-[400px] desk:rounded-sm desk:border desk:border-(--neutral-600) desk:bg-[color-mix(in_srgb,var(--neutral-700)_95%,transparent)]'}`}
    >
      <div className={`flex flex-col gap-4 px-4 py-6 ${WIDE ? 'desk:hidden' : ''}`}>
        <header className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="text-subtitle">{categoryName ?? label(problem.category)}</h2>
            <p className="text-subtitle">{problem.location_description}</p>
            <p className="text-meta text-muted-foreground">
              {problem.reference} · {localityName}
            </p>
          </div>
          <Button size="icon" variant="ghost" aria-label="Close" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </header>
        <ProblemStatusPill status={problem.status} />
        <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2 text-muted-foreground [&>dd]:text-body-sm-strong [&>dt]:text-body-sm-medium">
          <dt className="text-muted-foreground">Occurrences</dt>
          <dd className="text-foreground">{problem.occurrences_n}</dd>
          <dt className="text-muted-foreground">Returns</dt>
          <dd className="text-foreground">
            {problem.recurrences_n === 0 ? 'Has not come back' : `Came back ${problem.recurrences_n} ${problem.recurrences_n === 1 ? 'time' : 'times'}`}
          </dd>
          <dt className="text-muted-foreground">Reports</dt>
          <dd className="text-foreground">{problem.reports_n} (many reports can describe one occurrence)</dd>
          <dt className="text-muted-foreground">Interventions</dt>
          <dd className="text-foreground">{problem.interventions_n}</dd>
          {problem.last_seen && (
            <>
              <dt className="text-muted-foreground">Last reported</dt>
              <dd className="text-foreground">{day(problem.last_seen)}</dd>
            </>
          )}
        </dl>

      </div>
    </Card>
    </>
  )
}

/** A labelled button floating on the map, on the top line of an open case. */
const MAP_BUTTON = 'h-(--control-icon) gap-1.5 rounded-md border border-(--neutral-600) bg-(--neutral-900) px-3 text-body-sm shadow-lg hover:bg-(--neutral-700)'

/** The top row of an open case, 6 px down (a recurrence since the owner's Figma 2026-11-30, an incident too since 2026-12-04): the AI modules button at the map's left, "Exit recurrence" or "Exit incident" beside the Overview (owner, 2026-12-08; an X before) and History, while it is put away, at the right. The Overview card sits under it. The button shows and hides the AI modules sidebar (owner, 2026-11-28). */
export function CaseActions({ kind, onClose, onShowHistory, ref, label }: { kind: 'recurrence' | 'incident'; onClose: () => void; onShowHistory?: () => void; ref?: Ref<HTMLDivElement> /* takes the focus when the buttons are all the case shows */; label?: string }) {
  return (
    <div ref={ref} tabIndex={ref ? -1 : undefined} role={label ? 'group' : undefined} aria-label={label} className="hidden items-center justify-end gap-2 outline-none desk:absolute desk:top-[calc(var(--case-top)+12px)] desk:right-[calc(var(--col-right)+var(--case-right)+6px)] desk:left-(--col-left) desk:z-[21] desk:flex desk:pointer-events-none desk:*:pointer-events-auto">{/* the row spans the map, so only its buttons take the pointer */}
      {onShowHistory && (
        <Button variant="ghost" onClick={onShowHistory} className={`${MAP_BUTTON} h-11`}>
          <Scroll weight="regular" className="size-4" aria-hidden />
          History
        </Button>
      )}
      <Button variant="ghost" onClick={onClose} className={`${MAP_BUTTON} order-first mr-auto ml-[312px] h-11`}>
        <ArrowUUpLeft className="size-4" aria-hidden />
        Exit {kind}
      </Button>
    </div>
  )
}

export const stats = (p: ProblemRow) => [
  { Icon: Stack, label: 'Occurrences', value: String(p.occurrences_n) },
  { Icon: ArrowsClockwise, label: 'Returns', value: String(p.recurrences_n) },
  { Icon: FileText, label: 'Reports', value: String(p.reports_n) },
  { Icon: Wrench, label: 'Interventions', value: String(p.interventions_n) },
  { Icon: Calendar, label: 'Last reported', value: p.last_seen ? day(p.last_seen) : '-' },
]

/** The header of an open case (owner, 2026-11-15: the same for a recurrence and an incident): the big title, a line with the category and the reference, a status at the right. The close button is placed by the panel, at its top right. */
export function CaseHeader({ title, category, reference, locality, pill }: { title: string; category: string; reference: string; locality: string | undefined; pill: ReactNode }) {
  return (
    <>
      <div className="flex items-start gap-4 pt-5 pr-[68px] pb-5 pl-5">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="font-display-semi text-display-sm font-[calc(700+var(--display-weight-offset))] tracking-[0.01em] text-(--fg-emphasis)">{title}</h2>
          <div className="flex items-center gap-3">
            <p className="text-body-medium leading-5">{category}</p>
            <span className="h-3.5 w-px bg-(--neutral-500)" aria-hidden />
            <p className="text-meta leading-5 text-(--fg-secondary)">{reference} · {locality}</p>
          </div>
        </div>
        <div className="ml-auto flex items-start">{pill}</div>
      </div>
    </>
  )
}

/** The icon rows of an Overview card, a line between them. They only inform, so their icons are solid, in `neutral-300` (owner, 2026-11-28, decision 0050). */
export function OverviewRows({ rows, closed, flush, tight, weight = 'fill' }: { rows: { Icon: Icon; label: string; value: ReactNode }[]; closed?: boolean; flush?: boolean /* no padding around or beside the rows: the recurrence overview */; tight?: boolean /* 4 px between rows: the same */; weight?: IconWeight /* only the icon gallery changes it */ }) {
  return (
    <div className={`flex flex-col ${tight ? 'gap-1' : 'gap-2'} ${flush ? '' : 'p-1'}`}>
      {rows.map((r, i) => (
        <Fragment key={r.label}>
          {i > 0 && <div className="-mb-px border-t border-(--neutral-600)" aria-hidden />} {/* Figma: the lines take no height */}
          <div className={`flex items-center gap-2 py-2 ${flush ? '' : 'px-0.5'}`}>
            <r.Icon weight={weight} className="size-5 shrink-0 text-(--neutral-300)" aria-hidden />
            <span className="flex-1 text-body-sm text-(--fg-secondary)">{r.label}</span>
            <span className="text-body-sm-medium text-(--fg-primary)">{r.value}</span>
          </div>
        </Fragment>
      ))}
      {closed && <div className="-mb-px border-t border-(--neutral-600)" aria-hidden />} {/* a line under the last row too (the incident card; the recurrence one dropped it the same day) */}
    </div>
  )
}

/** The dated rows of an Overview (owner's Figma 2026-12-01, recurrence and incident): each a `neutral-800` tile, a solid icon, the label and the value at the right, with no lines between. `strong` is the recurrence's semibold value; `gap` is 4 px there and 8 on the incident. */
function OverviewTileRows({ rows, strong, gap }: { rows: { Icon: Icon; label: string; value: ReactNode }[]; strong?: boolean; gap: 'gap-1' | 'gap-2' }) {
  return (
    <div className={`flex flex-col ${gap}`}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 rounded-sm bg-(--neutral-800) px-3 py-4">
          <r.Icon weight="fill" className="size-5 shrink-0 text-(--neutral-300)" aria-hidden />
          <span className="flex-1 text-body-sm text-(--fg-secondary)">{r.label}</span>
          <span className={`whitespace-nowrap text-(--fg-primary) ${strong ? 'text-body-sm-strong' : 'text-body-sm-medium'}`}>{r.value}</span>
        </div>
      ))}
    </div>
  )
}

/** The words an Overview opens with: a small title ("What reports say", both overviews since 2026-12-01) over the report's description. */
function OverviewSaid({ title, text, tight, flush }: { title?: string /* none on the recurrence (owner's Figma, 2026-12-08) */; text: string; flush?: boolean /* the floating recurrence card: no padding, tertiary title (Figma 2026-12-08) */; tight?: boolean /* the recurrence's is 4 px above and below, the incident's 12 (Figma 2026-12-01) */ }) {
  return (
    <div className={`flex flex-col gap-0.5 ${flush ? '' : tight ? 'py-1' : 'py-3'}`}>
      {title && <p className="text-body-strong text-(--fg-secondary)">{title}</p>}
      <p className={`text-body-sm ${flush ? 'text-(--fg-secondary)' : 'text-(--fg-primary)'}`}>{text.replace(/\s*\(Synthetic report\.\)|^Synthetic report:\s*/i, '')}</p> {/* the seed's tag is not shown here (owner, 2026-12-08) */}
    </div>
  )
}

/** The four fact tiles of an Overview card, two by two: a number is `big`, words are `body-strong`. `compact` is the recurrence overview (owner's Figma, 2026-11-30): the number 18 / 20, 4 px under its label, 10 × 12 px inside, no side padding around the grid. */
function OverviewTiles({ tiles, compact, medium }: { tiles: { label: string; value: ReactNode; big?: boolean; note?: string }[]; compact?: boolean; medium?: boolean /* the recurrence's labels are Medium, the incident's Light (Figma 2026-12-01) */ }) {
  const big = compact ? 'font-display-semi text-[18px] leading-5 tracking-[-0.02em] [font-weight:600]' : 'font-display-semi text-stat text-[24px]! leading-7!'
  return (
    <dl className={`grid grid-cols-2 gap-1 ${compact ? 'py-3' : 'p-1'}`}>
      {tiles.map((x) => (
        <div key={x.label} className={`flex flex-col rounded-sm bg-(--neutral-700) ${compact ? 'gap-1 px-3 py-2.5' : 'gap-3 px-4 py-3'}`}>
          <dt className={`${medium ? 'text-body-sm-medium' : 'text-body-sm'} text-(--fg-secondary)`}>{x.label}</dt>
          <dd className={x.big ? `${big} text-(--fg-primary)` : 'text-body-strong text-(--fg-primary)'}>{x.value}</dd>
          {x.note && <dd className="-mt-2 text-meta text-(--fg-secondary)">{x.note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/** The Vehicle row's icon follows the report's vehicle type (owner, 2026-11-28); anything else is a steering wheel. */
const VEHICLE_ICON: Record<string, Icon> = { car: CarProfile, motorcycle: Motorcycle, van: Van, truck: Truck, bus: Bus }

const moment = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** The summary of an open incident (Figma **Incident Overview**, owner 2026-12-01, exactly): what the reports say, the photos, three dated rows (occurred, reported, vehicle) and two tiles (AI category match, validation). The address is in the agent panel's header; the Figma has no reference, status pill, outcome, uncertainty flags or AI classification line, so they are not here any more. */
export function IncidentOverview({ incident }: { incident: Incident }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-(--neutral-700) bg-(--neutral-900)"> {/* Figma Incident Overview, 300 px, 6 px corners (owner, 2026-12-03): header, description, photos, the two boxes, three dated rows with a line under each */}
      <ToolsWindowHeader title="Overview" plain /> {/* no line under it: the Figma header's stroke is off (2026-12-03) */}
      <div className="flex flex-col gap-4 p-4">
        <OverviewSaid tight title="What reports say" text={incident.description} />
        <MediaGallery incidentId={incident.id} cover />
        <OverviewBoxes confidence={incident.ai_confidence} validation={incident.validation_status} />
        <LineRows iconClass="text-(--neutral-400)" rows={[
          { Icon: Calendar, label: 'Occurred', value: moment(incident.occurred_at) },
          { Icon: CalendarCheck, label: 'Reported', value: moment(incident.reported_at) },
          { Icon: VEHICLE_ICON[incident.vehicle_type] ?? SteeringWheel, label: 'Vehicle', value: label(incident.vehicle_type) },
        ]} />
        <OverviewActions />
      </div>
    </div>
  )
}

/** The two outlined boxes of an Overview (Figma): "AI category match" and "Human validation", each a label over its value. */
function OverviewBoxes({ confidence, validation }: { confidence: number | null; validation: string }) {
  return (
    <TooltipProvider>
    <div className="grid grid-cols-2 gap-3">
      {[
        { label: 'AI category match', value: <><CategoryMatch confidence={confidence} /><Tooltip><TooltipTrigger asChild><button type="button" aria-label="What AI category match means" className="ml-auto rounded-full text-(--neutral-300)"><Question weight="regular" className="size-5" aria-hidden /></button></TooltipTrigger><TooltipContent>How sure the AI is about the category it picked.</TooltipContent></Tooltip></> },
        { label: 'Human validation', value: <ValidationStatus status={validation} /> },
      ].map((x) => (
        <div key={x.label} className="flex flex-col gap-1 rounded-sm border border-(--neutral-700) px-[11px] py-[9px]"> {/* Figma (2026-12-04): 12 / 10 px inside with the line excluded from the layout, so 11 / 9 here; 4 px between the label and the word */}
          <span className="text-body-sm-medium text-(--fg-secondary)">{x.label}</span>
          <span className="flex items-center py-1">{x.value}</span>
        </div>
      ))}
    </div>
    </TooltipProvider>
  )
}

/** The 40 px rows of an Overview (Figma, 2026-12-04, both overviews): icon 6 px in, 12 px to the label, a neutral-700 line under each but the last. The line is excluded from the Figma layout (10 px above and below, the line inside the lower one), so the CSS row has 9 px below its line, and the last row, with none, 10. A `strong` value is SemiBold, the others Medium (the recurrence's last two). */
function LineRows({ rows, iconClass = 'text-(--neutral-400)' }: { rows: { Icon: Icon; label: string; value: ReactNode; strong?: boolean }[]; iconClass?: string }) {
  return (
    <div className="flex flex-col">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 border-b border-(--neutral-700) pt-2.5 pr-2 pb-[9px] pl-1.5 last:border-b-0 last:pb-2.5">
          <r.Icon weight="fill" className={`size-5 shrink-0 ${iconClass}`} aria-hidden />
          <span className="flex-1 text-body-sm text-(--fg-secondary)">{r.label}</span>
          <span className={`whitespace-nowrap text-(--fg-primary) ${r.strong ? 'text-body-sm-strong' : 'text-body-sm-medium'}`}>{r.value}</span>
        </div>
      ))}
    </div>
  )
}

/** The buttons at the foot of an Overview (Figma Actions, owner 2026-12-08): on a recurrence "Create case" (back since 2026-12-08; once a case is sent, "View sent case") and "Ask about this", which puts the cursor in the message box; an incident has only the second. */
function OverviewActions({ sent, create }: { sent?: string; create?: boolean /* the recurrence's: it asks the agent for the solutions, whose options carry the real case */ }) {
  /** A sent case (owner, voice call, 2026-12-04): the Overview's first button takes you to its entry in History instead of starting another case. History's own scroll area scrolls, nothing else (as the opened report). */
  const viewSent = () => {
    const row = document.querySelector<HTMLElement>(`[data-step="e-${sent}"]`)
    const area = row?.closest<HTMLElement>('[data-radix-scroll-area-viewport]')
    if (row && area) area.scrollTo({ top: area.scrollTop + row.getBoundingClientRect().top - area.getBoundingClientRect().top - 8, behavior: 'smooth' })
  }
  return (
    <div className="flex flex-col gap-2 py-2"> {/* Figma Actions: 8 px above and below and between */}
      {sent ? (
        <Button size="sm" className="w-full" onClick={viewSent}>
          <ClockCounterClockwise weight="fill" className="size-4" aria-hidden />View sent case
        </Button>
      ) : create ? (
        <Button size="sm" className="w-full" onClick={() => window.dispatchEvent(new CustomEvent('civic:send', { detail: 'Do you have any recommendations for solving this for good?' }))}>
          <Sparkle weight="fill" className="size-4" aria-hidden />Create case
        </Button>
      ) : null}
      <Button variant="outline" size="sm" className="w-full" onClick={() => document.querySelector<HTMLInputElement>('input[name="q"]')?.focus()}>
        <Sparkle weight="fill" className="size-4" aria-hidden />Ask about this
      </Button>
    </div>
  )
}

/** The rows an overview shows: the last report, then the latest status event. */
const overviewRows = (problem: ProblemRow, event?: ProblemEvent) => {
  const last = stats(problem)[4]
  return [...(event ? [{ Icon: event.kind === 'resolved' ? UserCheck : last.Icon, label: event.kind === 'resolved' ? 'Resolved on' : 'Reopened on', value: day(event.created_at) }] : []), { Icon: last.Icon, label: last.label, value: last.value }] // the status first, as in the Figma
}
/** The Overview card at the map's top left on a recurrence (Figma **Recurrence Overview**), 300 px wide, 6 px under the case's title row; the exit button sits to its right (`CaseActions`; the AI modules button is at the map's bottom left, in `ModuleDock`, owner 2026-12-08). */
export function RecurrenceOverview({ problem, detail }: { problem: ProblemRow; detail?: ProblemDetailData | null }) {
  const event = detail?.events.filter((e) => e.kind === 'resolved' || e.kind === 'reopened').sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
  const newest = detail?.incidents.at(-1)
  const sent = detail?.events.findLast((e) => e.kind === 'case_sent')?.created_at // a case sent from the conversation (simulated)
  const dates = overviewRows(problem, event).reverse() // last reported, then the status
  return (
    <div role="region" data-float="left" aria-label="Recurrence overview" className={`hidden desk:absolute desk:top-[calc(var(--case-top)+6px)] desk:left-(--col-left) desk:z-20 desk:block desk:max-h-[calc(100%-62px-var(--case-top)-var(--dock-b,0px)-var(--dock-lr,0px))] desk:w-[300px] desk:[anchor-name:--overview] desk:overflow-y-auto desk:overflow-hidden desk:rounded-md desk:border desk:border-(--neutral-700) desk:bg-(--neutral-900) desk:shadow-lg`}>
      <ToolsWindowHeader title="Overview" plain grip /> {/* no line under it: the Figma header's stroke is off (2026-12-03) */}
      <div className="flex flex-col gap-4 p-4">
        {newest && <OverviewSaid flush text={newest.description} />}
        <dl className="flex divide-x-[0.5px] divide-(--neutral-500)"> {/* Figma (2026-12-08): the two dates side by side, in place of the last two rows */}
          {dates.map((d) => (
            <div key={d.label} className="flex min-w-0 flex-1 flex-col gap-1.5 px-0.5 py-1 not-first:pl-3.5">
              <dt className="text-caption text-(--fg-tertiary)">{d.label}</dt>
              <dd className="flex items-center gap-1 text-caption-medium text-(--fg-primary)"><d.Icon weight="fill" className="size-4 text-(--neutral-400)" aria-hidden />{d.value}</dd>
            </div>
          ))}
        </dl>
        {newest && <div className="py-2"><MediaGallery key={newest.id} incidentId={newest.id} cover example={problem.category === 'parking' ? exampleParking : undefined} /></div>} {/* Figma: the recurrence's carousel has 8 px above and below, the incident's none */}
        {newest && <OverviewBoxes confidence={newest.ai_confidence} validation={newest.validation_status} />}
        <dl className="flex flex-col">
          {[
            { Icon: ArrowsClockwise, label: 'Returns (Came back)', value: `${problem.recurrences_n} ${problem.recurrences_n === 1 ? 'Time' : 'Times'}` },
            { Icon: FileText, label: 'Reports', value: String(problem.reports_n) },
            { Icon: Siren, label: 'Interventions', value: String(problem.interventions_n) },
          ].map((r) => (
            <div key={r.label} className="flex items-center gap-2 py-2 pr-2 pl-1.5">
              <r.Icon weight="fill" className="size-5 shrink-0 text-(--neutral-400)" aria-hidden />
              <dt className="flex-1 text-body-sm text-(--fg-secondary)">{r.label}</dt>
              <dd className="text-body-sm-medium whitespace-nowrap text-(--fg-secondary)">{r.value}</dd>
            </div>
          ))}
        </dl>
        <OverviewActions sent={sent} create />
      </div>
    </div>
  )
}

/** The overview in the History column (owner's Figma **Overview Section**, 2026-11-30; the only one since the floating card went, the same day): the description ("Reports mention"), its photos, the status and last-reported rows and the numbers, 16 px apart (owner's Figma, 2026-12-01). No address (owner, the same day): the agent panel's header names it. Desktop only. */
export function HistoryOverview({ problem, event, newest }: { problem: ProblemRow; event?: ProblemEvent; newest?: Incident }) {
  return (
    <section aria-label="Recurrence overview" className="hidden flex-col gap-4 p-4 desk:flex">
      {newest && <OverviewSaid tight title="What reports say" text={newest.description} />}
      <OverviewTileRows strong gap="gap-1" rows={overviewRows(problem, event)} />
      {newest && <div className="py-2"><MediaGallery key={newest.id} incidentId={newest.id} cover /></div>}
      <OverviewTiles compact medium tiles={stats(problem).slice(0, 4).map((x) => ({ label: x.label, value: x.value, big: true }))} />
    </section>
  )
}
