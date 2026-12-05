/**
 * Modules (decision 0049; owner 2026-11-09): read-only panels (a recurrence's timeline, its numbers) the operator finds in the right sidebar's Modules window and can drag out, or accepts from the agent's offer, into one of three docking areas on the map: a column on the left, a column on the right and a strip along the bottom. Pure data and rules, no Supabase and no React, so tests can import it. Behind the `?modules=1` switch until the owner approves.
 *
 * How an area lays its modules out (owner's drawing, 2026-11-09): the bottom strip divides its width equally (one module fills it, two share it 50 / 50); a column keeps each module at its natural height and, when they do not fit, the modules already there shrink to make room (the right column also holds the recurrence's history, which shrinks first).
 */
import { TIMELINE_CHOICES, type TimelineView } from '@/lib/timelineViews'

/** Each chart the agent draws is its own module (owner, 2026-12-04), so any of them can be added, whatever else was. */
export type ModuleType = 'numbers' | `timeline-${TimelineView}`
export const timelineModule = (view: TimelineView): ModuleType => `timeline-${view}`
export const viewOfModule = (type: ModuleType): TimelineView | null => (type.startsWith('timeline-') ? (type.slice(9) as TimelineView) : null)
export type Area = 'left' | 'right' | 'bottom'
export type Shape = '4:4' | '4:3' | '4:2'

/** Which areas a module can dock in (first choice first) and what it shows. */
/** `about`: the timeline is for a recurrence only; the numbers are for a recurrence or an incident (owner, 2026-11-15). */
export const MODULES = {
  ...Object.fromEntries(TIMELINE_CHOICES.map((c) => [timelineModule(c.view), { title: c.title, areas: ['bottom', 'right', 'left'], about: 'recurrence' }])),
  numbers: { title: 'Numbers', areas: ['right', 'left', 'bottom'], about: 'any' },
} as Record<ModuleType, { title: string; areas: Area[]; about: 'recurrence' | 'any' }>

/** The right sidebar's two columns: History, and AI modules beside it when its button opens it (owner, 2026-11-28). */
export type PanelId = 'history' | 'modules'
/** The icon before a sidebar title: a column's, or `chart` for the History column's "Trend". */
export type HeaderIcon = PanelId | 'chart'
export const PANEL_TITLE: Record<PanelId, string> = { history: 'Reports history', modules: 'AI Modules' }
/** The modules that live in the sidebar: the case's modules, minus those dragged out to the left or the bottom of the map. The timeline is there only once added from an answer (owner, 2026-11-30). */
export const homeModules = (kind: 'recurrence' | 'incident', placed: Placed[], follow: boolean, openId: string | null, saved: ModuleType[]) => modulesFor(kind).filter((t) => (t === 'numbers' || saved.includes(t)) && !placed.some((p) => p.type === t && p.area !== 'right' && isVisible(p, follow, openId)))

/** The modules the open case offers: a recurrence gets both, an incident only the numbers. */
export const modulesFor = (kind: 'recurrence' | 'incident') => (Object.keys(MODULES) as ModuleType[]).filter((t) => MODULES[t].about === 'any' || kind === 'recurrence')

export const COLUMN_W = 360 // px: a column's width
export const HISTORY_W = 320 // owner, 2026-12-03, the Figma Trend, History and Opened Report cards (300 for an hour, 320 before); px: the right column while a recurrence is open (Figma History), and the AI modules column beside it. The map controls and the X sit beside it (`--case-right` in index.css)
export const DOCK_GAP = 12
export const OVERVIEW_W = 300 // (320 until 2026-12-03, the Figma Overview; 330 until 2026-11-30) px: the incident's Overview card, and the left docking column
/** With the AI modules open the map gets at least this much (owner, 2026-11-28): room for the two buttons, both columns and the left docking column. The agent panel narrows to leave it. */
export const MODULES_MAP_W = 1200
/** An open recurrence keeps the two top buttons beside History on one line (owner, 2026-11-28; the floating Overview card left that line on 2026-11-30): the map needs at least this much, 12 px apart, so the agent panel narrows where it is short. */
export const CASE_MAP_W = 12 + 170 + 12 + HISTORY_W
export const AGENT_ROOMY = 680 // under this the agent panel is cramped, so the sidebar steps aside too
export const modulesNeedSidebar = (viewportW: number, sidebarW: number) => viewportW - sidebarW - MODULES_MAP_W < AGENT_ROOMY
export const COLUMN_NATURAL_H = 270 // px: a module's height in a column before anything has to shrink
export const COLUMN_MIN_H = 120
export const MAX_PER_AREA = 3
/** What a column pushes the map content by (its width plus the gap). */
export const COLUMN_PUSH = COLUMN_W + DOCK_GAP

