import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Trend } from '@/lib/trend'
import { ArrowDown, ArrowRight, ArrowUp, TrendDown } from '@phosphor-icons/react'
import { smoothPath, sparkPoints } from '@/lib/sparkline'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/** The trend mark (Figma Stat Trend, owner 2026-11-28): the **bold** arrow alone, no box (a `neutral-700` one until then), in a 24 px space at the right of the name: 16 px: above `red-400`, about `blue-300` (400 until 2026-11-30), low `yellow-400`, below `green-500`. */
// whole class strings, so Tailwind sees them
const SPARK = '[--spark:linear-gradient(90deg,var(--neutral-900),var(--neutral-200))]' // TEST (owner, 2026-12-06): the colored arrows are back and the line is neutral (neutral-900 to neutral-200 across the whole line width, 46.6 %: neutral-900 to neutral-400 before; neutral-300 to neutral-200 was 3.8:1 to 7.6:1 on the card); it was cobalt-700 to cobalt-300 // the graph line, the same in every state (owner's Figma, 2026-11-30; hover had its own)
const SPARK_HOVER = 'enabled:hover:bg-(--black) enabled:hover:shadow-[inset_0_0_0_1px_var(--neutral-400)]'
const SPARK_ON = 'bg-(--black) shadow-[inset_0_0_0_1px_var(--neutral-400)]'
const GRAPH_H = 32 // Figma Graph / Vector 1 (owner's Figma, 2026-12-05: 32 px high; 40 from 2026-11-23; 50 in the seventh look of 2026-11-20; 48 in the sixth, 32 before)
const TREND = {
  above: { Icon: ArrowUp, text: 'Above usual', why: 'Reports in the last 30 days are 20 % or more higher than in the 30 days before.', icon: 'size-4 text-(--red-400)' },
  about: { Icon: ArrowRight, text: 'About usual', why: 'Reports in the last 30 days are within 20 % of the 30 days before.', icon: 'size-4 text-(--blue-300)' },
  low: { Icon: TrendDown, text: 'Low reporting', why: 'Fewer than 5 reports in the last 60 days: too few to tell a trend.', caution: 'Read the number with caution.', icon: 'size-4 text-(--yellow-400)' },
  below: { Icon: ArrowDown, text: 'Below usual', why: 'Reports in the last 30 days are 20 % or more lower than in the 30 days before.', icon: 'size-4 text-(--green-500)' },
} as const

