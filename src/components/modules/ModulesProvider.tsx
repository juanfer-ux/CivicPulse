import { createContext, useCallback, useContext, useMemo, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { DragGhost } from '@/components/DragGhost'
import { followHeader, type Ghost } from '@/lib/dragGhost'
import type { TimelineView } from '@/lib/timelineViews'
import { MODULES, MODULES_ON, canDock, insertPos, place, type Area, type ModuleType, type Placed } from '@/lib/modules'

/**
 * The modules' shared state (decision 0049, behind /?modules=1): what is docked where, the follow / stay option, the drag in progress and the case that is open. Modules live in the right sidebar and can be dragged out to the left or the bottom of the map; the dock (in Dashboard) shows the zones and takes the drop. Nothing is stored (prototype, owner 2026-11-30): a refresh, or another conversation, starts with no module added or docked. Safe to use without the provider (tests): everything is off.
 */
type Drag = { type: ModuleType; x: number; y: number }
type Open = { id: string | null; kind: 'recurrence' | 'incident' | null }
type Ctx = {
  on: boolean
  placed: Placed[]
  follow: boolean
  /** Modules the person added to their AI modules from an answer: not offered again. */
  saved: ModuleType[]
  save: (type: ModuleType, fromY?: number, view?: TimelineView) => void
  /** The timeline view that was added (the answer's chart): the module draws that one. */
  timelineView: TimelineView
  /** Where the Add button was (its centre, in the viewport's y) when the last module was added: the neon line to the AI modules button starts level with it. */
  addedY: number | null
  /** The AI modules sidebar shows, beside History (which moves left). */
  sidebarOpen: boolean
  toggleSidebar: () => void
  rightHidden: boolean // the whole right sidebar (History and the AI modules) is collapsed by the button beside the X (owner, 2026-12-04)
  setRightHidden: (v: boolean | ((v: boolean) => boolean)) => void
  drag: Drag | null
  open: Open
  setOpen: (o: Open) => void
  message: string
  /** The element in the right column where the recurrence's history card is shown (it shrinks when modules dock below it). */
  rightSlot: HTMLElement | null
  setRightSlot: (el: HTMLElement | null) => void
  startDrag: (type: ModuleType) => (e: ReactPointerEvent) => void
  dockAt: (area: Area | null | undefined, type: ModuleType, pos?: number) => void
  remove: (p: Placed) => void
}
const OFF: Ctx = { on: false, saved: [], save: () => {}, timelineView: 'vehicles', addedY: null, placed: [], follow: true, sidebarOpen: false, toggleSidebar: () => {}, rightHidden: false, setRightHidden: () => {}, drag: null, open: { id: null, kind: null }, setOpen: () => {}, message: '', rightSlot: null, setRightSlot: () => {}, startDrag: () => () => {}, dockAt: () => {}, remove: () => {} }
const ModulesContext = createContext<Ctx>(OFF)
export const useModules = () => useContext(ModulesContext)

/** Where a drop lands in an area: among the items already there (each carries data-pos; the module being moved does not count), by the pointer's position along the area (x for the bottom strip, y for a column). */
function dropPos(area: Area, type: ModuleType, x: number, y: number) {
  const box = document.querySelector(`[data-col="${area}"]`)
  const items = [...(box?.querySelectorAll(':scope > [data-pos]') ?? [])].filter((el) => (el as HTMLElement).dataset.type !== type).map((el) => {
    const r = el.getBoundingClientRect()
    return { pos: Number((el as HTMLElement).dataset.pos), mid: area === 'bottom' ? r.left + r.width / 2 : r.top + r.height / 2 }
  })
  return insertPos(items, area === 'bottom' ? x : y)
}

export function ModulesProvider({ conversation, children }: { conversation: number; children: ReactNode }) {
  const [placed, setPlaced] = useState<Placed[]>([])
  const [saved, setSaved] = useState<ModuleType[]>([])
  const [addedY, setAddedY] = useState<number | null>(null)
  const [timelineView, setTimelineView] = useState<TimelineView>('vehicles')
  const save = useCallback((type: ModuleType, fromY?: number, view?: TimelineView) => { setAddedY(fromY ?? null); if (view) setTimelineView(view); setSaved((l) => (l.includes(type) ? l : [...l, type])); setPlaced((l) => l.filter((x) => x.type !== type)) }, []) // its home is the AI modules window
  const follow = true // the docked modules follow the open case (the "stay with each case" choice left with the Modules menu, 2026-11-29)
  const [sidebarOpen, setSidebarOpen] = useState(false) // the AI modules sidebar is hidden until its button asks for it (owner, 2026-11-28)
  const [rightHidden, setRightHidden] = useState(false)
  const toggleSidebar = useCallback(() => setSidebarOpen((v) => !v), [])
  const [drag, setDrag] = useState<Drag | null>(null)
  const [ghost, setGhost] = useState<Ghost | null>(null)
  const [open, setOpenState] = useState<Open>({ id: null, kind: null })
  const setOpen = useCallback((o: Open) => { setOpenState(o); if (o.id === null) setSidebarOpen(false) }, []) // leaving a case hides the AI modules: the next one opens without them (owner, 2026-12-04)
  const [message, setMessage] = useState('')
  const [rightSlot, setRightSlot] = useState<HTMLElement | null>(null)

  const [of, setOf] = useState(conversation)
  if (of !== conversation) {
    // another conversation: its modules start again
    setOf(conversation)
    setPlaced([])
    setSaved([])
  }

  const dockAt = useCallback(
    (area: Area | null | undefined, type: ModuleType, pos?: number) => {
      if (!area) return
      if (!canDock(type, open.kind)) return setMessage('Recurrence modules dock on a recurrence: open one first.')
      setMessage('')
      if (area === 'right') return setPlaced((list) => list.filter((p) => p.type !== type)) // back home, into the sidebar's Modules window
      setPlaced((list) => place(list, area, type, open.id, pos))
    },
    [open],
  )
  /** Pointer-events drag (mouse and touch, no library), the same pattern as the sidebar's resize handle; the docking areas carry data-area. */
  const startDrag = useCallback(
    (type: ModuleType) => (e: ReactPointerEvent) => {
      e.preventDefault()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      setDrag({ type, x: e.clientX, y: e.clientY })
      followHeader(e, MODULES[type].title, setGhost)
      const move = (m: PointerEvent) => setDrag({ type, x: m.clientX, y: m.clientY })
      const up = (u: PointerEvent) => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
        if (u.type === 'pointerup') {
          const area = document.elementsFromPoint(u.clientX, u.clientY).find((el) => (el as HTMLElement).dataset?.area)?.getAttribute('data-area') as Area | undefined
          dockAt(area, type, area ? dropPos(area, type, u.clientX, u.clientY) : undefined)
        }
        setDrag(null)
      }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
    },
    [dockAt],
  )
  const remove = useCallback((p: Placed) => setPlaced((list) => list.filter((x) => x !== p)), [])
  const value = useMemo<Ctx>(() => ({ on: MODULES_ON, placed, follow, saved, save, timelineView, addedY, sidebarOpen, toggleSidebar, rightHidden, setRightHidden, drag, open, setOpen, message, rightSlot, setRightSlot, startDrag, dockAt, remove }), [placed, follow, saved, save, timelineView, addedY, sidebarOpen, toggleSidebar, rightHidden, drag, open, setOpen, message, rightSlot, startDrag, dockAt, remove])
  return (
    <ModulesContext.Provider value={value}>
      {children}
      {ghost && <DragGhost ghost={ghost} />}
    </ModulesContext.Provider>
  )
}
