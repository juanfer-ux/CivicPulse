import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { DragGhost } from '@/components/DragGhost'
import { ToolsWindowHeader } from '@/components/ToolsWindowHeader'
import { Collapse } from '@/components/ui/collapse'
import { followHeader, type Ghost } from '@/lib/dragGhost'
import type { HeaderIcon } from '@/lib/modules'
import { arrange, moveTo } from '@/lib/sections'

export type Section = { id: string; title: string; icon: HeaderIcon; body: ReactNode; reveal?: string | null /* a new value opens the section, so what it names is seen */ }

/** The order and the closed sections, kept for every open recurrence until a refresh (the prototype stores nothing). */
const kept = { order: [] as string[], closed: [] as string[] }
const keep = (next: Partial<typeof kept>) => void Object.assign(kept, next)
const LINE = 'before:absolute before:inset-x-0 before:z-20 before:h-0.5 before:bg-(--cobalt-300)' // where the dragged section will land

/**
 * The right sidebar's containers (owner, 2026-11-30): each opens and closes from its title, and moves above or below the others by dragging its title row, or with the up and down arrows on its grip. The title stays at the top while its own content scrolls.
 */
export function SidebarSections({ sections, onHide }: { sections: Section[]; onHide?: () => void /* puts the whole column away: on the top title */ }) {
  const [order, setOrder] = useState(kept.order)
  const [closed, setClosed] = useState(kept.closed)
  const [drag, setDrag] = useState<{ id: string; to: number } | null>(null)
  const [ghost, setGhost] = useState<Ghost | null>(null)
  const [said, setSaid] = useState('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => keep({ closed }), [closed])
  const asked = sections.find((s) => s.reveal)
  const [revealed, setRevealed] = useState<string | null>(null)
  if ((asked?.reveal ?? null) !== revealed) {
    setRevealed(asked?.reveal ?? null)
    if (asked && closed.includes(asked.id)) setClosed(closed.filter((x) => x !== asked.id))
  }
  const dragged = useRef(false) // the click that ends a drag must not open or close the section
  const shown = arrange(sections, order)
  const ids = shown.map((s) => s.id)
  const move = (id: string, to: number) => {
    const next = moveTo(ids, id, to)
    keep({ order: next })
    setOrder(next)
  }
  const fold = (id: string) => {
    if (dragged.current) return
    setClosed((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))
  }

  /** Pointer events, no library (as the modules' drag). The new place is the number of other sections whose middle is above the pointer; letting go outside the column changes nothing. */
  const start = (s: Section) => (e: ReactPointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('[data-nodrag]')) return
    e.preventDefault() // no text selection from the drag
    followHeader(e, s.title, setGhost, s.icon)
    const [x0, y0] = [e.clientX, e.clientY]
    let to: number | null = null
    const over = (m: PointerEvent) => {
      if (to === null && Math.hypot(m.clientX - x0, m.clientY - y0) < 4) return
      dragged.current = true
      to = [...(box.current?.querySelectorAll<HTMLElement>(':scope > [data-section]') ?? [])].filter((el) => {
        const r = el.getBoundingClientRect()
        return el.dataset.section !== s.id && r.top + r.height / 2 < m.clientY
      }).length
      setDrag({ id: s.id, to })
    }
    const end = (u: PointerEvent) => {
      window.removeEventListener('pointermove', over)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      const r = box.current?.getBoundingClientRect()
      if (u.type === 'pointerup' && to !== null && r && u.clientX >= r.left && u.clientX <= r.right) move(s.id, to)
      setDrag(null)
      setTimeout(() => (dragged.current = false)) // after the click this pointerup may fire
    }
    window.addEventListener('pointermove', over)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  const others = ids.filter((id) => id !== drag?.id)
  return (
    <div ref={box} className="flex flex-col">
      {shown.map((s, i) => {
        const open = !closed.includes(s.id)
        const before = drag && others[drag.to] === s.id
        const after = drag && drag.to === others.length && others.at(-1) === s.id
        return (
          <div key={s.id} data-section={s.id} className={`relative border-b border-(--neutral-600) ${drag?.id === s.id ? 'opacity-50' : ''} ${before ? `${LINE} before:top-0` : ''} ${after ? `${LINE} before:bottom-0` : ''}`}>
            <div className={`sticky top-0 z-10 h-10 [&>*]:h-full ${open ? 'border-b border-(--neutral-600)' : ''}`}> {/* Figma (2026-12-02): the header's line is INCLUDED in its 40 px, so an open header is 39 px plus the 1 px line */}
              <ToolsWindowHeader
                title={s.title}
                onHide={i === 0 ? onHide : undefined}
                fold={{ open, toggle: () => fold(s.id) }}
                move={{
                  start: start(s),
                  step: (by) => {
                    const to = i + by
                    if (to < 0 || to >= ids.length) return
                    move(s.id, to)
                    setSaid(`${s.title} moved to position ${to + 1} of ${ids.length}.`)
                    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(`[data-section="${s.id}"] [data-grip]`)?.focus()) // moving the element drops the focus
                  },
                }}
              />
            </div>
            <Collapse still open={open} onOpened={() => {}}>{() => s.body}</Collapse>
          </div>
        )
      })}
      <p role="status" className="sr-only">{said}</p>
      {ghost && createPortal(<DragGhost ghost={ghost} className="h-10" />, document.body)}
    </div>
  )
}
