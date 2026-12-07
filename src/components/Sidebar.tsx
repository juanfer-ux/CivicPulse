import { modulesNeedSidebar } from '@/lib/modules'
import { activeRow, type Pick } from '@/lib/sidebarActive'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useFocusTrap, useRestoreFocus } from '@/lib/useRestoreFocus'
import { useNoSelect, useReleaseGuard } from '@/lib/useNoSelect'
import { Check, CaretDown, CaretRight, Chat, DotsThreeVertical, List, Plus, SidebarSimple, StarFour, FolderOpen, FunnelSimple, SignOut, Warning, X } from '@phosphor-icons/react'
import { gsap } from 'gsap'
import mark from '@/assets/logo-mark.svg'
import wordmark from '@/assets/logo-wordmark.svg'
import { createPortal } from 'react-dom'
import { useRailSlot } from '@/lib/railSlot'
import { LARGE } from '@/lib/breakpoints'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAuth } from '@/lib/auth'
import { GROUPS, PROBLEM_STATUS, PROBLEM_STATUSES, type Group, type ProblemStatus } from '@/lib/statusColors'
import { shortName } from '@/lib/utils'

type Chat = { id: number; title: string; created?: number; updated?: number }
/** The real recurrences and incidents the lists show (shaped by Dashboard, so this file stays free of Supabase); a click flies the map to the row (owner, 2026-11-06). */
export type SidebarRecurrence = { id: string; title: string; category?: string; address?: string; status: ProblemStatus; reference: string; locality?: string; created?: number; updated?: number }
export type SidebarIncident = { id: string; title: string; category?: string; address?: string; reference: string; locality?: string; group: Group; created?: number; updated?: number }
/** The items each conversation touched (the ids of its incidents and recurrences): the sidebar lists only these (owner, 2026-11-08). */
export type ChatItems = { title: string; ids: string[] }[]
/** What is open on the map (a click there or in this menu): its row is the highlighted one. */
export type SidebarSelection = { kind: 'recurrence' | 'incident'; id: string }
type Chats = { chats: Chat[]; activeId: number; exploring?: boolean; onPick: (id: number) => void; onNew: () => void; cases: Chat[]; onNewCase: () => void; chatItems?: ChatItems; pinnedIds?: Set<string>; ongoingIds?: string[]; recurrences?: SidebarRecurrence[]; incidents?: SidebarIncident[]; onOpenRecurrence?: (id: string) => void; onOpenIncident?: (id: string) => void; selected?: SidebarSelection | null }

/** The Recurrences list keeps the demo's three recurrences (owner, 2026-11-23: opening another one on the map used to push the yellow Monitoring row out, because the list shows the three most recently updated): the three newest of `pinnedIds`, always, plus the recurrence that is open when it is not one of them. Without `pinnedIds` the list is the three most recently updated, as before. */
export function shownRecurrences<T extends { id: string | number; updated?: number }>(items: T[], pinned: Set<string> | undefined, openId: string | null, ongoing: string[] = []): T[] {
  // Ongoing conversations (owner, 2026-11-23): a recurrence the person typed on or continued goes to row 1, most recent first, and pushes the three down; one only opened and left alone returns to its place.
  const top = ongoing.map((id) => items.find((i) => String(i.id) === id)).filter((i): i is T => !!i)
  const rest = shownRecurrencesBase(items, pinned, openId).filter((i) => !top.includes(i))
  const three = [...top, ...rest].slice(0, 3) // the list keeps three rows (owner, 2026-11-23: with an ongoing one on top the fourth goes away); the open recurrence that is not among them is the only extra
  const open = items.find((i) => openId !== null && String(i.id) === openId)
  return open && !three.includes(open) ? [...three, open] : three
}
function shownRecurrencesBase<T extends { id: string | number; updated?: number }>(items: T[], pinned: Set<string> | undefined, openId: string | null): T[] {
  const newest = (l: T[]) => [...l].sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0))
  if (!pinned || !items.some((i) => pinned.has(String(i.id)))) return newest(items).slice(0, 3)
  const base = newest(items.filter((i) => pinned.has(String(i.id)))).slice(0, 3)
  const extra = items.filter((i) => (typeof i.id !== 'string' || String(i.id) === openId) && !base.some((b) => b.id === i.id)) // the open one, and the person's own "New recurrence" rows (numeric ids)
  return [...base, ...extra]
}

/** The open incident when it is not among the three rows the collapsed Incidents list shows (ongoing ones first, then the section's sort): it is added as a fourth row (owner, 2026-11-23, the same rule as the Recurrences). */
function lastOf<T extends { id: string | number; created?: number; updated?: number }>(items: T[], view: View, ongoing: string[] = [], openId: string): string | null {
  const sorted = sortItems(items, view)
  const top = ongoing.map((id) => sorted.find((i) => String(i.id) === id)).filter((i): i is T => !!i)
  const head = [...top, ...sorted.filter((i) => !top.includes(i))].slice(0, 3)
  return head.some((i) => String(i.id) === openId) || !items.some((i) => String(i.id) === openId) ? null : openId
}

/** DEMO (owner, 2026-11-23): a list (opened by the chevron in its section title) that shows its first three rows collapsed and, expanded, draws batches of BATCH (20) rows as the end of the list scrolls into view (the data is already in memory: this only limits what is drawn). `children` gets how many rows to draw. */
const BATCH = 20
function Growing({ open, total, children }: { open: boolean; total: number; children: (limit: number) => ReactNode }) {
  const [n, setN] = useState(BATCH)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) setN(BATCH) // collapsing starts the next expansion from the first batch
  }, [open])
  useEffect(() => {
    const el = end.current
    const root = el?.closest('[data-radix-scroll-area-viewport]')
    if (!open || n >= total || !el || !root || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + BATCH), { root, rootMargin: '40px' })
    io.observe(el)
    return () => io.disconnect()
  }, [open, n, total])
  return (
    <>
      {children(open ? Math.min(n, total) : 3)}
      {open && <div ref={end} />}
    </>
  )
}

