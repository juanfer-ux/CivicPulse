import { lazy, Suspense, useEffect, type CSSProperties } from 'react'
import { DotsSixVertical, List, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { COLUMN_MIN_H, COLUMN_NATURAL_H, MODULES, OVERVIEW_W, dockedIn, fitsArea, shapeFor, suggestedArea, type Area, type Placed, HISTORY_W, homeModules, PANEL_TITLE, viewOfModule } from '@/lib/modules'
import type { Incident } from '@/lib/incidents'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import { useModules } from '@/components/modules/ModulesProvider'
import { ToolsWindowHeader } from '@/components/ToolsWindowHeader'
import { ScrollArea } from '@/components/ui/scroll-area'

const NumbersModule = lazy(() => import('@/components/modules/NumbersModule'))
const TimelineModule = lazy(() => import('@/components/modules/TimelineModule'))
const LABEL: Record<Area, string> = { left: 'Left column', right: 'Sidebar', bottom: 'Bottom strip' }

/**
 * The three docking areas on the map of an open case (decision 0049; places redrawn by the owner, 2026-11-29): the left column is the Overview card's column (modules stack under an incident's card), the right one is the sidebar (History and the AI modules, every module's home), and the bottom strip runs the map's full width; the side panels end above it while it holds modules. While a module is dragged the areas show: the ones it fits light up, the others fade, its first choice says "Suggested". The strip divides its width equally; the left column keeps each module at its natural height and they shrink when they do not fit. An incident's modules sit exactly where a recurrence's do (owner, 2026-11-27). Desktop only for now.
 */
export function ModuleDock({ problems, openProblemId, openDetail, openKind, openIncident, hideHistory = false }: { hideHistory?: boolean; problems: ProblemRow[]; openProblemId: string | null; openDetail: ProblemDetailData | null; openKind: 'recurrence' | 'incident' | null; openIncident: Incident | null }) {
  const { on, placed, saved, follow, drag, message, sidebarOpen, rightHidden, setOpen, remove, setRightSlot, startDrag } = useModules()
  const recurrenceOpen = openKind === 'recurrence'
  useEffect(() => setOpen({ id: openProblemId, kind: openKind }), [openProblemId, openKind, setOpen])
  const mods = (a: Area) => dockedIn(openKind, placed, a, follow, openProblemId) // modules show only while a recurrence or an incident is open, and take no room otherwise (owner, 2026-11-20); the layout is kept and saved
  const [left, bottom] = [mods('left'), mods('bottom')]
  const home = openKind ? homeModules(openKind, placed, follow, openProblemId, saved) : [] // the right sidebar's Modules window
  const showModules = openKind !== null && sidebarOpen && !rightHidden
  const history = recurrenceOpen && !hideHistory && !rightHidden // put away while a solution is drawn (owner, 2026-11-29)
  const columns = (history ? 1 : 0) + (showModules ? 1 : 0) // the right sidebar: History, then the AI modules when their button opened them
  useEffect(() => void window.dispatchEvent(new CustomEvent('modules-open', { detail: showModules })), [showModules]) // the agent panel and the sidebar make room (App, Sidebar)
  // the map recentres in the free area when a column appears or goes (the map itself does not resize)
  useEffect(() => void window.dispatchEvent(new Event('civic:float')), [left.length, bottom.length, openKind, columns])
  if (!on) return null

  const card = (m: Placed, area: Area, athome = false) => {
    const id = follow ? openProblemId : m.target
    const problem = id ? problems.find((p) => p.id === id) : undefined
    const incident = !problem && id && openIncident?.id === id ? openIncident : undefined // an incident's numbers (the only module an incident offers)
    const { title } = MODULES[m.type]
    const style: CSSProperties = area === 'bottom' ? { flex: '1 1 0' } : athome ? { flex: `0 0 ${COLUMN_NATURAL_H}px` } : { flex: `0 1 ${COLUMN_NATURAL_H}px`, minHeight: COLUMN_MIN_H }
    return (
      <div key={m.type} data-pos={m.pos} data-type={m.type} className={`pointer-events-auto flex min-h-0 min-w-0 flex-col overflow-hidden ${athome ? 'gap-2 rounded-lg border border-(--neutral-900) bg-[color-mix(in_srgb,var(--neutral-700)_95%,transparent)] p-3' : 'rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg'}`} style={style}> {/* a module on the map is a card like the Overview, Trend and History (owner, 2026-12-04): neutral-900, 6 px corners, 1 px neutral-600 line, shadow, the 40 px Tools Window Header and 16 px around the body; the sidebar's own cards (athome) keep the older look */}
        <div className={`flex items-center ${athome ? 'gap-1' : 'h-10 shrink-0 gap-2 pr-2.5 pl-4'}`} data-drag-header>
          {/* The title is the drag handle: a docked module can be moved to another area, or above or below its neighbours, without going back to the sidebar. */}
          <div role="button" tabIndex={0} aria-label={`${title}: drag to move it`} onPointerDown={startDrag(m.type)} className="flex min-w-0 flex-1 cursor-grab touch-none select-none items-center gap-1 active:cursor-grabbing">
            {athome && <DotsSixVertical className="size-4 shrink-0 text-(--neutral-300)" aria-hidden />}
            <h3 className={`flex-1 truncate ${athome ? 'text-caption-medium' : 'text-label'} text-(--fg-secondary)`}>
              {title}
              {problem ? ` · ${problem.reference}` : incident ? ` · ${incident.reference}` : ''}
            </h3>
            {!athome && <List weight="regular" className="size-4 shrink-0 text-(--neutral-300)" aria-hidden />} {/* the grip that marks every header (Figma Tools Window Header) */}
          </div>
          {!athome && (
            <Button size="icon" variant="ghost" aria-label={`Close ${title}`} className="size-6" onPointerDown={(e) => e.stopPropagation()} onClick={() => remove(m)}>
              <X className="size-4" />
            </Button>
          )} {/* a module at home in the sidebar cannot be closed; one dragged out goes back home when closed */}
        </div>
        <div className={`min-h-0 flex-1 overflow-hidden ${athome ? '' : 'px-4 pb-4'}`}>
          {!problem && !(incident && m.type === 'numbers') ? (
            <p className="grid h-full place-items-center text-center text-meta text-muted-foreground">{m.type === 'numbers' ? 'Open a recurrence or an incident to fill this module.' : 'Open a recurrence to fill this module.'}</p>
          ) : (
            <Suspense fallback={<p className="text-meta text-muted-foreground">Loading…</p>}>
              {m.type === 'numbers' ? <NumbersModule problem={problem} incident={incident} shape={shapeFor(area)} /> : problem && <TimelineModule problem={problem} openDetail={problem.id === openProblemId ? openDetail : null} view={viewOfModule(m.type)!} />}
            </Suspense>
          )}
        </div>
      </div>
    )
  }
  /** The drop areas, shown while dragging, over everything on the map: lit when the module fits, faded when not (data-area). Drawn by the owner (2026-11-29): the left column is the Overview card's column at the map's left edge, the sidebar is the right column, both the map's full height, and the bottom strip runs under both, the map's full width. Where they overlap, the strip (last) takes the drop. */
  const zone = (area: Area, style: CSSProperties) =>
    drag && (
      <div data-area={area} style={style} className={`pointer-events-auto absolute z-30 m-1.5 hidden place-items-center rounded-lg border-2 border-dashed text-meta transition-opacity desk:grid ${fitsArea(drag.type, area) ? 'border-(--cobalt-300) bg-(--cobalt-300)/10 text-(--cobalt-100)' : 'border-(--neutral-500) opacity-30'}`}>
        <span className="flex flex-col items-center gap-0.5">
          <span>{LABEL[area]}</span>
          {fitsArea(drag.type, area) && suggestedArea(drag.type) === area && <span className="rounded-sm bg-(--cobalt-600) px-1.5 py-0.5 text-caption-strong text-(--cobalt-100)">Suggested</span>}
        </span>
      </div>
    )

  const columnTop = 'calc(var(--map-pad) + var(--banner-offset, 0px))'
  const sidebarW = columns * HISTORY_W
  /** The right sidebar of an open case (owner, 2026-11-28): History alone (a recurrence only); the AI modules are hidden until their button opens them at the right edge, which moves History left. It ends above the bottom strip while modules are docked there (`--dock-b`). While History is still to come (the camera is flying to the recurrence) it keeps its room but is not seen, so it never shows empty. */
  const sidebar = columns > 0 && (
    <div data-col="right" data-float="right" className="pointer-events-none absolute z-20 hidden gap-1.5 has-[>div:empty]:invisible desk:flex" style={{ right: 'var(--col-right)', top: columnTop, bottom: 'calc(var(--map-pad) + var(--dock-b, 0px))', width: sidebarW + (columns - 1) * 6 }}>
      {history && <div ref={setRightSlot} className="flex h-full min-h-0 min-w-0 flex-1 flex-col [&>*]:h-full" />}
      {showModules && (
        <section aria-label={PANEL_TITLE.modules} className="pointer-events-auto flex max-h-full min-h-0 min-w-0 flex-1 flex-col self-start overflow-hidden rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg">
          <ToolsWindowHeader title={PANEL_TITLE.modules} />
          <ScrollArea className="min-h-0 flex-1" viewportClassName="[&>div]:!block">
            <div className="flex flex-col gap-3 p-4">
              <p className="text-body-sm text-(--fg-secondary)">Based on your previous investigations. Add one and it adapts to whatever you open next.</p>
              {home.map((type) => card({ type, area: 'right', target: openProblemId, pos: 0 }, 'right', true))}
              {!home.length && <p className="text-meta text-muted-foreground">Every module is on the map. Close one to bring it back.</p>}
            </div>
          </ScrollArea>
        </section>
      )}
    </div>
  )

  return (
    <>
      {left.length > 0 && (
        // Docked at the left, modules stack in their column: under the incident's Overview card (CSS anchor positioning), and on a recurrence too (its Overview is anchored the same way, owner 2026-12-04: it had been placed under the AI modules button, which now sits above the Overview, so the module covered it).
        <div data-col="left" data-float="left" className="pointer-events-none absolute z-20 hidden flex-col gap-1.5 desk:flex" style={{ left: 'var(--col-left)', width: OVERVIEW_W, top: 'calc(anchor(--overview bottom, 44px) + 6px)', bottom: 'calc(var(--dock-b, 0px) + 6px)' }}>
          {left.map((m) => card(m, 'left'))}
        </div>
      )}
      {sidebar}
      {bottom.length > 0 && (
        <div data-col="bottom" data-float="" className="pointer-events-none absolute bottom-0 z-20 hidden gap-1.5 pb-1.5 desk:flex" style={{ left: 'var(--col-left)', right: 'var(--col-right)', height: 'var(--strip-h)' }}>
          {bottom.map((m) => card(m, 'bottom'))}
        </div>
      )}
      {zone('left', { left: 'var(--col-left)', width: OVERVIEW_W + 6, top: 'var(--banner-offset, 0px)', bottom: 0 })}
      {columns > 0 && zone('right', { right: 'var(--col-right)', width: sidebarW, top: columnTop, bottom: 0 })}
      {zone('bottom', { left: 'var(--col-left)', right: 'var(--col-right)', height: 'var(--strip-h)', bottom: 0 })}
      {message && <p className="absolute top-24 right-(--map-pad) z-30 hidden rounded-sm border border-(--neutral-500) bg-(--neutral-800) p-2 text-meta desk:block">{message}</p>}
    </>
  )
}
