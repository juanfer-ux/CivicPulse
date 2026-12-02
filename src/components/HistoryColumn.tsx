import { useState, type ReactNode, type RefObject } from 'react'
import { CategoryMatch } from '@/components/CategoryMatch'
import { Avatar } from '@/components/ui/avatar'
import { ArrowsClockwise, CarSimple, Check, CircleHalf, Clock, PaperPlaneTilt, Prohibit, Question, Trash, UserCheck, type Icon } from '@phosphor-icons/react'
import { ToolsWindowHeader } from '@/components/ToolsWindowHeader'
import { MediaGallery } from '@/components/MediaGallery'
import { Plate } from '@/components/Plate'
import { SidebarSections, type Section } from '@/components/SidebarSections'
import { Collapse } from '@/components/ui/collapse'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { groupHistory } from '@/lib/history'
import { PANEL_TITLE } from '@/lib/modules'
import { label, type Incident } from '@/lib/incidents'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'
import { useDesk } from '@/lib/useDesk'
import type { LinkRow, ProblemDetailData } from '@/lib/problems'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) // 24 h, no AM or PM (owner, 2026-11-07)
/** Figma **History Notification** (2026-11-28): one variant per intervention outcome and per status event. Green is only for a cleared road, so it never claims a success that did not happen. */
const NOTICE: Record<string, { title: string; Icon: Icon; icon: string; text: string; line: string }> = {
  cleared: { title: 'Road Cleared', Icon: Check, icon: 'text-(--green-300)', text: 'text-(--green-500)', line: 'border-(--green-700)' },
  partial: { title: 'Partially Cleared', Icon: CircleHalf, icon: 'text-(--yellow-300)', text: 'text-(--yellow-500)', line: 'border-(--yellow-700)' },
  no_effect: { title: 'No Effect', Icon: Prohibit, icon: 'text-(--red-300)', text: 'text-(--red-500)', line: 'border-(--red-700)' },
  unknown: { title: 'Outcome Unknown', Icon: Question, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)', line: 'border-(--neutral-500)' },
  not_recorded: { title: 'Outcome Not Recorded', Icon: Clock, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)', line: 'border-(--neutral-500)' },
  resolved: { title: 'Resolved by operator', Icon: UserCheck, icon: 'text-(--blue-300)', text: 'text-(--blue-300)', line: 'border-(--blue-700)' }, // blue-500 is 3:1 on black, too faint
  reopened: { title: 'Reopened', Icon: ArrowsClockwise, icon: 'text-(--orange-300)', text: 'text-(--orange-500)', line: 'border-(--orange-700)' },
  case_sent: { title: 'Case Sent', Icon: PaperPlaneTilt, icon: 'text-(--blue-300)', text: 'text-(--blue-300)', line: 'border-(--blue-700)' }, // sent to the authority (simulated); nothing was done on the street yet
}
/** The events do not say who resolved a recurrence (no screen writes it, decision 0051), so the notice shows a made-up operator, the same one for the same moment (owner, 2026-12-02; synthetic names). */
const OPERATORS = ['Camila Rojas', 'Andrés Pardo', 'Laura Mendoza', 'Julián Cárdenas', 'Natalia Ríos', 'Mateo Salazar']
const RING = ' rounded-sm outline outline-1 outline-offset-4 outline-(--neutral-200)'

/**
 * The right column of an open recurrence (owner's Figma History, node 1418:7408, 2026-11-25): the title, then a search field (no sorting, owner 2026-11-28) and one group per occurrence, newest first, all open (no collapsing, owner 2026-11-25). Each group has a header (date and plate), its reports (a dot in the recurrence's status color, as on the map, the reference over the source, the date over the time) and, attached under them, the interventions that followed it. Replaces the flat list of all occurrences. On desktop (since 2026-11-30) all this is the last of the `SidebarSections`, after the overview and reports over time; each moves and opens or closes.
 */