/** The items of a section in its view: one list, or grouped by status, ordered as the view says. */
function ViewList<T extends { id: string | number; created?: number; updated?: number }>({ items, view, group, order, labels, primary, row, limit, batched, flat, first, last }: { first?: string[]; last?: string | null; items: T[]; view: View; group: (t: T) => string; order: string[]; labels: Record<string, string>; primary: string; row: (t: T) => ReactNode; limit?: number; batched?: boolean; flat?: boolean }) {
  // `limit`: only that many rows show, and only those (owner, 2026-11-09: the Incidents list shows 5); the section title still counts them all.
  // `batched` (DEMO, owner 2026-11-23): By status, every group keeps its full count and draws its own rows in batches; View all draws `limit` rows, grown by the caller's infinite scroll.
  const byView = sortItems(items, view)
  const top = (first ?? []).map((id) => byView.find((i) => String(i.id) === id)).filter((i): i is T => !!i)
  const tail = last ? byView.find((i) => String(i.id) === last && !top.includes(i)) : undefined
  const sorted = first || last ? [...top, ...byView.filter((i) => !top.includes(i) && i !== tail), ...(tail ? [tail] : [])] : byView // owner, 2026-11-23: an ongoing recurrence is row 1, the one open from the map and not in the top 3 is always the last row, whatever the sort
  if (flat) return <>{sorted.map(row)}</> // collapsed: just the rows, no group titles (a closed group would hide one)
  if (limit && !batched) return <>{[...(tail ? sorted.slice(0, -1) : sorted).slice(0, limit), ...(tail ? [tail] : [])].map(row)}</> // collapsed: the latest few, no group titles
  if (view.group === 'status') return <Groups items={sorted} newest group={group} order={order} labels={labels} primary={primary} row={row} batch={batched} />
  return <>{(limit ? sorted.slice(0, limit) : sorted).map(row)}</>
}

/** A list grouped by status (owner, 2026-11-08): every group has its own title with a caret and a count; the first (Active, Pending) is open and the later ones start collapsed. Active, Monitoring, Resolved, Archived for recurrences; Pending, Reviewing, Approved, Rejected for incidents. */
/** One open group's rows, drawn BATCH at a time as the end of the group scrolls into view (DEMO, owner 2026-11-23: "load by clusters"): each group is its own cluster with its own infinite scroll; the group's title still counts all its rows. */
function GroupRows<T extends { id: string | number }>({ rows, row }: { rows: T[]; row: (t: T) => ReactNode }) {
  const [n, setN] = useState(BATCH)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = end.current
    const root = el?.closest('[data-radix-scroll-area-viewport]')
    if (n >= rows.length || !el || !root || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setN((x) => x + BATCH), { root, rootMargin: '40px' })
    io.observe(el)
    return () => io.disconnect()
  }, [n, rows.length])
  return (
    <>
      {rows.slice(0, n).map(row)}
      {n < rows.length && <div ref={end} />}
    </>
  )
}

function Groups<T extends { id: string | number }>({ items, group, order, labels, primary, row, newest, batch }: { batch?: boolean; items: T[]; group: (t: T) => string; order: string[]; labels: Record<string, string>; primary: string; row: (t: T) => ReactNode; newest: boolean }) {
  const [open, setOpen] = useState<Set<string>>(new Set([primary]))
  const toggle = (g: string) => setOpen((o) => (o.has(g) ? new Set([...o].filter((x) => x !== g)) : new Set([...o, g])))
  return (
    <>
      {order
        .map((g) => [g, items.filter((t) => group(t) === g)] as const)
        .filter(([, l]) => l.length)
        .map(([g, l]) => (
          <div key={g} className="flex flex-col gap-1">
            <Button variant="ghost" className="h-7 justify-start gap-1 px-1 text-caption-medium text-(--fg-secondary) hover:bg-(--neutral-700) aria-expanded:bg-(--neutral-600)" aria-expanded={open.has(g)} onClick={() => toggle(g)}>
              {open.has(g) ? <CaretDown weight="regular" className="size-4" aria-hidden /> : <CaretRight weight="regular" className="size-4" aria-hidden />}
              {labels[g]} · {l.length}
            </Button>
            {open.has(g) && (batch ? <GroupRows rows={newest ? l : [...l].reverse()} row={row} /> : (newest ? l : [...l].reverse()).map(row))}
          </div>
        ))}
    </>
  )
}


/** The three row types of the sidebar (Figma 2026-11-05): Recurrence (warning icon in its status color), Incident (a dot in its status color) and Investigation. */
type RecurrenceRow = { id: string | number; title: string; status: ProblemStatus; reference?: string; locality?: string; category?: string; address?: string }

/** The second line of a row (owner's Figma, 2026-11-26): the incident type in `caption-medium`, 10 px, the reference; both `fg-tertiary` since 2026-11-27. */
const SubLine = ({ category, reference }: { category?: string; reference: string }) => (
  <span className="flex min-w-0 gap-2.5">
    {category && <span className="shrink-0 text-caption-medium">{category}</span>}
    <span className="truncate">{reference}</span>
  </span>
)

/** Two-line row shared by Recurrence and Incident (Figma Sidebar Item Recurrence / Incident, 2026-11-12: 51 high, 6 left, 3 top, 8 bottom, 20 right; active = neutral-900, hover = neutral-700 (owner's Figma, 2026-11-28; 600 since 2026-11-12, 800 before), 6 px corners (4 until 2026-11-28), a 16 x 40 icon column with the 16 px icon 4 px below its top, 10 px to the text). */
function TwoLineItem({ icon, title, sub, active, tip, onClick }: { icon: ReactNode; title: string; sub: ReactNode; active?: boolean; tip: string; onClick: () => void }) {
  const row = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (active) row.current?.scrollIntoView?.({ block: 'nearest' }) // the open one is always in view, under the sticky section title (scroll-mt-10)
  }, [active])
  return (
    <Button ref={row} variant="ghost" className={`scroll-mt-10 h-[60px] rounded-md items-start justify-start gap-2.5 p-2 pr-5 focus-visible:border-(--neutral-300) ${active ? 'bg-(--neutral-900) hover:bg-(--neutral-900)' : 'hover:bg-(--neutral-700)'}`} title={tip} aria-current={active || undefined} onClick={onClick}>
      <span className={`flex h-10 w-4 shrink-0 items-start justify-center pt-0.5`}>{icon}</span>
      <span className={`flex h-11 justify-center min-w-0 flex-col text-left`}>
        <span className="flex min-w-0 flex-col gap-1">
          <span className={`truncate text-body-sm ${active ? 'text-(--fg-emphasis)' : 'text-(--fg-secondary)'}`}>{title}</span>
          <span className="flex h-5 items-center truncate text-caption text-(--fg-tertiary)"><span className="truncate">{sub}</span></span>
        </span>
      </span>
    </Button>
  )
}

/** One sidebar section (Figma Recurrences / Incidents / Investigations): a title row with its own sort button and plus, then the list. Each section sorts on its own. */
/** How a list of items is shown (owner, 2026-11-08): everything in one list or grouped by status, ordered by last update or by creation date, newest or oldest first. Starts as one list by last update. */
type View = { group: 'all' | 'status'; sort: 'updated' | 'created'; newest: boolean }
const DEFAULT_VIEW: View = { group: 'all', sort: 'updated', newest: true }
function sortItems<T extends { created?: number; updated?: number }>(items: T[], v: View): T[] {
  const key = v.sort === 'created' ? 'created' : 'updated'
  const l = [...items].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0))
  return v.newest ? l : l.reverse()
}

