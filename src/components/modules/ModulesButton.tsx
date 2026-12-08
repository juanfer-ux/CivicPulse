import { shelfModules, suggestedArea, MODULES, type ModuleType } from '@/lib/modules'
import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Cube, Sparkle } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { ModuleByline } from '@/components/modules/ModuleByline'
import { Button } from '@/components/ui/button'

/** Where each spark flies from the button's star, in px, and when it leaves: 11 placed by hand (two small bursts), then 40 on the golden angle in four rings, thrown in waves over about 1.5 s (owner, 2026-12-04: many more sparks). */
export const SPARKS: [number, number, number][] = [
  [-18, -9, 0], [-6, -22, 0.05], [14, -19, 0.1], [26, -4, 0.02], [20, 18, 0.12], [-3, 23, 0.08], [-19, 11, 0.15], [8, -26, 0.9], [-22, -2, 0.95], [24, 12, 1], [2, 24, 1.05],
  ...Array.from({ length: 40 }, (_, i): [number, number, number] => {
    const a = i * 2.39996, r = 18 + (i % 4) * 8
    return [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r * 0.7), (i % 4) * 0.3 + (i % 7) * 0.04]
  }),
]

const ARRIVES = 1 // s: the neon line takes about this long to reach the button, so the button's own effects wait for it

/** The neon line (owner, 2026-12-04): a bright cobalt streak that leaves the agent panel's right edge level with the Add button and runs along the map's border to the height of the AI modules button. Measured once, when it starts; drawn on <body> so no transformed parent moves it. */
function NeonLine({ fromY, getTarget }: { fromY: number; getTarget: () => HTMLElement | null }) {
  const [line] = useState(() => {
    const panel = document.querySelector('[data-agent-panel]')?.getBoundingClientRect()
    const box = getTarget()?.getBoundingClientRect()
    if (!panel || !box) return null
    const top = box.top + box.height / 2
    return fromY === top ? null : { x: panel.right, top: Math.min(top, fromY), h: Math.abs(fromY - top), down: fromY < top }
  })
  if (!line) return null
  return createPortal(
    <div className="ai-neon-box pointer-events-none fixed z-50 w-[2px] overflow-hidden" style={{ left: line.x - 2, top: line.top, height: line.h, scale: line.down ? '1 -1' : undefined }} aria-hidden>
      <span className="ai-neon absolute top-0 left-0 block h-[170px] w-[2px] bg-gradient-to-t from-transparent via-(--cobalt-400) to-(--cobalt-100) shadow-[0_0_14px_3px_var(--cobalt-300)]" style={{ '--from': `${line.h}px` } as CSSProperties} />
    </div>,
    document.body,
  )
}