export function HistoryColumn({ above, category, status, detail, openReportId, onSelectIncident, focus, viewport, onHide }: { above?: Section[] /* desktop: the sections over History */; onHide?: () => void; category: string; status: ProblemStatus; detail: ProblemDetailData | null; openReportId: string | null; onSelectIncident: (id: string) => void; focus: string | null; viewport: RefObject<HTMLDivElement | null> }) {
  const [query, setQuery] = useState('')
  const sectioned = useDesk() && !!above
  const groups = detail ? groupHistory(detail.occurrences, detail.interventions, detail.events) : []
  const links = detail?.links ?? []
  const incidents = new Map<string, Incident>((detail?.incidents ?? []).map((i) => [i.id, i]))
  const q = query.trim().toLowerCase()
  const matches = (l: LinkRow) => {
    const i = incidents.get(l.incident_id)
    return !!i && (!q || `${i.reference} ${detail?.sources[l.incident_id] ?? ''} ${day(i.occurred_at)}`.toLowerCase().includes(q))
  }
  const newestFirst = (a: LinkRow, b: LinkRow) => Date.parse(incidents.get(b.incident_id)!.occurred_at) - Date.parse(incidents.get(a.incident_id)!.occurred_at) // dated rows: latest on top (owner, 2026-12-01)
  const rowsOf = (occurrenceId: string | null) => links.filter((l) => l.occurrence_id === occurrenceId && matches(l)).sort(newestFirst)
  const unplaced = links.filter((l) => !l.occurrence_id && matches(l)).sort(newestFirst)
  const shown = [...groups].reverse().filter((g) => !q || rowsOf(g.occurrence.occurrence_id).length)

  // Figma: the date column is 52 px; it grows for a longer date such as "20 Sept", which stays on one line
  const when = (iso: string, time = 'text-body-sm') => ( // the time is `caption` on a report row, `body-sm` in a notice (owner's Figma, 2026-11-30)
    <span className={`flex min-w-[52px] shrink-0 flex-col items-end whitespace-nowrap ${time === 'text-caption' ? 'px-1.5' : ''}`}>
      <span className="text-body text-(--fg-primary)">{day(iso)}</span>
      <span className={`${time} tabular-nums text-(--fg-secondary)`}>{clock(iso)}</span>
    </span>
  )

  const report = (l: LinkRow) => {
    const i = incidents.get(l.incident_id)!
    const source = detail?.sources[i.id] ?? 'Unknown source'
    const open = openReportId === i.id
    return (
      <li key={i.id} data-report={i.id} className={`not-last:border-b not-last:border-(--neutral-700) desk:scroll-mt-[41px] ${open ? 'border-y border-(--neutral-700) bg-(--black)' : ''}`}> {/* Figma Opened Report (2026-11-29): the row and its details share one full-width `black` block; every row is 73 px, opened or not (Figma 2026-12-01; 65 before) */}
        <button type="button" aria-expanded={open} onClick={() => onSelectIncident(i.id)} className={`flex w-full items-start gap-2 py-4 pr-4 pl-3 text-left focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-(--neutral-300) ${open ? 'bg-(--black)' : 'hover:bg-(--neutral-700) focus-visible:bg-(--neutral-700)'}`}>
          <span className="flex h-[41px] w-5 shrink-0 justify-center pt-2" aria-hidden>
            <span className="size-2 rounded-full" style={{ background: `var(${PROBLEM_STATUS[status].token})` }} /> {/* the same color as the report's dot on the map: the recurrence's status (owner, 2026-11-25) */}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2 text-body-medium text-(--fg-secondary)">
              {i.reference}
              {l.state === 'proposed' && <Badge variant="outline">Needs review</Badge>}
            </span>
            <span className="text-caption text-(--fg-secondary)">{source}</span>
          </span>
          {when(i.occurred_at, 'text-caption')}
        </button>
        {/* a report opened from the map (or from its row) is anchored to the top once it is open, just under the section's pinned header (owner, 2026-12-02; 40 px + its 1 px line = `scroll-mt-[41px]`) */}
        <Collapse open={open} onOpened={(el) => el.parentElement?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })}>
          {() => <div className="flex flex-col gap-5 bg-(--black) px-5 pt-4 pb-5"> {/* Figma Opened Report (2026-11-28, latest): the photo, then the facts only (no description, no media note), Source first, a line between rows */}
            <MediaGallery incidentId={i.id} carousel />
            <dl className="flex flex-col gap-5 p-1 text-meta">
              {([
                ['Source', source],
                ['Vehicle', label(i.vehicle_type)],
                ['Validation', label(i.validation_status)],
                ['Category match', <><CategoryMatch confidence={i.ai_confidence} /> · {i.ai_classification}</>],
                ...(i.outcome ? [['Outcome', i.outcome]] : []),
              ] as [string, ReactNode][]).map(([term, value]) => (
                <div key={term} className="relative flex gap-3 not-first:before:absolute not-first:before:inset-x-0 not-first:before:-top-2.5 not-first:before:border-t not-first:before:border-(--neutral-700)"> {/* Figma: 10 px, the line (no height), 10 px */}
                  <dt className="w-[66px] shrink-0 text-(--fg-tertiary)">{term}</dt>
                  <dd className="min-w-0 flex-1 text-(--fg-primary)">{value}</dd>
                </div>
              ))}
            </dl>
          </div>}
        </Collapse>
      </li>
    )
  }

  const history = (
    <div className="bg-(--neutral-800)"> {/* Figma History (2026-12-02, newest): the list sits on `neutral-800`; the cards and the search are `neutral-900` */}
      <div className="px-4 pt-4"> {/* Figma History (2026-12-02, newest): the search is the first thing of the padded list, 16 px from the top and 16 above the first card (it was in its own 24 px band); no line, no sort button */}
        <Input type="search" aria-label="Search the history" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-full border-[0.5px] border-(--neutral-400) bg-(--neutral-900) text-body-sm" />
      </div>
      <div className="flex flex-col">
        {detail && groups.length === 0 && <p className="px-4 text-muted-foreground">No history yet.</p>}
        {detail && q && shown.length === 0 && unplaced.length === 0 && <p className="px-4 text-muted-foreground">Nothing matches the search.</p>}
        {shown.length > 0 && <div className="flex flex-col gap-2.5 px-4 pt-4 pb-3"> {/* Figma (2026-12-02, later): every occurrence card and notice is in one list, 10 px apart, 16 px above and 12 below the list */}
        {shown.map((g) => {
          const id = g.occurrence.occurrence_id
          const rows = rowsOf(id)
          const OccurrenceIcon = category === 'parking' ? CarSimple : Trash
          const notices = [
            ...g.interventions.map((v) => ({ step: `v-${v.id}`, kind: v.outcome ?? 'not_recorded', who: undefined as string | undefined, note: `${v.description} · ${v.agency.replace(/^Secretaría Distrital de /, '')}`, at: v.performed_at })),
            ...g.events.map((e) => ({ step: `e-${e.created_at}`, kind: e.kind, who: e.kind === 'resolved' ? OPERATORS[Date.parse(e.created_at) % OPERATORS.length] : undefined, note: e.kind === 'case_sent' ? `To ${e.to} (simulated)` : e.kind === 'resolved' ? '' : 'By a new occurrence', at: e.created_at })),
          ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) // the latest on top
          return (
            <section key={id} data-step={`o-${id}`} className={`flex flex-col gap-2.5${focus === `o-${id}` ? RING : ''}`}> {/* Figma (2026-12-02): each occurrence is a card (`neutral-700` line, 6 px corners, `neutral-800` fill) holding its header and its reports; what was done about it is inside the card, under its header (2026-12-02, later) */}
              <div className="overflow-hidden rounded-md border border-(--neutral-700) bg-(--neutral-900)">
                {/* Figma Occurrence Selector (2026-12-02): `black`, 10 px all round, 8 px between, the date in `fg-emphasis` */}
                <h4 className="flex shrink-0 items-center gap-2 bg-(--black) p-2.5 text-body-medium text-(--fg-emphasis)">
                  <OccurrenceIcon weight="duotone" className="size-5 shrink-0 text-(--neutral-300)" aria-hidden />
                  <span className="flex min-w-0 flex-1 gap-2">
                    <span className="sr-only">Occurrence</span>
                    <span>{day(g.occurrence.first_report_at!)}</span>
                    {g.occurrence.boundary_uncertain && <Badge variant="outline">Boundary uncertain</Badge>}
                  </span>
                  {g.occurrence.subject_key && <Plate quiet p={g.occurrence.subject_key.replace('-', ' ')} />}{/* the vehicle's plate (owner's Figma, 2026-11-25); dumping has none */}
                </h4>
                {notices.map((n) => {
                  const v = NOTICE[n.kind] ?? NOTICE.unknown
                  return (
                    <div key={n.step} data-step={n.step} className={`flex items-start gap-4 border-b bg-(--neutral-900) py-3 pr-4 pl-3 ${v.line}${focus === n.step ? RING : ''}`}> {/* Figma History Notification (owner, 2026-12-02, newest): one row inside the occurrence card, 12 / 16 / 12 / 12 px, 16 px between the content and the date, a 1 px line in the status color (the 700 step) under it; no box */}
                      <div className="flex min-w-0 flex-1 items-center gap-2"> {/* Notification Content */}
                        <span className="flex items-start self-stretch p-0.5"><v.Icon className={`size-4 shrink-0 ${v.icon}`} aria-hidden /></span> {/* Icon: 2 px around, at the top */}
                        <div className="flex min-w-0 flex-1 flex-col"> {/* Text Content: the title over the description, no gap */}
                          <p className={`text-body-sm-medium ${v.text}`}>{v.title}</p>
                          {n.note && <p className="text-caption text-(--fg-secondary)">{n.note}</p>}
                          {n.who && <p className="flex items-center gap-2 text-caption text-(--fg-secondary)"><Avatar name={n.who} />{n.who}</p>} {/* "Resolved by operator": the title says who, so the description is the avatar and the name */}
                        </div>
                      </div>
                      {when(n.at, 'text-caption')} {/* Date: the time is `caption` like a report row, 6 px at the sides */}
                    </div>
                  )
                })}
                <ul className="flex flex-col">{rows.map(report)}</ul>
              </div>
            </section>
          )
        })}
        </div>}
        {unplaced.length > 0 && (
          <div className="pt-4">
            <p className="px-3 text-body-sm-medium text-foreground">Waiting for review</p>
            <ul className="mt-1 flex flex-col gap-0.5">{unplaced.map(report)}</ul>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {!sectioned && <ToolsWindowHeader title={PANEL_TITLE.history} onHide={onHide} />}
      <ScrollArea viewportRef={viewport} className="min-h-0 flex-1" viewportClassName="max-desk:max-h-[40svh] [&>div]:!block">
        {sectioned ? <SidebarSections onHide={onHide} sections={[...above!, { id: 'history', title: PANEL_TITLE.history, icon: 'history', body: history, reveal: openReportId }]} /> : history}
      </ScrollArea>
    </>
  )
}