/** The view menu behind the funnel button: View all or By status, Last updated or Date created, newest or oldest first. */
function ViewMenu({ view, onChange, onClose, groups = true }: { view: View; onChange: (v: View) => void; onClose: () => void; groups?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // A press on the button that opened the menu is not "outside": that button's own click closes the menu (owner, 2026-11-23: the second click closed it on pointer down and the click opened it again).
    const down = (e: globalThis.PointerEvent) => !box.current?.contains(e.target as Node) && !(e.target as Element).closest?.('[aria-haspopup="menu"]') && onClose()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => (document.removeEventListener('pointerdown', down), document.removeEventListener('keydown', key))
  }, [onClose])
  const Item = ({ label, on, pick }: { label: string; on: boolean; pick: () => void }) => (
    <Button role="menuitemradio" aria-checked={on} variant="ghost" className="h-8 w-full justify-start gap-2 px-2 text-body-sm hover:bg-(--neutral-800)" onClick={pick}>
      <span className="flex size-4 items-center justify-center">{on && <Check weight="regular" className="size-4" aria-hidden />}</span>
      {label}
    </Button>
  )
  const Label = ({ children }: { children: ReactNode }) => <p className="px-2 pt-1 pb-0.5 text-caption-medium text-(--neutral-300)">{children}</p>
  return (
    <div ref={box} role="menu" aria-label="View options" className="absolute top-full right-0 z-20 mt-1 w-52 rounded-sm border border-(--neutral-500) bg-(--neutral-900) p-1 shadow-lg">
      {groups && (
        <>
          <Label>View</Label>
          <Item label="View all" on={view.group === 'all'} pick={() => onChange({ ...view, group: 'all' })} />
          <Item label="By status" on={view.group === 'status'} pick={() => onChange({ ...view, group: 'status' })} />
        </>
      )}
      <Label>Sort by</Label>
      <Item label="Last updated" on={view.sort === 'updated'} pick={() => onChange({ ...view, sort: 'updated' })} />
      <Item label="Date created" on={view.sort === 'created'} pick={() => onChange({ ...view, sort: 'created' })} />
      <Label>Order</Label>
      <Item label="Newest first" on={view.newest} pick={() => onChange({ ...view, newest: true })} />
      <Item label="Oldest first" on={!view.newest} pick={() => onChange({ ...view, newest: false })} />
    </div>
  )
}

/** One sidebar section (Figma Recurrences / Incidents / Investigations): a title row with its own view button and plus, then the list. Each section has its own view. Recurrences and Incidents (`views`) get the view menu; Investigations just flips newest and oldest. */
function Section<T>({ title, items, addLabel, onAdd, row, children, empty, views, noGroups, limit, expanded, onExpand }: { expanded?: boolean; onExpand?: (open: boolean) => void; limit?: number; title: string; items: T[]; addLabel: string; onAdd?: () => void; row?: (t: T) => ReactNode; children?: (view: View) => ReactNode; empty?: string; views?: boolean; noGroups?: boolean }) {
  const [view, setView] = useState<View>(DEFAULT_VIEW)
  const [menu, setMenu] = useState(false)
  const newest = view.newest
  // The title row sticks at the top while its section scrolls (owner, 2026-11-06) and then gets a bottom line: it sticks 1 px above the viewport (-top-px), so it is clipped (ratio < 1) only while stuck.
  const head = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  const caretClass = `size-4 ${stuck ? 'invisible group-hover/title:visible group-focus-within/title:visible' : ''}` // a stuck title shows no arrow until it is pointed at or focused (owner's Figma, 2026-11-30)
  // while its view menu is open the title row sits above the next section's sticky title, which used to paint over the menu's last rows (owner's screenshot, 2026-11-23)
  useEffect(() => {
    const el = head.current
    const root = el?.closest('[data-radix-scroll-area-viewport]')
    if (!el || !root || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setStuck(!!e.rootBounds && e.boundingClientRect.top < e.rootBounds.top), { root, threshold: [1] })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className="flex flex-col gap-2 p-1"> {/* 4 px all round and 8 between title and list, in all three sections (owner's Figma, 2026-11-30; 8 above and below before) */}
      <div ref={head} className={`group/title sticky -top-px ${menu ? 'z-30' : 'z-10'} flex h-[49px] items-center gap-2.5 bg-(--neutral-800) px-2`}> {/* 49 px high, resting and stuck (owner's Figma, 2026-11-30, latest): stuck, only the arrow goes. Figma draws no fill; the sidebar's own `neutral-800` hides the rows scrolling under it */}
        {onExpand ? (
          <button type="button" className="flex flex-1 cursor-pointer items-center gap-1 text-left text-caption-medium text-(--neutral-300) outline-none group-hover/title:text-(--neutral-200) focus-visible:text-(--neutral-200)" aria-expanded={!!expanded} aria-label={`${title}: ${expanded ? 'show less' : 'show all'}`} title={expanded ? 'Show less' : 'Show all'} onClick={() => onExpand(!expanded)}>
            {title}
            {expanded ? <CaretDown weight="regular" className={caretClass} aria-hidden /> : <CaretRight weight="regular" className={caretClass} aria-hidden />} {/* name and arrow: `neutral-300`, both `neutral-200` while the pointer is over the title row (owner's Figma, 2026-11-30); closed: an arrow to the right, open: down, like the group titles (owner, 2026-11-23) */}
          </button>
        ) : (
          <p className="flex-1 text-caption-medium text-(--neutral-300) group-hover/title:text-(--neutral-200)">{title}</p>
        )}
        {/* Figma "Actions": the view and plus buttons side by side with no gap (2 x 32 px). */}
        <div className="relative flex opacity-0 transition-opacity group-hover/title:opacity-100 focus-within:opacity-100 has-[[aria-expanded=true]]:opacity-100 [@media(hover:none)]:opacity-100"> {/* the buttons show only while the pointer is over the section title (owner, 2026-11-17); they stay while one has keyboard focus or its menu is open, and on touch screens */}
          {views ? (
            <Button size="icon" variant="ghost" className="size-8" aria-label={`${title}: view options`} aria-haspopup="menu" aria-expanded={menu} title="View options" onClick={() => setMenu((m) => !m)}>
              <FunnelSimple weight="regular" className="size-4 text-(--neutral-100)" />
            </Button>
          ) : (
            <Button size="icon" variant="ghost" className="size-8" aria-label={`${title}: ${newest ? 'newest first. Show oldest first' : 'oldest first. Show newest first'}`} title={newest ? 'Newest first' : 'Oldest first'} onClick={() => setView((v) => ({ ...v, newest: !v.newest }))}>
              <FunnelSimple weight="regular" className="size-4 text-(--neutral-100)" />
            </Button>
          )}
          <Button size="icon" variant="ghost" className="size-8" aria-label={addLabel} title={addLabel} onClick={onAdd}>
            <Plus weight="regular" className="size-4 text-(--neutral-100)" />
          </Button>
          {menu && <ViewMenu view={view} groups={!noGroups} onChange={(v) => (setView(v), setMenu(false))} onClose={() => setMenu(false)} />}
        </div>
      </div>
      <div className={`flex flex-col ${noGroups ? 'gap-0.5' : 'gap-1'}`}>{children ? children(view) : row && (newest ? items : [...items].reverse()).slice(0, limit).map(row)}{empty && !items.length && <p className="px-2 pb-1 text-caption text-(--neutral-300)">{empty}</p>}</div>
    </div>
  )
}

const WIDTH_KEY = 'sidebar-width'
const SIDEBAR_MIN = 260 // 260 (owner's Figma, 2026-11-23: the Sidebar component's minimum width; 300 before); 300 again (owner, 2026-11-17, after 320 for a day: the Figma frame is 320 wide); 320 before; 320 in the big sidebar pass of 2026-11-17 (Figma 320 wide), 300 earlier that day; min width of the expanded Sidebar (owner's Figma, 2026-11-17: 300, as drawn; 260 since 2026-11-12; it was 245 since 2026-10-30, 260, 266, 262, 240, briefly 220)
const SIDEBAR_MAX = 320 // 320 (owner, 2026-11-29); 400 since 2026-11-17 (the Figma component's max width); 380 before; 340
const SIDEBAR_DEFAULT = 300 // 300 again (owner, 2026-11-17); 320 before; 320 (Figma, 2026-11-17), 300 earlier that day; the width it opens at (owner's Figma, 2026-11-17: 300; 260 since 2026-11-12; it was 300, 245 and 284 before)
const clampWidth = (n: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, n))
/** The sidebar follows the window (owner, 2026-11-23): 15 % of its width, kept between the minimum and the maximum (270 px at 1,800, 320 px from about 2,130). A drag sets it by hand until the window changes again. */
export const widthFor = (viewportW: number) => clampWidth(Math.round(viewportW * 0.15))
const readWidth = () => {
  try {
    const v = Number(localStorage.getItem(WIDTH_KEY))
    return v ? clampWidth(v) : SIDEBAR_DEFAULT
  } catch {
    return SIDEBAR_DEFAULT
  }
}

