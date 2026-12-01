import type { PointerEvent as ReactPointerEvent } from 'react'
import type { HeaderIcon } from '@/lib/modules'

/** The header that follows the pointer while a module or a sidebar section is dragged: its title (and icon), the width of the row picked up and where on it the pointer is. */
export type Ghost = { title: string; icon?: HeaderIcon; width: number; dx: number; dy: number; x: number; y: number }

/** Shows the picked-up header under the pointer once it has moved 4 px (a click shows nothing). */
export function followHeader(e: ReactPointerEvent, title: string, set: (g: Ghost | null) => void, icon?: HeaderIcon) {
  const r = (e.currentTarget as HTMLElement).closest('[data-drag-header]')?.getBoundingClientRect() ?? (e.currentTarget as HTMLElement).getBoundingClientRect()
  const from = { title, icon, width: r.width, dx: e.clientX - r.left, dy: e.clientY - r.top }
  const [x0, y0] = [e.clientX, e.clientY]
  const move = (m: PointerEvent) => Math.hypot(m.clientX - x0, m.clientY - y0) >= 4 && set({ ...from, x: m.clientX, y: m.clientY })
  const end = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
    set(null)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
}