/** The map's AI modules button. When a module is added from an answer it calls for attention once (owner, 2026-12-04, option D6): a neon line arrives from the Add button's height, then the button glows and throws sparks and a callout says what happened. The star stays still. Styles: `.ai-*` in index.css; with reduced motion only a still cobalt ring and the callout show. */
export function ModulesButton({ preview }: { preview?: (type: ModuleType) => ReactNode }) {
  const { saved, addedY, open, drag, startDrag, dockAt, by, addedOn } = useModules()
  // the newest first, then what every case has; four at most, as drawn
  const latest = open.kind ? shelfModules(open.kind, saved).sort((a, b) => saved.indexOf(b) - saved.indexOf(a)).slice(0, 4) : []
  const ref = useRef<HTMLButtonElement>(null)
  const [base, setBase] = useState(saved.length) // what was already added when the button appeared: only a new one celebrates
  if (saved.length < base) setBase(saved.length) // another conversation started the modules again
  const added = saved.length > base
  const dragged = useRef(false)
  const [peek, setPeek] = useState<ModuleType | null>(null) // the pointed or focused card, grown to show its thumbnail
  /** The whole card drags: the drag starts once the pointer has moved 5 px, so a plain click still adds. */
  const press = (type: (typeof latest)[number]) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    const target = e.currentTarget, x = e.clientX, y = e.clientY
    dragged.current = false
    const stop = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop) }
    const move = (m: PointerEvent) => {
      if (Math.hypot(m.clientX - x, m.clientY - y) < 5) return
      stop()
      dragged.current = true
      setPeek(null)
      startDrag(type)({ currentTarget: target, pointerId: m.pointerId, clientX: m.clientX, clientY: m.clientY, preventDefault: () => m.preventDefault() } as unknown as ReactPointerEvent)
      target.blur() // or the focus would bring the shelf back after the drop
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
  }
  const after = { '--d': `${ARRIVES}s` } as CSSProperties
  return (
    <span className="group relative inline-flex" onKeyDown={(e) => { if (e.key === 'Escape') (document.activeElement as HTMLElement | null)?.blur() }}>
      <Button ref={ref} variant="ghost" data-ai-modules style={after} className={`relative h-11 gap-2 rounded-md border border-(--neutral-600) px-5 text-body-sm shadow-lg bg-(--neutral-900) group-focus-within:bg-(--neutral-600) group-hover:bg-(--neutral-600) ${added ? 'ai-glow' : ''}`}>
        <Sparkle weight="regular" className="size-4" aria-hidden />
        My AI modules
        {added && (
          <span key={`burst-${saved.length}`} className="pointer-events-none absolute inset-0" aria-hidden> {/* out of the flex flow: as a normal child it added the button's 6 px gap and widened it (bug, owner 2026-12-04) */}
            {SPARKS.map(([x, y, delay], i) => <span key={i} className="ai-spark" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${ARRIVES + delay}s` } as CSSProperties} />)}
          </span>
        )}
      </Button>
      {added && (
        <span key={`callout-${saved.length}`} role="status" className="ai-callout pointer-events-none group-focus-within:hidden group-hover:hidden absolute bottom-full left-0 z-20 mb-2.5 block w-[272px] rounded-md border border-(--neutral-500) bg-(--neutral-800) p-3 text-left shadow-[0_10px_32px_color-mix(in_srgb,var(--black)_75%,transparent)]" style={after}>
          <span className="absolute -bottom-1.5 left-8 size-3 rotate-45 border-r border-b border-(--neutral-500) bg-(--neutral-800)" aria-hidden />
          <span className="flex items-center gap-1.5 text-body-sm-medium text-(--fg-primary)"><Check weight="fill" className="fill-stroke size-4 text-(--green-400)" aria-hidden />Added to your AI modules</span>
          <span className="mt-1 block text-caption text-(--fg-secondary)">Use it on any recurrence or incident.</span>
        </span>
      )}
      {/* Rolling over (or focusing) the button opens the shelf above it (owner's Figma, 2026-12-08). Drag a card to a docking area; a click docks it in its first one. Pointing at or focusing a card grows its box into a thumbnail of the module for the open case (card G of /#module-authors, preview D of /#module-previews). */}
      {latest.length > 0 && (
        <span className={`absolute bottom-full left-0 z-20 block w-max pb-1.5 ${drag ? 'invisible' : 'invisible group-focus-within:visible group-hover:visible'}`}>
          <span className="flex flex-col gap-6 rounded-md border border-(--neutral-700) bg-(--neutral-900) p-4 text-left shadow-lg">
            <span className="block text-body-sm text-(--neutral-200)">Based on your previous investigations.<br />Add one and it adapts to whatever you open next.</span>
            <span className="flex items-end gap-4">
              {latest.map((type) => (
                <span key={type} data-drag-header onMouseEnter={() => setPeek(type)} onMouseLeave={() => setPeek(null)}
                  className={`relative flex w-[170px] flex-col gap-2 overflow-hidden rounded-md border p-2 ${peek === type ? 'border-(--neutral-500)' : 'border-(--neutral-700)'}`}>
                  <span className="line-clamp-2 min-h-[2lh] text-caption-medium text-(--fg-secondary)">{MODULES[type].title}</span>
                  <span className={`flex w-full items-center justify-center overflow-hidden rounded-md bg-[#19191f] ${peek === type && preview ? 'h-[190px]' : 'h-[72px]'}`}>
                    {peek === type && preview
                      ? <span inert aria-hidden className="pointer-events-none block h-[345px] w-[280px] shrink-0 p-2 [zoom:0.55]">{preview(type)}</span>
                      : <Cube className="size-8 text-(--neutral-400)" aria-hidden />}
                  </span>
                  <span id={`shelf-${type}`} className="flex w-full items-center gap-2"><ModuleByline by={by} on={addedOn[type]} /></span>
                  {/* the whole card: drawn over it, so the thumbnail's own rows and buttons are never nested in a button */}
                  <button type="button" aria-label={`Add ${MODULES[type].title} to the map`} aria-describedby={`shelf-${type}`} onPointerDown={press(type)} onFocus={() => setPeek(type)} onBlur={() => setPeek(null)}
                    onClick={(e) => { if (dragged.current && e.detail) return; dockAt(suggestedArea(type), type); setPeek(null); e.currentTarget.blur() }}
                    className="absolute inset-0 cursor-grab touch-none rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:cursor-grabbing" />
                </span>
              ))}
            </span>
          </span>
        </span>
      )}
      {added && addedY != null && <NeonLine key={`neon-${saved.length}`} fromY={addedY} getTarget={() => ref.current} />}
    </span>
  )
}