/** Drag handle on the right edge of the expanded desktop sidebar, like the agent panel's (260 to 320 px, double-click resets to 300). */
function SidebarResizer({ width, onChange }: { width: number; onChange: (px: number) => void }) {
  const [dragging, setDragging] = useState(false)
  useNoSelect(dragging)
  const active = useRef(false)
  const stop = () => {
    active.current = false
    setDragging(false)
  }
  useReleaseGuard(dragging, stop)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault() // no text selection from the drag
    e.currentTarget.setPointerCapture(e.pointerId)
    active.current = true
    setDragging(true)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!active.current) return
    if (e.buttons === 0) return stop() // the button is up but no pointerup arrived: the drag is over
    onChange(e.clientX - e.currentTarget.parentElement!.getBoundingClientRect().left)
  }
  const key = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') onChange(width - 16)
    else if (e.key === 'ArrowRight') onChange(width + 16)
    else if (e.key === 'Home') onChange(SIDEBAR_MIN)
    else if (e.key === 'End') onChange(SIDEBAR_MAX)
    else return
    e.preventDefault()
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the menu"
      aria-valuenow={Math.round(width)}
      aria-valuemin={SIDEBAR_MIN}
      aria-valuemax={SIDEBAR_MAX}
      tabIndex={0}
      title="Drag to resize, double-click to reset"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={key}
      onDoubleClick={() => onChange(SIDEBAR_DEFAULT)}
      className="group absolute top-0 right-0 bottom-0 z-30 w-3 translate-x-1/2 cursor-col-resize touch-none select-none outline-none"
    >
      <div className={`mx-auto h-full w-0.5 transition-colors group-hover:bg-ai-border group-focus-visible:bg-ai-border ${dragging ? 'bg-ai-border' : 'bg-transparent'}`} />
    </div>
  )
}

const COLLAPSED_W = 0 // collapsed, the sidebar disappears (owner, 2026-11-17): the agent panel's header shows the logo and the expand button instead; it was a 60 px rail (56 and 64 before)
/** The sidebar always starts collapsed (owner, 2026-11-30; it started expanded from 2026-11-19, collapsed from 2026-11-16, and before that followed the width or what was saved in this browser). Dropping under 1,800 px while open collapses it, and growing back to 1,800 px or more opens it again (owner, 2026-11-23), but only if the resize collapsed it; the toggle stays the person's own choice. */
const NARROW = `(max-width: ${LARGE - 0.02}px)`

/** The logo. The expand button is not here any more: collapsed, it is in the agent panel's title row, left of "Explore" (owner, 2026-11-17; before, the logo mark swapped for it on hover). */
function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={`flex items-center gap-[11.03px] ${collapsed ? '' : 'px-[7.53px]'}`}> {/* Figma Sidebar > Logo (owner, 2026-11-30): expanded, a 32 px mark and the 130.76 x 9.93 wordmark, 11.03 px apart, 7.53 px at the sides (34, 138.93 x 10.55, 11.72 and 8 before); collapsed, the 40 px mark */}
      <img src={mark} alt="" width={collapsed ? 40 : 32} height={collapsed ? 40 : 32} className="shrink-0" />
      {!collapsed && <img src={wordmark} alt="Civic Pulse" width={130.76} height={9.93} className="shrink-0" />}
    </div>
  )
}

/** The menu behind the hamburger in the account row (Figma 2026-10-29): Sign out. `side` = where the popover opens. */
function AccountMenu({ onSignOut, side, avatar }: { onSignOut: () => void; side: 'above' | 'right'; avatar?: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open])
  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      {avatar ? (
        // Collapsed sidebar (owner, 2026-10-30): the profile itself is the button, (the small chevron badge on its top right is gone: owner's Figma, 2026-11-17) so it reads as a menu (the badge sticks out 8 px past the avatar's right edge, 4 px above it: owner's Figma, 2026-11-16). No extra height: the area stays as tall as the expanded one.
        <button type="button" aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="group relative cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {avatar}
        </button>
      ) : (
        <Button variant="ghost" size="icon" className="-mx-1.5" /* the 20 px icon sits where Figma has it; the button keeps its hit area */ aria-label="Account menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <DotsThreeVertical className={`size-5 ${side === 'above' ? 'text-(--white)' : ''}`} />
        </Button>
      )}
      {open && (
        <div role="menu" className={`absolute z-40 w-48 rounded-sm border bg-popover p-1 ${side === 'above' ? 'right-0 bottom-full mb-2' : 'bottom-0 left-full ml-3'}`}>
          <Button role="menuitem" variant="ghost" className="h-8 w-full justify-start gap-2 px-3 hover:bg-sidebar" onClick={onSignOut}>
            <SignOut className="size-5 shrink-0" /> Sign out
          </Button>
          {/* The map credit (required by OpenStreetMap and CARTO) moved here from the map's corner on desktop (owner, 2026-11-09). */}
          <p className="border-t px-3 pt-2 pb-1 text-meta text-muted-foreground">
            Map data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors, © <a className="underline" href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>. Car model “<a className="underline" href="https://sketchfab.com/3d-models/2022-honda-hr-v-ehev-e9128a46adc34e5e995ab7e8ad36339c" target="_blank" rel="noreferrer">2022 Honda HR-V e:Hev</a>” by tonielpro520 on Sketchfab, <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, simplified for the map.
          </p>
        </div>
      )}
    </div>
  )
}

