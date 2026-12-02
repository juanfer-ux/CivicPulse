import { useState, type ReactNode, type RefObject } from 'react'
import { CategoryMatch } from '@/components/CategoryMatch'
import { NOTICE, Stamp, day } from '@/components/HistoryNotice'
import { CarSimple, Trash } from '@phosphor-icons/react'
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
  const when = (iso: string, time?: string) => <Stamp iso={iso} time={time} />

  const report = (l: LinkRow, lines?: ReactNode) => {
    const i = incidents.get(l.incident_id)!
    const source = detail?.sources[i.id] ?? 'Unknown source'
    const open = openReportId === i.id
    return (
      <li key={i.id} data-report={i.id} className={`bg-(--neutral-800) not-last:border-b-2 not-last:border-(--neutral-900) not-last:[&>button]:pb-3.5 desk:scroll-mt-[41px] ${open ? 'border-y border-(--neutral-700) bg-(--black)' : ''}`}> {/* Figma Opened Report (2026-11-29): the row and its details share one full-width `black` block; every row is 73 px, opened or not (Figma 2026-12-01; 65 before) */}
        <button type="button" aria-expanded={open} onClick={() => onSelectIncident(i.id)} className={`flex w-full flex-col gap-1.5 py-4 pr-4 pl-3 text-left focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-(--neutral-300) ${open ? 'bg-(--black)' : 'hover:bg-(--neutral-700) focus-visible:bg-(--neutral-700)'}`}>
          <span className="flex w-full items-start gap-2">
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
          </span>
          {lines} {/* Figma (2026-12-02, newest): what was done is a status line under the latest report of the occurrence, 6 px below it: the icon and the title in the status color */}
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
    <div className="bg-(--neutral-900)"> {/* Figma History (2026-12-02, newest): the list is on `neutral-900`; the search is `neutral-800` again */}
      <div className="px-4 pt-4"> {/* Figma History (2026-12-02, newest): the search is the first thing of the padded list, 16 px from the top and 16 above the first card (it was in its own 24 px band); no line, no sort button */}
        <Input type="search" aria-label="Search the history" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-full border-[0.5px] border-(--neutral-400) bg-(--neutral-800) text-body-sm" />
      </div>
      <div className="flex flex-col">
        {detail && groups.length === 0 && <p className="px-4 text-muted-foreground">No history yet.</p>}
        {detail && q && shown.length === 0 && unplaced.length === 0 && <p className="px-4 text-muted-foreground">Nothing matches the search.</p>}
        {shown.length > 0 && <div className="px-4 pt-4 pb-3"><div className="overflow-hidden rounded-md border border-(--neutral-700)"> {/* Figma Occurrence (2026-12-02, newest): ONE container (`neutral-700` line, 6 px corners, no fill of its own) for every occurrence: a `black` header, its notices and its reports (`neutral-800` rows), then the next header straight under it; 16 px above and 12 below */}
        {shown.map((g) => {
          const id = g.occurrence.occurrence_id
          const rows = rowsOf(id)
          const OccurrenceIcon = category === 'parking' ? CarSimple : Trash
          const notices = [
            ...g.interventions.map((v) => ({ step: `v-${v.id}`, kind: v.outcome ?? 'not_recorded', ev: false, who: undefined as string | undefined, note: undefined as string | undefined, at: v.performed_at })),
            ...g.events.map((e) => ({ step: `e-${e.created_at}`, kind: e.kind, ev: true, who: e.kind === 'resolved' ? OPERATORS[Date.parse(e.created_at) % OPERATORS.length] : undefined, note: e.kind === 'case_sent' ? `To ${e.to} (simulated)` : e.kind === 'resolved' ? '' : 'By a new occurrence', at: e.created_at })),
          ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) // the latest on top
          const statusLines = notices.map((n) => {
            const v = NOTICE[n.kind] ?? NOTICE.unknown
            return (
              <span key={n.step} data-step={n.step} className={`flex items-center gap-2${focus === n.step ? RING : ''}`}>
                <span className="flex items-center px-0.5"><v.Icon className={`size-4 shrink-0 ${v.icon}`} aria-hidden /></span>
                <span className={`text-body-sm-medium ${v.text}`}>{v.title}</span>
                {n.ev && (n.who ?? n.note) && <span className="text-caption text-(--fg-secondary)">{n.who ?? n.note}</span>}
              </span>
            )
          })
          return (
            <section key={id} data-step={`o-${id}`} className={focus === `o-${id}` ? RING : ''}>
              <div>
                {/* Figma Occurrence Header (2026-12-02, newest): `neutral-900`, 10 px at the sides and 8 above and below (40 px), 8 px between, the date in `fg-emphasis` */}
                <h4 className="flex shrink-0 items-center gap-2 bg-(--neutral-900) px-2.5 py-2 text-body-medium text-(--fg-emphasis)">
                  <OccurrenceIcon weight="duotone" className="size-5 shrink-0 text-(--neutral-300)" aria-hidden />
                  <span className="flex min-w-0 flex-1 gap-2">
                    <span className="sr-only">Occurrence</span>
                    <span>{day(g.occurrence.first_report_at!)}</span>
                    {g.occurrence.boundary_uncertain && <Badge variant="outline">Boundary uncertain</Badge>}
                  </span>
                  {g.occurrence.subject_key && <Plate quiet p={g.occurrence.subject_key.replace('-', ' ')} />}{/* the vehicle's plate (owner's Figma, 2026-11-25); dumping has none */}
                </h4>
                {rows.length === 0 && statusLines.length > 0 && <div className="flex flex-col gap-1.5 bg-(--neutral-800) py-4 pr-4 pl-3">{statusLines}</div>}
                <ul className="flex flex-col">{rows.map((l, i) => report(l, i === 0 && statusLines.length ? <span className="flex flex-col gap-1.5">{statusLines}</span> : undefined))}</ul>
              </div>
            </section>
          )
        })}
        </div></div>}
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