/** A number with its name (Figma Stat Card, owner 2026-11-27): `neutral-900`, 6 px radius, 16 px padding inside the 1 px line, 12 px at the bottom (17 and 13 px in code, the same in every state so nothing jumps), 6 px between the header (name and trend mark) and the number row (the number with "Reports" under it, and a 40 px graph). The graph line is `cobalt-700` to `cobalt-300` at the middle in every state. Default: a 1 px `neutral-600` line inside. Hover or selected: `black` fill (owner, 2026-11-28) and a 1 px `neutral-400` line in the same place (owner's Figma, 2026-11-30: before, `neutral-500`, a 2 px ring outside and a brighter graph). The peak is a 4 px `cobalt-100` dot with a 2 px `neutral-900` ring. */
export function StatCard({ label, value, trend, selected, onClick, series }: { label: ReactNode; value: ReactNode; trend?: Trend; selected?: boolean; onClick?: () => void; series?: number[] }) {
  const Tag = onClick ? 'button' : 'div'
  const t = trend && TREND[trend]
  // The line is drawn at its real pixel size (no stretched viewBox, no non-scaling stroke): a gradient on a stretched, non-scaling stroke looked crackled in Chrome (owner, 2026-11-15).
  const box = useRef<HTMLSpanElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [series])
  const g = series && w > 0 ? sparkPoints(series, w, GRAPH_H) : null
  return (
    <Tag
      className={`@container flex min-w-0 flex-col gap-(--stat-gap,4px) rounded-[6px] px-(--stat-px,17px) pt-(--stat-pt,17px) pb-(--stat-pb,13px) text-left ${SPARK} ${selected ? SPARK_ON : `bg-(--stat-fill,var(--neutral-800)) shadow-[inset_0_0_0_1px_var(--stat-line,var(--neutral-600))] ${SPARK_HOVER}`}`}
      {...(onClick ? { type: 'button' as const, onClick, 'aria-pressed': !!selected } : {})}
    >
      <span className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 px-px"> {/* Figma Header (owner's Figma, 2026-11-20, fifth look): the name and the trend mark only, 24 px high ("Reports" went back down to the number row) */}
        <span className="h-6 min-w-[90px] flex-1 truncate text-subtitle leading-6 text-(--fg-primary)">{label}</span> {/* Figma Header and Label (owner's Figma, 2026-12-05): the Header wraps, 12 px between its items and 4 px between its rows; the card's own look (Figma component, 2026-12-05) is `neutral-800` with a `neutral-600` line, 4 px between header and data; the Label fills the width, is at least 90 px wide and one line cut with an ellipsis, so where the 24 px trend mark does not fit beside it (the 126 px sidebar card at Standard) the mark goes under it */}
        {t && (
          <TooltipProvider><Tooltip><TooltipTrigger asChild>
          <span data-stat="trend" className="grid size-6 shrink-0 place-items-center">
            <t.Icon weight="bold" className={t.icon} aria-hidden />
            <span className="sr-only">{t.text}</span>
          </span>
          </TooltipTrigger><TooltipContent side="top" align="end"><p className="text-body-sm-strong text-(--fg-primary)">{t.text}</p><p>{t.why}</p>{'caution' in t && <p className="mt-1 text-body-sm-strong text-(--red-300)">{t.caution}</p>}</TooltipContent></Tooltip></TooltipProvider>
        )}
      </span>
      <span className="flex items-center gap-6 py-1.5"> {/* Figma Data (owner's Figma, 2026-11-30): centered, 24 px between the number column and the graph, 6 px above and under, 6 px under the header; the number with "Reports" 6 px under it, a 40 px graph */}
          <span className="flex flex-1 basis-0 flex-col gap-1.5">
            <span className="font-display-semi text-stat text-(--fg-emphasis) desk:max-large:text-stat-md xlarge:text-stat-lg">{value}</span> {/* size / line (owner, 2026-11-30): Standard 24/16, Large 28/20, Extra large 32/24 (2026-12-01); under the desktop sizes 28/20 */}
            <span data-stat="unit" className="px-px text-caption text-(--fg-secondary)">Reports</span> {/* Figma wraps the label in a frame with 1 px at each side */}
          </span>
          {series && (
            <span data-stat="graph" className="h-8 min-w-0 max-w-[140px] flex-1 basis-0 pr-2"> {/* Figma Graph (owner, 2026-11-15): 164 px at most, padding included */}
              <span ref={box} className="relative block h-full"> {/* Figma Vector 1 (owner, 2026-11-15, latest): Fill in width and height, so the line is as long as the Graph's inner box (96.5 px in a 257 px card) */}
                {g && (
                  <>
                    <div
                      role="img"
                      aria-label={`Reports per 30 days: ${series![0]} then, ${series![series!.length - 1]} now`}
                      className="absolute inset-0"
                      // Option 2 (owner, 2026-11-15): the line is a solid-color stroke used as a mask over a CSS gradient (`--spark`, set by the card's state), because the SVG gradient stroke looked crackled. 2 px, flat ends, mitered corners, drawn at the real pixel size.
                      style={{
                        background: 'var(--spark)',
                        mask: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${GRAPH_H}"><path d="${smoothPath(g.pts)}" fill="none" stroke="black" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`)}") 0 0 / ${w}px ${GRAPH_H}px no-repeat`,
                      }}
                    />
                    {/* the peak: the dot on the newest point */}
                    <span className="absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--neutral-100) shadow-[0_0_0_2px_var(--neutral-900)]" style={{ left: g.pts[g.peak][0], top: g.pts[g.peak][1] }} aria-hidden />
                  </>
                )}
              </span>
            </span>
          )}
      </span>
    </Tag>
  )
}
