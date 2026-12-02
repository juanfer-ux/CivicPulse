import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useNoSelect, useReleaseGuard } from '@/lib/useNoSelect'
import { LARGE, XLARGE } from '@/lib/breakpoints'

/** The agent panel's minimum from the owner's Figma (Agent Panel: min 600, it was 650 until 2026-11-13); `--agent-w` is the panel's visible width since the 12 px page padding around it was removed (owner, 2026-11-15; it was 612 for 600 visible). The maximum puts the panel's right edge at the exact middle of the window (owner, 2026-11-13), see `agentMax`; never below the minimum. FINAL (owner, 2026-11-13): do not change this rule again. */
export const AGENT_MIN = 900 // the whole panel (owner, 2026-11-17, when a 70 px rail was part of it; the rail became a header cell on 2026-11-20; it was 600, Figma's number; 720 was tried and rolled back the same day)
const EDGE = 0 // px between the handle and the panel's visible right edge, inside its padding (owner, 2026-11-13)
/** The panel you see ends at the middle of the window: half the window minus the sidebar's width at that moment (the sidebar's 12 px margin and the panel's 12 px gap cancel out). */
export const AGENT_MAX = 1100 // the most the handle can drag it to (owner, 2026-11-17; 920, 880 and the middle of the window before)
/** The width the panel opens at on every load, by desktop tier (owner, 2026-11-30): 920 under LARGE, 1,000 up to XLARGE, 1,100 from there. Nothing is saved between visits; dragging the handle changes it until the next load. */
export const agentDefaultFor = (viewportW: number) => (viewportW < LARGE ? 920 : viewportW < XLARGE ? 1000 : 1100)
export const AGENT_MAX_NARROW = 920
export const AGENT_MAX_WIDE = 1250
/** The most the agent panel may be, by tier: 920 under LARGE (1,800), 1,100 up to XLARGE (2,560), 1,250 from there (owner, 2026-11-30; the steps were 1,600 and 2,100). */
const byViewport = (viewportW: number) => (viewportW < LARGE ? AGENT_MAX_NARROW : viewportW < XLARGE ? AGENT_MAX : AGENT_MAX_WIDE)
export const MAP_MIN_SHARE = 0.5 // the map area (everything to the right of the agent panel) is at least 50 % of the viewport, so the panel and the open sidebar share the other half (owner, 2026-12-01; 45 % since 2026-11-30, 40 % before)
export const AGENT_MAX_SHARE = 0.4 // and the panel itself is never more than 40 % of the viewport (owner, 2026-12-01; 45 % since 2026-11-30)
export const AGENT_FLOOR = 480 // under this the panel is not usable; the map rule wins over the 900 minimum (owner, 2026-11-17), down to this floor; if even this leaves the map under its share (1,440 with a 300 sidebar leaves 46 %), the floor holds
/** The most the agent panel may be: the table by viewport, never over 40 % of the viewport, and never so wide that the map area drops under 50 % of it, or under `mapNeeds` px (the AI modules open, `MODULES_MAP_W`). `sidebarW` is the sidebar's width right now, 0 collapsed. */
export const agentMaxFor = (viewportW: number, sidebarW = 0, mapNeeds = 0) => Math.min(byViewport(viewportW), Math.max(AGENT_FLOOR, Math.min(Math.floor(viewportW * AGENT_MAX_SHARE), Math.floor(viewportW * (1 - MAP_MIN_SHARE) - sidebarW), viewportW - sidebarW - mapNeeds)))

/** Drag handle INSIDE the agent panel, along its right edge (owner, 2026-11-12: never outside it; desktop only), in the same `relative` parent as the panel. Reports `--agent-w` in px, always inside the Figma limits; double-click goes back to the automatic width. */
export function AgentResizer({ max, onChange }: { max: number; onChange: (px: number | null) => void }) {
  const [dragging, setDragging] = useState(false)
  const [now, setNow] = useState(0)
  useNoSelect(dragging)
  const stop = () => setDragging(false)
  useReleaseGuard(dragging, stop)
  const ref = useRef<HTMLDivElement>(null)
  const clamp = (px: number) => Math.round(Math.min(max, Math.max(AGENT_FLOOR, px)))
  const left = () => ref.current!.parentElement!.getBoundingClientRect().left
  const set = (px: number) => { const v = clamp(px); setNow(v); onChange(v) }
  const current = () => ref.current!.getBoundingClientRect().right - left() + EDGE

  const down = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); setDragging(true) }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    if (e.buttons === 0) return stop() // the button is up but no pointerup arrived: the drag is over
    set(e.clientX - left() + EDGE)
  }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') set(current() - 16)
    else if (e.key === 'ArrowRight') set(current() + 16)
    else if (e.key === 'Home') set(AGENT_FLOOR)
    else if (e.key === 'End') set(max)
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the agent panel"
      aria-valuenow={now || undefined}
      aria-valuemin={Math.min(AGENT_FLOOR, max)}
      aria-valuemax={max}
      tabIndex={0}
      title="Drag to resize, double-click to reset"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={key}
      onDoubleClick={() => { setNow(0); onChange(null) }}
      style={{ left: `calc(var(--agent-w) - ${EDGE}px)` }}
      className="group absolute inset-y-0 z-40 hidden w-3 -translate-x-full cursor-col-resize touch-none select-none outline-none desk:block"
    >
      <div className={`ml-auto h-full w-0.5 transition-colors group-hover:bg-ai-border group-focus-visible:bg-ai-border ${dragging ? 'bg-ai-border' : 'bg-transparent'}`} />
    </div>
  )
}