/** `pos` orders the modules of an area (a column top to bottom, the strip left to right); the recurrence's history card in the right column is an item with pos 0, so a module with a smaller pos sits above it. */
export type Placed = { area: Area; type: ModuleType; target: string | null; pos: number }

export const fitsArea = (type: ModuleType, area: Area) => MODULES[type].areas.includes(area)
/** The suggested area while dragging: the module's first choice (the wide timeline goes to the bottom strip). */
export const suggestedArea = (type: ModuleType): Area => MODULES[type].areas[0]
/** The shape a module's content is drawn in for an area: wide and short along the bottom, 4:3 in a column. */
export const shapeFor = (area: Area): Shape => (area === 'bottom' ? '4:2' : '4:3')
/** A recurrence module docks while a recurrence is open or nothing is open; not while an incident is. */
export const canDock = (type: ModuleType, open: 'recurrence' | 'incident' | null) => MODULES[type].about !== 'recurrence' || open !== 'incident'

/** Where a drop lands among the items already in an area: `items` are the area's items with their pos and the middle of each on screen (the pointer's axis), `pointer` is where the drop happened. It goes before the first item whose middle is past the pointer, else last. */
export const insertPos = (items: { pos: number; mid: number }[], pointer: number): number => {
  const sorted = [...items].sort((a, b) => a.pos - b.pos)
  const i = sorted.findIndex((it) => it.mid > pointer)
  if (!sorted.length) return 1
  if (i === -1) return sorted[sorted.length - 1].pos + 1
  return i === 0 ? sorted[0].pos - 1 : (sorted[i - 1].pos + sorted[i].pos) / 2
}

/** Docks a module into an area at `pos`; a module that was docked elsewhere moves, and an area holds at most MAX_PER_AREA (the oldest goes). */
export const place = (list: Placed[], area: Area, type: ModuleType, target: string | null, pos = Date.now()): Placed[] => {
  if (!fitsArea(type, area)) return list
  const next = [...list.filter((p) => p.type !== type), { area, type, target, pos }]
  const inArea = next.filter((p) => p.area === area)
  return inArea.length > MAX_PER_AREA ? next.filter((p) => p !== inArea[0]) : next
}

/** What shows: with `follow` every placed module shows the open case; without it a module shows only while the case it was placed on is open. */
export const isVisible = (p: Placed, follow: boolean, openId: string | null) => follow || p.target === openId
export const inArea = (list: Placed[], area: Area, follow: boolean, openId: string | null) => list.filter((p) => p.area === area && isVisible(p, follow, openId)).sort((a, b) => a.pos - b.pos)

/** What the map's areas show: the placed modules the open case offers. A timeline left on the map from a recurrence stays saved but hidden while an incident is open (bug, owner 2026-11-28). */
export const dockedIn = (kind: 'recurrence' | 'incident' | null, list: Placed[], area: Area, follow: boolean, openId: string | null) => (kind ? inArea(list, area, follow, openId).filter((p) => modulesFor(kind).includes(p.type)) : [])

/** How much a column pushes the map content aside: only while no recurrence is open (an open recurrence has its header across the top and the columns below it). */
export const pushOf = (list: Placed[], area: 'left' | 'right', follow: boolean, openId: string | null, recurrenceOpen: boolean) => (!recurrenceOpen && inArea(list, area, follow, openId).length ? COLUMN_PUSH : 0)

/** Modules are on for everyone (owner, 2026-11-09); /?modules=0 turns them off for a look at the page without them. */
export const MODULES_ON = typeof location === 'undefined' || new URLSearchParams(location.search).get('modules') !== '0' // back on (owner, 2026-12-03; off from 2026-12-02 unless /?modules=1)
