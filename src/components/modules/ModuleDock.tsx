import { lazy, Suspense, useEffect, type CSSProperties } from 'react'
import { Info, List, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { COLUMN_MIN_H, COLUMN_NATURAL_H, MODULES, OVERVIEW_W, dockedIn, fitsArea, shapeFor, suggestedArea, type Area, type ModuleType, type Placed, viewOfModule } from '@/lib/modules'
import type { Incident } from '@/lib/incidents'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'
import { useModules } from '@/components/modules/ModulesProvider'
import { ModulesButton } from '@/components/modules/ModulesButton'

const HeldModule = lazy(() => import('@/components/modules/HeldModule'))
const NearbyModule = lazy(() => import('@/components/modules/NearbyModule'))
const TimelineModule = lazy(() => import('@/components/modules/TimelineModule'))
const STRIP_RIGHT = 'calc(var(--col-right) + var(--title-right, 0px))' // past History, 0 without it
const LABEL: Record<Area, string> = { left: 'Left column', bottom: 'Bottom strip' }

/** Under every module's title (owner, 2026-12-08): that the AI made it, and what that means. Each claim in the tooltip is true of every module: fixed rules, row-level security, read-only. */
function AiNote() {
  return (
    <p className="-mt-1.5 flex shrink-0 items-center gap-1 px-4 pb-3 text-caption-sm text-(--fg-tertiary)">
      Created by AI · check before acting
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger aria-label="About this AI module" className="grid size-4 shrink-0 cursor-help place-items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"><Info weight="regular" className="size-4" aria-hidden /></TooltipTrigger>
          <TooltipContent className="max-w-[260px] text-caption">Civic Pulse AI built this module from the records of this case and those around it, following fixed rules. It shows only what your role allows, and it never changes or sends anything. Records can be incomplete or wrong, so verify before you act.</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </p>
  )
}

/**
 * The two docking areas on the map of an open case (decision 0049; places redrawn by the owner, 2026-11-29): the left column is the Overview card's column (modules stack under an incident's card), and the bottom strip runs from the map's left edge to the right sidebar, never under it (owner, 2026-12-08); the left column ends above it. While a module is dragged the areas show: the ones it fits light up, the others fade, its first choice says "Suggested". The strip divides its width equally; the left column keeps each module at its natural height and they shrink when they do not fit. An incident's modules sit exactly where a recurrence's do (owner, 2026-11-27). Desktop only for now.
 */
export function ModuleDock({ problems, openProblemId, openDetail, openKind, openIncident, hideHistory = false }: { hideHistory?: boolean; problems: ProblemRow[]; openProblemId: string | null; openDetail: ProblemDetailData | null; openKind: 'recurrence' | 'incident' | null; openIncident: Incident | null }) {
  const { on, placed, follow, drag, message, rightHidden, setOpen, remove, setRightSlot, startDrag } = useModules()
  const recurrenceOpen = openKind === 'recurrence'
  useEffect(() => setOpen({ id: openProblemId, kind: openKind }), [openProblemId, openKind, setOpen])
  const mods = (a: Area) => dockedIn(openKind, placed, a, follow, openProblemId) // modules show only while a recurrence or an incident is open, and take no room otherwise (owner, 2026-11-20); the layout is kept and saved
  const [left, bottom] = [mods('left'), mods('bottom')]
  const history = recurrenceOpen && !hideHistory && !rightHidden // put away while a solution is drawn (owner, 2026-11-29)
  // the map recentres in the free area when a column appears or goes (the map itself does not resize)
  useEffect(() => void window.dispatchEvent(new Event('civic:float')), [left.length, bottom.length, openKind, history])
  if (!on) return null

  /** A module's content for a case: drawn in the docked card, and small as its thumbnail on the shelf. */
  const body = (type: ModuleType, area: Area, id: string | null) => {
    const problem = id ? problems.find((p) => p.id === id) : undefined
    const incident = !problem && id && openIncident?.id === id ? openIncident : undefined // an incident (it offers only the nearby recurrences)
    return !problem && !(incident && type === 'nearby') ? (
      <p className="grid h-full place-items-center text-center text-meta text-muted-foreground">{type === 'nearby' ? 'Open a recurrence or an incident to fill this module.' : 'Open a recurrence to fill this module.'}</p>
    ) : (
      <Suspense fallback={<p className="text-meta text-muted-foreground">Loading…</p>}>
        {type === 'nearby' ? <NearbyModule here={(problem ?? incident)!} problems={problems} shape={shapeFor(area)} />
          : problem && type === 'held' ? <HeldModule problem={problem} openDetail={problem.id === openProblemId ? openDetail : null} shape={shapeFor(area)} />
          : problem && <TimelineModule problem={problem} openDetail={problem.id === openProblemId ? openDetail : null} view={viewOfModule(type)!} />}
      </Suspense>
    )
  }

  const card = (m: Placed, area: Area) => {
    const id = follow ? openProblemId : m.target
    const { title } = MODULES[m.type]
    const style: CSSProperties = area === 'bottom' ? { flex: '1 1 0' } : { flex: `0 1 ${COLUMN_NATURAL_H}px`, minHeight: COLUMN_MIN_H }
    return (
      <div key={m.type} data-pos={m.pos} data-type={m.type} className={`pointer-events-auto flex min-h-0 min-w-0 flex-col overflow-hidden rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg`} style={style}> {/* a module on the map is a card like the Overview, Trend and History (owner, 2026-12-04): neutral-900, 6 px corners, 1 px neutral-600 line, shadow, the 40 px Tools Window Header and 16 px around the body */}
        <div className="flex h-10 shrink-0 items-center gap-2 pr-2.5 pl-4" data-drag-header>
          {/* The title is the drag handle: a docked module can be moved to another area, or above or below its neighbours, without going back to the sidebar. */}
          <div role="button" tabIndex={0} aria-label={`${title}: drag to move it`} onPointerDown={startDrag(m.type)} className="flex min-w-0 flex-1 cursor-grab touch-none select-none items-center gap-1 active:cursor-grabbing">
            <h3 className="flex-1 truncate text-label text-(--fg-secondary)">
              {title}
            </h3>
            <List weight="regular" className="size-4 shrink-0 text-(--neutral-300)" aria-hidden /> {/* the grip that marks every header (Figma Tools Window Header) */}
          </div>
          <Button size="icon" variant="ghost" aria-label={`Close ${title}`} className="size-6" onPointerDown={(e) => e.stopPropagation()} onClick={() => remove(m)}>
              <X className="size-4" />
          </Button> {/* closing one sends it back to the AI modules shelf */}
        </div>
        <AiNote />
        <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">{body(m.type, area, id)}</div>
      </div>
    )
  }
  /** The drop areas, shown while dragging, over everything on the map: lit when the module fits, faded when not (data-area). Drawn by the owner (2026-11-29): the left column is the Overview card's column at the map's left edge, the sidebar is the right column, both the map's full height, and the bottom strip runs under the left column to the sidebar. Where they overlap, the strip (last) takes the drop. */
  const zone = (area: Area, style: CSSProperties) =>
    drag && (
      <div data-area={area} style={style} className={`pointer-events-auto absolute z-30 m-1.5 hidden place-items-center rounded-lg border-2 border-dashed text-meta transition-opacity desk:grid ${fitsArea(drag.type, area) ? 'border-(--cobalt-300) bg-(--cobalt-300)/10 text-(--cobalt-100)' : 'border-(--neutral-500) opacity-30'}`}>
        <span className="flex flex-col items-center gap-0.5">
          <span>{LABEL[area]}</span>
          {fitsArea(drag.type, area) && suggestedArea(drag.type) === area && <span className="rounded-sm bg-(--cobalt-600) px-1.5 py-0.5 text-caption-strong text-(--cobalt-100)">Suggested</span>}
        </span>
      </div>
    )

  /** History, the right card of an open recurrence. While it is still to come (the camera is flying there) it keeps its room but is not seen, so it never shows empty. */
  const sidebar = history && (
    <div data-col="right" data-float="right" className="pointer-events-none absolute z-20 hidden has-[>div:empty]:invisible desk:flex" style={{ right: 6, top: 'calc(var(--banner-offset, 0px) + 6px)', bottom: 6, width: 'var(--hist-w)' }}>
      <div ref={setRightSlot} className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg [&>*]:h-full" /> {/* History floats as a card, 6 px from the edges, 300 / 360 / 400 wide (owner's Figma, 2026-12-08) */}
    </div>
  )

  return (
    <>
      {left.length > 0 && (
        // Docked at the left, modules stack in their column: under the incident's Overview card (CSS anchor positioning), and on a recurrence too (its Overview is anchored the same way, owner 2026-12-04: it had been placed under the AI modules button, which now sits above the Overview, so the module covered it).
        <div data-col="left" data-float="left" className="pointer-events-none absolute z-20 hidden flex-col gap-1.5 desk:flex" style={{ left: 'var(--col-left)', width: OVERVIEW_W, top: 'calc(anchor(--overview bottom, 44px) + 6px)', bottom: 'calc(var(--dock-b, 0px) + 56px)' }}>
          {left.map((m) => card(m, 'left'))}
        </div>
      )}
      {sidebar}
      {openKind && (
        // the button sits at the map's bottom left, above the bottom strip (owner's Figma, 2026-12-08)
        <div className="absolute z-30 hidden desk:flex" style={{ left: 'var(--col-left)', bottom: 'calc(var(--dock-b, 0px) + 6px)' }}>
          <ModulesButton preview={(type) => body(type, 'left', openProblemId ?? openIncident?.id ?? null)} />
        </div>
      )}
      {bottom.length > 0 && (
        <div data-col="bottom" data-float="" className="pointer-events-none absolute bottom-0 z-20 hidden gap-1.5 pb-1.5 desk:flex" style={{ left: 'var(--col-left)', right: STRIP_RIGHT, height: 'var(--strip-h)' }}>
          {bottom.map((m) => card(m, 'bottom'))}
        </div>
      )}
      {zone('left', { left: 'var(--col-left)', width: OVERVIEW_W + 6, top: 'var(--banner-offset, 0px)', bottom: 0 })}
      {zone('bottom', { left: 'var(--col-left)', right: STRIP_RIGHT, height: 'var(--strip-h)', bottom: 0 })}
      {message && <p className="absolute top-24 right-(--map-pad) z-30 hidden rounded-sm border border-(--neutral-500) bg-(--neutral-800) p-2 text-meta desk:block">{message}</p>}
    </>
  )
}