/** Phone top bar brand (Figma Mobile Top Bar): 29 px ring mark and the 118.5 x 9 wordmark, centered. */
function MobileBrand() {
  return (
    <div className="flex items-center gap-2">
      <img src={mark} alt="" width={29} height={29} className="shrink-0" />
      <img src={wordmark} alt="Civic Pulse" width={118.5} height={9} className="shrink-0" />
    </div>
  )
}

/** The menu itself, as in Figma Sidebar (2026-10-29): a 70 px header with the logo and the collapse button, the Investigations and Cases groups, and at the bottom the account row. Used by the desktop column and the phone slide-out. */
function Menu_({ collapsed, chats, activeId, exploring, onPick, onNew, cases, onNewCase, recurrences: real = [], incidents = [], chatItems = [], pinnedIds, ongoingIds, onOpenRecurrence, onOpenIncident, selected, onToggle, onRowOpen, floating }: Chats & { floating?: boolean /* shown over the panel while the logo is pointed at */; collapsed: boolean; onToggle?: () => void; onRowOpen?: (isCase: boolean) => void }) {
  const { profile, session, signOut } = useAuth()
  const name = shortName(profile?.full_name) || 'Signed in'
  const email = session?.user?.email
  const selKey = selected ? selected.kind + selected.id : ''
  const [local, setLocal] = useState<(Pick & { sel: string }) | null>(null) // the row last clicked (Explore, an investigation, the local "New recurrence" row) and which recurrence or incident was open then: it stays the active row until a different one is opened, even while the old one is still open on the map
  const act = activeRow({ selected, pick: local && local.sel === selKey ? local : null, exploring: !!exploring, activeId })
  const noCase = <A extends unknown[]>(f?: (...a: A) => void) => (...a: A) => { setLocal(null); f?.(...a) }
  const pickRow = <A extends unknown[]>(p: Pick, f?: (...a: A) => void) => (...a: A) => { setLocal({ ...p, sel: selKey }); f?.(...a) }
  const [incOpen, setIncOpen] = useState(false) // the Incidents chevron (DEMO)
  const [query, setQuery] = useState('')
  const hit = (t: string) => t.toLowerCase().includes(query.trim().toLowerCase())
  // Only what a conversation touched is listed (owner, 2026-11-08); the map still shows everything. A recurrence in `ongoingIds` (typed on, or the demo's row 1) is listed even if no conversation touched it.
  const convs = chatItems
  const tags = new Map<string, string[]>()
  convs.forEach((c) => c.ids.forEach((id) => tags.set(id, [...(tags.get(id) ?? []), c.title])))
  const recurrences: RecurrenceRow[] = [...cases.map((c): RecurrenceRow => ({ id: c.id, title: c.title, status: 'active' })), ...real.filter((r) => tags.has(r.id) || ongoingIds?.includes(r.id))].filter((c) => hit(c.title) || hit(c.address ?? '') || hit(c.reference ?? ''))
  const allRecurrences: RecurrenceRow[] = [...cases.map((c): RecurrenceRow => ({ id: c.id, title: c.title, status: 'active' })), ...real].filter((c) => hit(c.title) || hit(c.address ?? '') || hit(c.reference ?? '')) // DEMO (owner, 2026-11-23): every recurrence, like the incidents
  const [recOpen, setRecOpen] = useState(false) // the Recurrences chevron (DEMO)
  const incidentRows = incidents.filter((i) => hit(i.title) || hit(i.address ?? '') || hit(i.reference)) // DEMO (owner, 2026-11-23): every incident, drawn 3 at a time collapsed and in batches of 30 when expanded; it was only the ones a conversation touched
  const investigations = chats.map((c) => ({ key: c.id, title: c.title, id: c.id, created: c.created, updated: c.updated })).filter((c) => hit(c.title)) // sorted by the section's own view (newest first by default)
  const [invOpen, setInvOpen] = useState(false) // the Investigations chevron
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex min-h-0 flex-col">
        <div className={`flex shrink-0 items-center desk:rounded-tl-lg ${collapsed ? 'h-13 justify-center bg-(--neutral-900)' : 'h-13 justify-between bg-(--neutral-800) px-2.5'}`}> {/* Figma Brand header (owner, 2026-12-05): 52 px high, expanded and collapsed, level with the app header (56 until then; 60 and 70 before) */}
          <Brand collapsed={collapsed} />
          {!collapsed && onToggle && (
            <Button variant="ghost" className="h-11 w-10 gap-2 px-2 justify-center text-(--neutral-100)" aria-label={floating ? 'Keep menu open' : 'Collapse menu'} title={floating ? 'Keep menu open' : 'Collapse menu'} onClick={onToggle}>
              <SidebarSimple weight="regular" className={`size-5 shrink-0 ${floating ? '-scale-x-100' : ''}`} />
            </Button>
          )}
        </div>
        {!collapsed && (
          <>
            {/* Figma (owner, 2026-11-30): one block, 8 px above and below and 8 from the sidebar's edges, with a 1 px `neutral-600` line under it: the search (10 px above and below, 6 at the sides), 16 px, then the menu rows, 4 px in and 2 px apart, each 44 high with 6 px at its sides (5 plus the button's 1 px clear border) and 6 px between icon and name. */}
            <div className="mx-2 flex shrink-0 flex-col gap-4 border-b border-(--neutral-600) py-2">
                <div className="px-1.5 py-2.5"><div className="relative"> {/* the browser's own clear button is hidden: the × is the Phosphor X (owner, 2026-11-24: only Phosphor icons) */}
                  <Input type="search" aria-label="Search the menu" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} className="h-11 border-[0.5px] bg-(--neutral-700) border-(--neutral-400) pr-9 text-body-sm [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none" />
                  {query && (
                    <Button variant="ghost" size="icon" aria-label="Clear search" className="absolute top-2 right-1 size-7" onClick={() => setQuery('')}>
                      <X weight="regular" className="size-4 text-(--neutral-200)" aria-hidden />
                    </Button>
                  )}
                </div></div>
                <div className="flex flex-col gap-0.5 px-1">
                {/* Explore takes you to the agent's landing (owner, 2026-11-05): a fresh empty investigation, and the map clears the last answer. An empty one already open is reused, so clicking it twice adds nothing. */}
                <Button variant="ghost" aria-current={act.kind === 'explore' ? 'page' : undefined} className={`h-11 w-full rounded-md justify-start gap-1.5 px-[5px] text-body-sm-medium text-(--fg-primary) ${act.kind === 'explore' ? 'bg-(--neutral-900) hover:bg-(--neutral-900)' : 'hover:bg-(--neutral-600)'}`} onClick={pickRow({ kind: 'explore' }, onNew)}>
                  <span className="grid size-6 shrink-0 place-items-center" aria-hidden><StarFour weight="regular" className="size-5 text-(--neutral-200)" /></span>
                  New investigation
                </Button>
                {/* Cases (owner's Figma, 2026-11-30): where the case reports of recurrences will live; nowhere to go yet, so it does nothing and says so. Open folder icon (owner's choice). Both rows' icons are 20 px (owner, 2026-11-30; the star was 18.3). */}
                <Button variant="ghost" aria-disabled="true" title="Cases: not built yet" className="h-11 w-full cursor-default rounded-md justify-start gap-1.5 px-[5px] text-body-sm-medium text-(--fg-primary) hover:bg-transparent">
                  <span className="grid size-6 shrink-0 place-items-center" aria-hidden><FolderOpen weight="regular" className="size-5 text-(--neutral-200)" /></span>
                  Cases
                </Button>
                </div>
            </div>
            <ScrollArea className="min-h-0 flex-1" viewportClassName="[&>div]:!block">
              <div className="flex flex-col gap-3 px-2 pt-1.5"> {/* Figma: 8 px at both sides, 6 px under the search block's line (2026-11-30), 12 px between sections */}
                <Section title="Recurrences" expanded={recOpen} onExpand={setRecOpen} items={allRecurrences} addLabel="New recurrence" onAdd={onNewCase} views empty="Nothing here yet. Ask the agent, or open a marker on the map.">
                  {(view) => (
                    <Growing open={recOpen} total={allRecurrences.length}>{(limit) => (
                    <ViewList items={recOpen ? allRecurrences : shownRecurrences(recurrences, pinnedIds, selected?.kind === 'recurrence' ? selected.id : null, ongoingIds)} first={recOpen ? undefined : ongoingIds} last={recOpen || selected?.kind !== 'recurrence' || ongoingIds?.includes(selected.id) || shownRecurrences(recurrences, pinnedIds, null, ongoingIds).some((i) => String(i.id) === selected.id) ? null : selected.id} limit={recOpen ? limit : undefined} flat={!recOpen} batched={recOpen && view.group === 'status'} view={view} group={(c) => c.status} order={PROBLEM_STATUSES} primary="active" labels={Object.fromEntries(PROBLEM_STATUSES.map((st) => [st, PROBLEM_STATUS[st].label]))} row={(c) => (
                      <TwoLineItem key={c.id} active={act.kind === 'case' ? c.id === act.id : act.kind === 'recurrence' && c.id === act.id} tip={`${c.address ?? c.title} (${PROBLEM_STATUS[c.status].label})`} onClick={() => (typeof c.id === 'string' ? noCase(onOpenRecurrence)(c.id) : setLocal({ kind: 'case', id: c.id, sel: selKey }), onRowOpen?.(typeof c.id === 'string'))} title={c.address ?? c.title} /* the first line is the address only; the type is on the second line (owner, 2026-11-26) */
                        icon={<Warning weight="fill" className="fill-stroke fill-stroke-out mt-0.5 size-4" style={{ color: `var(${PROBLEM_STATUS[c.status].token})` }} aria-hidden />}
                        sub={c.reference ? <SubLine category={c.category} reference={c.reference} /> : 'Not linked to a recurrence yet'} />
                    )} />
                    )}</Growing>
                  )}
                </Section>
                <Section title="Incidents" expanded={incOpen} onExpand={setIncOpen} items={incidentRows} addLabel="New incident" views empty="Nothing here yet. Incidents an answer points to, or that you open, appear here.">
                  {(view) => (
                    <Growing open={incOpen} total={incidentRows.length}>{(limit) => (
                    <ViewList items={incidentRows} first={incOpen ? undefined : ongoingIds} last={incOpen || selected?.kind !== 'incident' ? null : lastOf(incidentRows, view, ongoingIds, selected.id)} limit={limit} batched={incOpen && view.group === 'status'} view={view} group={(i) => i.group} order={Object.keys(GROUPS)} primary="pending" labels={Object.fromEntries(Object.entries(GROUPS).map(([g, v]) => [g, v.label]))} row={(i) => (
                      <TwoLineItem key={i.id} active={act.kind === 'incident' && act.id === i.id} tip={`${i.address ?? i.title} (${GROUPS[i.group].label})`} onClick={() => (noCase(onOpenIncident)(i.id), onRowOpen?.(true))} title={i.address ?? i.title} icon={<span className="grid size-4 place-items-center" aria-hidden><span className="size-2 rounded-full" style={{ background: `var(${GROUPS[i.group].swatch})` }} /></span>} sub={<SubLine category={i.category} reference={i.reference} />} />
                    )} />
                    )}</Growing>
                  )}
                </Section>
                <Section title="Investigations" expanded={invOpen} onExpand={setInvOpen} items={investigations} addLabel="New investigation" onAdd={onNew} views noGroups>
                  {(view) => (
                    <Growing open={invOpen} total={investigations.length}>{(limit) => (
                    <ViewList items={investigations} limit={invOpen ? limit : 3} view={{ ...view, group: 'all' }} group={() => ''} order={[]} labels={{}} primary="" row={(c) => (
                  <Button key={c.key} variant="ghost" className={`h-9 rounded-md items-center justify-start gap-2.5 py-2 pr-5 pl-2 focus-visible:border-(--neutral-300) text-body-sm ${act.kind === 'chat' && c.id === act.id ? 'bg-(--neutral-900) hover:bg-(--neutral-900)' : 'hover:bg-(--neutral-600)'}`} aria-current={act.kind === 'chat' && c.id === act.id ? 'true' : undefined} onClick={() => (pickRow({ kind: 'chat', id: c.id }, onPick)(c.id), onRowOpen?.(false))}>
                    <Chat weight="regular" className={`size-4 shrink-0 ${act.kind === 'chat' && c.id === act.id ? 'text-(--neutral-200)' : 'text-(--neutral-300)'}`} aria-hidden />
                    <span className={`truncate ${act.kind === 'chat' && c.id === act.id ? 'text-(--fg-emphasis)' : 'text-(--fg-secondary)'}`}>{c.title}</span>
                  </Button>
                )} />
                    )}</Growing>
                  )}
                </Section>
              </div>
            </ScrollArea>
          </>
        )}
      </div>
      <div className={`flex shrink-0 flex-col py-8 ${collapsed ? 'items-center justify-center' : ''}`}> {/* Figma User (owner, 2026-11-27): 20 px above and below, 12 at the left and 16 at the right (12 until 2026-11-28), 102 px high (32 px above and below) and no line on top since 2026-11-30 */}
        {collapsed ? (
          <>
            <AccountMenu onSignOut={signOut} side="right" avatar={<Avatar name={profile?.full_name || 'Signed in'} title={name} />} />
          </>
        ) : (
          <div className="flex items-center gap-6 px-4"> {/* 16 px at the sides, 24 px between the account details and the menu icon; the details have 6 px at their sides and 12 px between the avatar and the name (owner's Figma, 2026-11-30) */}
            <div className="flex min-w-0 flex-1 items-center gap-3 px-1.5">
              <Avatar name={profile?.full_name || 'Signed in'} /> {/* the default one, 32 px; the name (`label`, `fg-secondary`) and the email 2 px under it (`fg-tertiary`), owner's Figma, 2026-11-30 */}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="truncate text-label text-(--fg-secondary)">{name}</p>
                {email && <p className="truncate text-caption-sm-medium tracking-[0.03em] text-(--fg-tertiary)">{email}</p>} {/* no text style in Figma: Medium 11 / 16, spacing 3 % */}
              </div>
            </div>
            <AccountMenu onSignOut={signOut} side="above" />
          </div>
        )}
      </div>
    </div>
  )
}

