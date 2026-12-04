import { useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Check, Sparkle } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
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

/** The neon line (owner, 2026-12-04): a bright cobalt streak that leaves the agent panel's right edge level with the Add button and runs up the map's border to the height of the AI modules button. Measured once, when it starts; drawn on <body> so no transformed parent moves it. */
function NeonLine({ fromY, getTarget }: { fromY: number; getTarget: () => HTMLElement | null }) {
  const [line] = useState(() => {
    const panel = document.querySelector('[data-agent-panel]')?.getBoundingClientRect()
    const box = getTarget()?.getBoundingClientRect()
    if (!panel || !box) return null
    const top = box.top + box.height / 2
    return fromY > top ? { x: panel.right, top, h: fromY - top } : null
  })
  if (!line) return null
  return createPortal(
    <div className="ai-neon-box pointer-events-none fixed z-50 w-[2px] overflow-hidden" style={{ left: line.x - 2, top: line.top, height: line.h }} aria-hidden>
      <span className="ai-neon absolute top-0 left-0 block h-[170px] w-[2px] bg-gradient-to-t from-transparent via-(--cobalt-400) to-(--cobalt-100) shadow-[0_0_14px_3px_var(--cobalt-300)]" style={{ '--from': `${line.h}px` } as CSSProperties} />
    </div>,
    document.body,
  )
}

/** The map's AI modules button. When a module is added from an answer it calls for attention once (owner, 2026-12-04, option D6): a neon line arrives from the Add button's height, then the button glows and throws sparks and a callout says what happened. The star stays still. Styles: `.ai-*` in index.css; with reduced motion only a still cobalt ring and the callout show. */
export function ModulesButton() {
  const { sidebarOpen, toggleSidebar, saved, addedY } = useModules()
  const ref = useRef<HTMLButtonElement>(null)
  const [base, setBase] = useState(saved.length) // what was already added when the button appeared: only a new one celebrates
  if (saved.length < base) setBase(saved.length) // another conversation started the modules again
  const added = saved.length > base
  const after = { '--d': `${ARRIVES}s` } as CSSProperties
  return (
    <span className="relative inline-flex">
      <Button ref={ref} variant="ghost" aria-pressed={sidebarOpen} onClick={toggleSidebar} style={after} className={`relative h-(--control-icon) gap-1.5 rounded-md border border-(--neutral-600) px-3 text-body-sm shadow-lg ${sidebarOpen ? 'bg-(--neutral-600) hover:bg-(--neutral-600)' : 'bg-(--neutral-900) hover:bg-(--neutral-700)'} ${added ? 'ai-glow' : ''}`}>
        <Sparkle weight="regular" className="size-4" aria-hidden />
        AI modules
        {added && (
          <span key={`burst-${saved.length}`} className="pointer-events-none absolute inset-0" aria-hidden> {/* out of the flex flow: as a normal child it added the button's 6 px gap and widened it (bug, owner 2026-12-04) */}
            {SPARKS.map(([x, y, delay], i) => <span key={i} className="ai-spark" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${ARRIVES + delay}s` } as CSSProperties} />)}
          </span>
        )}
      </Button>
      {added && (
        <span key={`callout-${saved.length}`} role="status" className="ai-callout pointer-events-none absolute top-full left-0 z-20 mt-2.5 block w-[272px] rounded-md border border-(--neutral-500) bg-(--neutral-800) p-3 text-left shadow-[0_10px_32px_color-mix(in_srgb,var(--black)_75%,transparent)]" style={after}>
          <span className="absolute -top-1.5 left-8 size-3 rotate-45 border-t border-l border-(--neutral-500) bg-(--neutral-800)" aria-hidden />
          <span className="flex items-center gap-1.5 text-body-sm-medium text-(--fg-primary)"><Check weight="fill" className="fill-stroke size-4 text-(--green-400)" aria-hidden />Added to your AI modules</span>
          <span className="mt-1 block text-caption text-(--fg-secondary)">Use it on any recurrence or incident.</span>
        </span>
      )}
      {added && addedY != null && <NeonLine key={`neon-${saved.length}`} fromY={addedY} getTarget={() => ref.current} />}
    </span>
  )
}
