import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { gsap } from 'gsap'
import { ArrowsClockwise, CarSimple, Check, CircleHalf, Clock, Prohibit, Question, Trash, UserCheck, type Icon } from '@phosphor-icons/react'
import { ToolsWindowHeader } from '@/components/ToolsWindowHeader'
import { MediaGallery } from '@/components/MediaGallery'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { groupHistory } from '@/lib/history'
import { PANEL_TITLE } from '@/lib/modules'
import { label, type Incident } from '@/lib/incidents'
import { PROBLEM_STATUS, type ProblemStatus } from '@/lib/statusColors'
import type { LinkRow, ProblemDetailData } from '@/lib/problems'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) // 24 h, no AM or PM (owner, 2026-11-07)
/** Figma **History Notification** (2026-11-28): one variant per intervention outcome and per status event. Green is only for a cleared road, so it never claims a success that did not happen. */
const NOTICE: Record<string, { title: string; Icon: Icon; icon: string; text: string }> = {
  cleared: { title: 'Road Cleared', Icon: Check, icon: 'text-(--green-300)', text: 'text-(--green-500)' },
  partial: { title: 'Partially Cleared', Icon: CircleHalf, icon: 'text-(--yellow-300)', text: 'text-(--yellow-500)' },
  no_effect: { title: 'No Effect', Icon: Prohibit, icon: 'text-(--red-300)', text: 'text-(--red-500)' },
  unknown: { title: 'Outcome Unknown', Icon: Question, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)' },
  not_recorded: { title: 'Outcome Not Recorded', Icon: Clock, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)' },
  resolved: { title: 'Marked Resolved', Icon: UserCheck, icon: 'text-(--blue-300)', text: 'text-(--blue-300)' }, // blue-500 is 3:1 on black, too faint
  reopened: { title: 'Reopened', Icon: ArrowsClockwise, icon: 'text-(--orange-300)', text: 'text-(--orange-500)' },
}
const RING = ' rounded-sm outline outline-1 outline-offset-4 outline-(--neutral-200)'

/** A report's details open and close by height with GSAP, so everything under them is pushed down or pulled up (owner, 2026-11-27): 0.32 s, power2.out, the sidebar's curve; instant with reduced motion. They stay mounted until the closing ends, and `onOpened` runs once they have their full height. */
function Collapse({ open, onOpened, children }: { open: boolean; onOpened: (el: HTMLElement) => void; children: () => ReactNode }) {
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  const box = useRef<HTMLDivElement>(null)
  const done = useRef(onOpened)
  useLayoutEffect(() => void (done.current = onOpened))
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const duration = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 0.32
    const tween = open
      ? gsap.fromTo(el, { height: el.style.height ? el.offsetHeight : 0, opacity: el.style.opacity || 0 }, { height: () => el.scrollHeight, opacity: 1, duration, ease: 'power2.out', clearProps: 'height,opacity', onComplete: () => done.current(el) }) // a half-closed one reopens from where it is
      : gsap.to(el, { height: 0, opacity: 0, duration, ease: 'power2.out', onComplete: () => setMounted(false) })
    return () => void tween.kill()
  }, [open, mounted])
  return mounted ? (
    <div ref={box} className="overflow-hidden" inert={!open}>
      {children()}
    </div>
  ) : null
}

/**
 * The right column of an open recurrence (owner's Figma History, node 1418:7408, 2026-11-25): the title, a search field (no sorting, owner 2026-11-28), then one group per occurrence, newest first, all open (no collapsing, owner 2026-11-25). Each group has a header (date and plate), its reports (a dot in the recurrence's status color, as on the map, the reference over the source, the date over the time) and, attached under them, the interventions that followed it. Replaces the flat list of all occurrences.
 */