export function Sidebar(props: Chats & { initialCollapsed?: boolean }) { // initialCollapsed only lets the tests choose
  const [collapsed, setCollapsed] = useState(props.initialCollapsed ?? true)
  const [open, setOpen] = useState(false)

  // Peek (owner, 2026-11-30): pointing at the collapsed logo shows the whole sidebar over the agent panel, without moving anything, always 300 px wide (owner, the same day; it had the window's width, 260 to 320); leaving it puts it away. `floating` stays on until it has slid out.
  const [peek, setPeek] = useState(false)
  const [floating, setFloating] = useState(false)
  const leaving = useRef<number | undefined>(undefined)
  const stay = () => window.clearTimeout(leaving.current)
  const show = () => (stay(), setFloating(true), setPeek(true))
  const hideSoon = () => (stay(), (leaving.current = window.setTimeout(() => setPeek(false), 200))) // long enough to get from the logo onto the sidebar sliding over it
  const drop = () => (stay(), setPeek(false), setFloating(false)) // it stops floating at once: pinned open
  useEffect(() => () => window.clearTimeout(leaving.current), [])
  useEffect(() => {
    if (!peek) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPeek(false)
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [peek])
  const shown = collapsed && !peek ? COLLAPSED_W : null // null: the menu's width, `menuW`

  // Resizing the window (owner, 2026-11-23): dropping under 1,800 px collapses an open sidebar, and growing back to 1,800 px or more opens it again at its own width, but only if the resize collapsed it; one the person collapsed (or expanded) themselves stays as they left it.
  const live = useRef({ collapsed })
  live.current = { collapsed }
  const auto = useRef(false)
  useEffect(() => {
    const mq = window.matchMedia?.(NARROW) // jsdom (the tests) has no matchMedia
    if (!mq) return
    const on = (e: MediaQueryListEvent) => {
      if (e.matches) {
        if (!live.current.collapsed) (auto.current = true, setCollapsed(true))
      } else if (auto.current) {
        auto.current = false
        setCollapsed(false)
      }
    }
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open])

  const [width, setWidth] = useState(readWidth)
  useEffect(() => {
    const on = () => setWidth(widthFor(window.innerWidth))
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const menuW = collapsed && floating ? SIDEBAR_DEFAULT : width // over the panel it is 300; docked it has its own width
  const aside = useRef<HTMLElement>(null)
  const shownWidth = useRef(-1) // the width on the last render: where a collapse or expand starts from (a drag changes it without animating)
  // Collapse and expand: a GSAP tween of the width, 0.32 s (owner, 2026-11-08: a little slower than the 0.2 s before), the same opening and closing; the content is clipped while it runs.
  useLayoutEffect(() => {
    const el = aside.current
    const to = shown ?? menuW
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches // jsdom (the tests) has no matchMedia
    if (still && !peek) setFloating(false)
    if (el && shownWidth.current >= 0 && shownWidth.current !== to && !still) {
      // The window can change the width while this runs (a resize reopens the sidebar and keeps going): the tween writes over React's width, so it ends on the width of that moment, not the one it started toward, or the menu is left clipped with its collapse button out of sight.
      gsap.fromTo(el, { width: shownWidth.current, overflow: 'hidden' }, { width: to, duration: 0.32, ease: 'power2.out', overwrite: true, clearProps: 'overflow', onComplete: () => { el.style.width = `${shownWidth.current}px`; if (shownWidth.current === COLLAPSED_W) setFloating(false) } })
    }
  }, [collapsed, peek]) // eslint-disable-line react-hooks/exhaustive-deps -- only the toggle and the peek animate, not a drag of the width
  useLayoutEffect(() => {
    shownWidth.current = shown ?? menuW
  })
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-sidebar-collapsed', collapsed) // the agent panel's rail shows only while this is set
    document.documentElement.style.setProperty('--sidebar-now', `${collapsed ? 0 : width}px`) // read by App: the agent panel's maximum leaves the map half the viewport
    window.dispatchEvent(new Event('sidebar-now'))
  }, [collapsed, width])
  // At any width (owner, 2026-11-23; before, 1,600 px or below with the agent panel open): opening the filters collapses an expanded sidebar, and closing them (or applying) brings it back as it was, only if the filters collapsed it.
  // The AI modules do the same where the screen is short of room for them (owner, 2026-11-28); it comes back when neither asks.
  const stepped = useRef(false)
  const asking = useRef(new Set<string>())
  const wide = useRef(width)
  wide.current = width
  useEffect(() => {
    const step = (who: string, open: boolean) => {
      if (open) asking.current.add(who)
      else asking.current.delete(who)
      if (open && !live.current.collapsed) {
        stepped.current = true
        setCollapsed(true)
      } else if (!asking.current.size && stepped.current) {
        stepped.current = false
        setCollapsed(false) // the width is kept, so it comes back to its own size
      }
    }
    const filters = (e: Event) => step('filters', (e as CustomEvent<boolean>).detail)
    const modules = (e: Event) => step('modules', (e as CustomEvent<boolean>).detail && modulesNeedSidebar(window.innerWidth, wide.current))
    window.addEventListener('filters-open', filters)
    window.addEventListener('modules-open', modules)
    const clear = (e: Event) => step('clear', (e as CustomEvent<boolean>).detail) // the map cleared for the cause and solutions steps (owner, 2026-11-29)
    window.addEventListener('map-clear', clear)
    return () => (window.removeEventListener('filters-open', filters), window.removeEventListener('modules-open', modules), window.removeEventListener('map-clear', clear))
  }, [])
  useEffect(() => {
    const expand = () => ((auto.current = false), (byRow.current = false), drop(), setCollapsed(false)) // it opens at the width it had (owner, 2026-11-26; before, always at the minimum)
    window.addEventListener('sidebar-expand', expand) // sent by the expand button in the agent panel's title row
    return () => window.removeEventListener('sidebar-expand', expand)
  }, [])
  const changeWidth = (px: number) => {
    const w = clampWidth(px)
    setWidth(w)
    try {
      localStorage.setItem(WIDTH_KEY, String(w))
    } catch {
      /* works without storage */
    }
  }

  const toggle = () => {
    auto.current = false // a choice of the person's, so a later resize leaves it alone
    byRow.current = false // and closing the case does too
    if (collapsed && floating) setWidth(SIDEBAR_DEFAULT) // pinned from over the panel, it stays the 300 the person is looking at
    drop()
    setCollapsed(!collapsed) // otherwise the width is kept, so expanding opens it as it was (owner, 2026-11-26; before, always at the minimum)
  }
  // Opening a recurrence, an incident or an investigation from its list collapses the sidebar, at every size (owner, 2026-11-30). Neither a resize nor closing the filters brings it back; closing that recurrence or incident does, if it was open (`byRow`, owner 2026-11-30).
  const byRow = useRef(false)
  const collapseForRow = (isCase: boolean) => {
    byRow.current = isCase && (!live.current.collapsed || byRow.current) // from the peek, a sidebar that was open before the first row still comes back
    stay()
    setPeek(false)
    auto.current = false
    stepped.current = false
    setCollapsed(true)
  }
  const caseOpen = !!props.selected
  const wasOpen = useRef(caseOpen)
  useEffect(() => {
    const closed = wasOpen.current && !caseOpen
    wasOpen.current = caseOpen
    if (!closed || !byRow.current) return
    byRow.current = false
    if (asking.current.size) stepped.current = true // the filters or modules still need the room: they bring it back when they close
    else setCollapsed(false)
  }, [caseOpen])
  // On phones the menu closes after a choice.
  const phone: Chats = { ...props, onPick: (id) => (props.onPick(id), setOpen(false)), onNew: () => (props.onNew(), setOpen(false)), onNewCase: () => (props.onNewCase(), setOpen(false)), onOpenRecurrence: (id) => (props.onOpenRecurrence?.(id), setOpen(false)), onOpenIncident: (id) => (props.onOpenIncident?.(id), setOpen(false)) }

  const railSlot = useRailSlot()
  // The collapsed sidebar is its logo box in the agent panel's header row (owner's Figma, 2026-11-20; a 70 px rail down the panel before): the logo expands the sidebar.
  const rail =
    collapsed && railSlot
      ? createPortal(
          <Button variant="ghost" className="group h-full w-[209px] justify-start gap-[11.03px] rounded-none border-0 bg-(--black-extreme) px-[17.53px] hover:bg-(--black-extreme)" aria-label="Expand menu" title="Expand menu" onClick={toggle} onPointerEnter={(e) => e.pointerType === 'mouse' && show()} onPointerLeave={hideSoon}> {/* Figma Header's logo box (owner, 2026-11-30): 56 x 56, `black` (`neutral-800` for part of that day), the 32 px mark; the only line is the header row's own, under it. Before: 70 x 68, 40 px mark, lines at the right and under it. */}
            <span className="grid size-8 shrink-0 place-items-center"> {/* the mark (32 px) swaps for the expand icon on hover; the wordmark stays (Figma Header > Logo, 209 x 52, owner's Figma V3, 2026-12-07) */}
              <img src={mark} alt="" width={32} height={32} className="group-hover:hidden group-focus-visible:hidden" />
              <SidebarSimple weight="regular" className="hidden size-5 -scale-x-100 group-hover:block group-focus-visible:block" aria-hidden />
            </span>
            <img src={wordmark} alt="Civic Pulse" width={130.76} height={9.93} className="shrink-0" />
          </Button>,
          railSlot,
        )
      : null
  return (
    <>
      {rail}
      {/* Desktop: a column on the left; collapsed, it is 0 wide and its rail is inside the agent panel. */}
      <aside ref={aside} style={{ width: shown ?? menuW }} inert={shown !== null} onPointerEnter={collapsed ? stay : undefined} onPointerLeave={collapsed ? hideSoon : undefined} className={`z-40 hidden shrink-0 overflow-hidden desk:block bg-(--neutral-800) ${collapsed && floating ? 'fixed inset-y-0 left-0 z-50 shadow-2xl' : 'relative'} ${shown !== null && !floating ? '' : 'border-r-[0.5px] border-r-(--neutral-500)'}`}> {/* Figma Sidebar (owner, 2026-11-25): a 0.5 px `neutral-500` line at its right edge (`neutral-400` for a few minutes); none while collapsed (width 0) */}
        {!collapsed && <SidebarResizer width={width} onChange={changeWidth} />}
        <div className="h-full" style={{ width: menuW }}> {/* the menu stays mounted at its own width and the aside clips it, so collapsing and expanding are the same slide, one the reverse of the other (owner, 2026-11-17); a collapsed one is inert */}
          <Menu_ {...props} collapsed={false} floating={collapsed} onToggle={toggle} onRowOpen={collapseForRow} />
        </div>
      </aside>

      {/* Phones: slim top bar with a menu button, and the menu slides in from the left. */}
      <header className="fixed inset-x-0 top-0 z-20 flex h-[49px] items-center justify-between border-b bg-sidebar px-3 desk:hidden">
        <Button size="icon" variant="ghost" aria-label="Open menu" onClick={() => setOpen(true)}>
          <List className="size-5" />
        </Button>
        <MobileBrand />
        <span className="size-(--control-icon)" aria-hidden /> {/* Figma keeps an invisible second button so the logo stays centered. */}
      </header>
      {open && <MobileMenu phone={phone} onClose={() => setOpen(false)} />}
    </>
  )
}

/** The slide-in mobile menu: a true modal overlay (it has a backdrop), so it gets the full dialog treatment. */
function MobileMenu({ phone, onClose }: { phone: Chats; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null)
  useRestoreFocus(panel)
  useFocusTrap(panel)
  return (
    <div className="fixed inset-0 z-40 desk:hidden">
      <button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <aside ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Menu" className="relative h-full w-64 border-r bg-card outline-none">
        <Button size="icon" variant="ghost" className="absolute right-2 top-2" aria-label="Close menu" onClick={onClose}>
          <X className="size-5" />
        </Button>
        <Menu_ {...phone} collapsed={false} />
      </aside>
    </div>
  )
}