export function HistoryColumn({ category, status, detail, openReportId, onSelectIncident, focus, viewport }: { category: string; status: ProblemStatus; detail: ProblemDetailData | null; openReportId: string | null; onSelectIncident: (id: string) => void; focus: string | null; viewport: RefObject<HTMLDivElement | null> }) {
  const [query, setQuery] = useState('')
  const groups = detail ? groupHistory(detail.occurrences, detail.interventions, detail.events) : []
  const links = detail?.links ?? []
  const incidents = new Map<string, Incident>((detail?.incidents ?? []).map((i) => [i.id, i]))
  const q = query.trim().toLowerCase()
  const matches = (l: LinkRow) => {
    const i = incidents.get(l.incident_id)
    return !!i && (!q || `${i.reference} ${detail?.sources[l.incident_id] ?? ''} ${day(i.occurred_at)}`.toLowerCase().includes(q))
  }
  const rowsOf = (occurrenceId: string | null) => links.filter((l) => l.occurrence_id === occurrenceId && matches(l)).sort((a, b) => (incidents.get(a.incident_id)!.occurred_at < incidents.get(b.incident_id)!.occurred_at ? -1 : 1))
  const unplaced = links.filter((l) => !l.occurrence_id && matches(l))
  const shown = [...groups].reverse().filter((g) => !q || rowsOf(g.occurrence.occurrence_id).length)

  // Figma: the date column is 52 px; it grows for a longer date such as "20 Sept", which stays on one line
  const when = (iso: string) => (
    <span className="flex min-w-[52px] shrink-0 flex-col items-end whitespace-nowrap">
      <span className="text-body text-(--fg-primary)">{day(iso)}</span>
      <span className="text-body-sm tabular-nums text-(--fg-secondary)">{clock(iso)}</span>
    </span>
  )

  const report = (l: LinkRow) => {
    const i = incidents.get(l.incident_id)!
    const source = detail?.sources[i.id] ?? 'Unknown source'
    const open = openReportId === i.id
    return (
      <li key={i.id} data-report={i.id} className={open ? 'border-y border-(--neutral-700) bg-(--black)' : undefined}> {/* Figma Opened Report (2026-11-29): the row and its details share one full-width `black` block; the opened row is 68 px */}
        <button type="button" aria-expanded={open} onClick={() => onSelectIncident(i.id)} className={`flex w-full items-start gap-3 py-2.5 pr-4 pl-2.5 text-left focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-(--neutral-300) ${open ? 'rounded-sm bg-(--black) py-3!' : 'hover:bg-(--neutral-700) focus-visible:bg-(--neutral-700)'}`}>
          <span className="flex h-11 w-4 shrink-0 justify-center pt-2" aria-hidden>
            <span className="size-2 rounded-full" style={{ background: `var(${PROBLEM_STATUS[status].token})` }} /> {/* the same color as the report's dot on the map: the recurrence's status (owner, 2026-11-25) */}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2 text-body-medium text-(--fg-secondary)">
              {i.reference}
              {l.state === 'proposed' && <Badge variant="outline">Needs review</Badge>}
            </span>
            <span className="text-body-sm text-(--fg-secondary)">{source}</span>
          </span>
          {when(i.occurred_at)}
        </button>
        {/* a report opened from the map (or from its row) scrolls into view once it is open */}
        <Collapse open={open} onOpened={(el) => el.parentElement?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })}>
          {() => <div className="flex flex-col gap-5 bg-(--black) px-6 pt-4 pb-5"> {/* Figma Opened Report (2026-11-28, latest): the photo, then the facts only (no description, no media note), Source first, a line between rows */}
            <MediaGallery incidentId={i.id} carousel />
            <dl className="flex flex-col gap-5 p-1 text-meta">
              {[
                ['Source', source],
                ['Vehicle', label(i.vehicle_type)],
                ['Validation', label(i.validation_status)],
                ['AI', `${i.ai_classification} (${Math.round((i.ai_confidence ?? 0) * 100)}% confidence)`],
                ...(i.outcome ? [['Outcome', i.outcome]] : []),
              ].map(([term, value]) => (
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

  return (
    <>
      <ToolsWindowHeader title={PANEL_TITLE.history} icon="history" panel="history" />
      <div className="shrink-0 px-4 py-5"> {/* Figma Search and Filter (2026-11-28, latest): the search alone, the full width, 20 px above and below, no line, no sort button */}
        <Input type="search" aria-label="Search the history" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 w-full border-[0.5px] border-(--neutral-400) bg-(--neutral-800) text-body-sm" />
      </div>
      <ScrollArea viewportRef={viewport} className="min-h-0 flex-1" viewportClassName="max-desk:max-h-[40svh] [&>div]:!block">
        <div className="flex flex-col">
          {detail && groups.length === 0 && <p className="px-4 text-muted-foreground">No history yet.</p>}
          {detail && q && shown.length === 0 && unplaced.length === 0 && <p className="px-4 text-muted-foreground">Nothing matches the search.</p>}
          {shown.map((g) => {
            const id = g.occurrence.occurrence_id
            const rows = rowsOf(id)
            const OccurrenceIcon = category === 'parking' ? CarSimple : Trash
            return (
              <section key={id} data-step={`o-${id}`} className={`flex flex-col border-b border-(--neutral-700) pb-5${focus === `o-${id}` ? RING : ''}`}> {/* a full-width line under every occurrence, 20 px under its content, nothing between occurrences (owner's Figma, 2026-11-28) */}
                <h4 className="flex h-18 shrink-0 items-center gap-2.5 px-4 text-body-medium text-(--fg-primary)">
                  <OccurrenceIcon weight="duotone" className="size-5 shrink-0 text-(--neutral-200)" aria-hidden />
                  <span className="flex min-w-0 flex-1 gap-2">
                    <span className="sr-only">Occurrence</span>
                    <span>{day(g.occurrence.first_report_at!)}</span>
                    {g.occurrence.boundary_uncertain && <Badge variant="outline">Boundary uncertain</Badge>}
                  </span>
                  {g.occurrence.subject_key && <span className="rounded-xs bg-(--plate-yellow) px-1.5 py-0.5 text-caption-sm-strong text-(--neutral-900)">{g.occurrence.subject_key.replace('-', ' ')}</span>}{/* the vehicle's plate (owner's Figma, 2026-11-25); dumping has none */}
                </h4>
                <div className="flex flex-col gap-3"> {/* the report rows run the full width; the interventions have 12 px at their sides; 12 px between them */}
                  <ul className="flex flex-col gap-0.5">{rows.map(report)}</ul>
                  {g.interventions.length + g.events.length > 0 && (
                    <div className="mx-3 flex flex-col gap-2.5">
                      {[
                        ...g.interventions.map((v) => ({ step: `v-${v.id}`, kind: v.outcome ?? 'not_recorded', note: `${v.description} By ${v.agency}`, at: v.performed_at })),
                        ...g.events.map((e) => ({ step: `e-${e.created_at}`, kind: e.kind, note: e.kind === 'resolved' ? 'An operator marked this recurrence as resolved.' : 'A new occurrence reopened this recurrence.', at: e.created_at })),
                      ]
                        .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
                        .map((n) => {
                          const v = NOTICE[n.kind] ?? NOTICE.unknown
                          return (
                            <div key={n.step} data-step={n.step} className={`overflow-hidden rounded-md border border-(--neutral-700) bg-(--black)${focus === n.step ? RING : ''}`}> {/* Figma: the line excluded from layout, so the paddings inside are 1 px smaller */}
                              <div className="flex items-center gap-2.5 border-b border-(--neutral-800) px-[9px] py-[7px]">
                                <v.Icon className={`size-4 shrink-0 ${v.icon}`} aria-hidden />
                                <p className={`min-w-0 flex-1 text-body-medium ${v.text}`}>{v.title}</p>
                              </div>
                              <div className="flex items-start gap-4 px-[15px] pt-4 pb-[15px]"> {/* Figma: 16 px all around */}
                                <p className="min-w-0 flex-1 text-caption text-(--fg-secondary)">{n.note}</p>
                                <div className="flex shrink-0 justify-center rounded-sm bg-(--neutral-800) px-2 py-1.5 [&>span]:items-center">{when(n.at)}</div>
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  )}
                </div>
              </section>
            )
          })}
          {unplaced.length > 0 && (
            <div className="pt-4">
              <p className="px-3 text-body-sm-medium text-foreground">Waiting for review</p>
              <ul className="mt-1 flex flex-col gap-0.5">{unplaced.map(report)}</ul>
            </div>
          )}
        </div>
      </ScrollArea>
    </>
  )
}
