import { useId, useMemo, type ReactNode } from 'react'
import { ArrowRight, CaretDown } from '@phosphor-icons/react'
import { TeamActivity } from '@/components/TeamActivity'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { Incident } from '@/lib/incidents'
import type { ProblemRow } from '@/lib/problems'
import { useSlide } from '@/lib/useSlide'
import { cn } from '@/lib/utils'

/**
 * Chart Sidebar (owner's Figma, 2026-12-05: Landing Standard 1440, Large 1800, Extra large 2560): a column flush with the map area's right edge, shown while nothing is open. Three sections, the same at every size, sized by the tier: 300 / 400 / 550 px (`--chart-w`, index.css).
 * 1. Localities highlights: the Stat Cards, two per row, four localities at every size.
 * 2. Top recurring spots: the places (three at Standard, four from Large) that came back most.
 * 3. Reports by category: stacked columns for the five busiest localities.
 * Each title row has the Figma ghost small "Button" at the right (owner, 2026-12-05); it has no action yet.
 */
const CATEGORY_TONE = ['var(--cat-0)', 'var(--cat-1)'] // the two categories (Obstructive parking, Illegal dumping), version 2 (owner's Figma V2.0 Landing, 2026-12-06): brand-primary at 80 % and neutral-300 at every size (Figma V2 has neutral-400 from Large, 1.7:1, lifted for contrast); the vars are set on the card in `Stacked`. The legend dots follow the bars // TEST (owner, 2026-12-06): dumping is a neutral diagonal hatch (neutral-300 on neutral-600, an 8 px tile cut on whole pixels so every stripe is 2 px of 8, 2026-12-07; stops sit between pixel centers, keep them), parking a solid neutral-200, so the two differ by texture and not only by tone
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)

type Spot = Pick<ProblemRow, 'id' | 'title' | 'location_description' | 'recurrences_n'>

function Section({ title, wide = title, children, className }: { title: string; wide?: string; children: ReactNode; className?: string }) { // `wide`: the title from Large, as in the owner's Figma
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-1', className)}>
      <div className="flex h-10 items-center justify-between gap-2 py-1"> {/* Figma Case Actions: the title, body-sm-medium in `tertiary`, and a link small right arrow, named "View all" for screen readers (owner, 2026-12-07; the words before) (owner, 2026-12-07; the label was "Button"), no side padding so it ends on the card's edge (Figma Button padding=none), no action yet */}
        <h2 id={id} className="min-w-0 truncate text-body-sm-medium text-(--fg-tertiary)">{wide === title ? title : <><span className="large:hidden">{title}</span><span className="max-large:hidden">{wide}</span></>}</h2>
        <Button type="button" variant="link" size="sm" padding="none" className="text-(--neutral-200)" aria-label={`View all: ${title}`}><ArrowRight weight="regular" className="size-4" aria-hidden /></Button>
      </div>
      {children}
    </section>
  )
}

// The sidebar's Stat Cards, two per row, no carousel (owner, 2026-12-07): four at every size. Standard: the name, then the number with the small trend mark, no graph. From Large: the graph and the mark at the top right.

const CARD_GRID = 'grid grid-cols-2 gap-2 [--stat-fill:var(--sb-card)] [--stat-px:16px] [--stat-pt:16px] [--stat-pb:12px] [--stat-gap:0px] large:[--stat-gap:4px] [&_[data-stat=trend]]:size-4! [&_[data-stat=trend]_svg]:size-3! [&>*]:min-w-[120px] [&_[data-stat=unit]]:hidden [&_[data-stat=header]>span]:text-(--fg-secondary) max-large:[&_[data-stat=graph]]:hidden! large:[&>*]:relative large:[&_[data-stat=trend]]:absolute large:[&_[data-stat=trend]]:top-5 large:[&_[data-stat=trend]]:right-4 large:[&_[data-stat=header]]:pr-6'

function Dot({ color, opacity = 1 }: { color: string; opacity?: number }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ background: color, opacity }} />
}

/** Top recurring spots (owner, 2026-12-07, in place of Top localities, which repeated the cards): the places that came back most, each a way into its recurrence. Bars against the biggest. */
function Spots({ spots, onOpen }: { spots: Spot[]; onOpen?: (id: string) => void }) {
  const max = Math.max(...spots.map((p) => p.recurrences_n))
  return (
    <ul aria-label="Places that came back most" className="flex flex-col gap-2 rounded-[6px] bg-(--sb-card) px-2 py-4">
      {spots.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => onOpen?.(p.id)} className="flex w-full flex-col gap-1.5 rounded-[4px] p-2 text-left outline-none hover:bg-(--black) focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex w-full items-baseline gap-2 text-body-sm">
              <span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{p.location_description || p.title}</span>
              <span className="text-body-sm-medium tabular-nums text-(--fg-primary)">{p.recurrences_n} {p.recurrences_n === 1 ? 'return' : 'returns'}</span>
            </span>
            <span className="block h-[3px] w-full rounded-full bg-(--neutral-900)"><span className="block h-full rounded-full bg-(--neutral-300)" style={{ width: `${(p.recurrences_n / max) * 100}%` }} /></span>
          </button>
        </li>
      ))}
    </ul>
  )
}

type Col = { label: string; total: number; parts: number[] }

/** Stacked columns (Figma Answer Chart · Stacked Bars, owner's Figma 2026-12-05, third pass): the card fills the room left, the columns share the width (each bar is its column minus 8 px at each side), the total over each stack, the second category on top, 2 px between the two, the names under them from Large only, the legend in a wrapping row. */
function Stacked({ cols, cats }: { cols: Col[]; cats: string[] }) {
  const max = Math.max(1, ...cols.map((c) => c.total))
  return (
    <TooltipProvider>
    <div className="flex flex-1 flex-col items-center justify-center rounded-[6px] bg-(--sb-chart) p-4 [--cat-0:var(--neutral-300)] [--cat-1:linear-gradient(135deg,var(--neutral-300)_0_9.375%,var(--neutral-600)_0_46.875%,var(--neutral-300)_0_59.375%,var(--neutral-600)_0_96.875%,var(--neutral-300)_0)_0_0/8px_8px] ">
      <div className="flex w-full flex-1 flex-col gap-1 py-2 large:gap-3 large:p-4 xlarge:gap-2" role="group" aria-label={`Reports by category: ${cols.map((c) => `${c.label} ${c.total}`).join(', ')}`}>
        <div className="flex min-h-[141px] flex-1 gap-2 py-2 large:min-h-[164px]">
          {cols.map((c) => (
            <Tooltip key={c.label}>
            <TooltipTrigger asChild>
            <div tabIndex={0} aria-label={`${c.label}: ${c.total} reports`} className="rounded-[4px] flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5 [--reserve:30px] large:[--reserve:52px]">
              <span className="text-body font-medium tabular-nums text-(--fg-primary)">{c.total}</span>
              <div className="flex w-full flex-col-reverse gap-0.5 px-2 large:mx-auto large:w-8 large:px-0" style={{ height: `calc((100% - var(--reserve)) * ${c.total / max})` }}>
                {c.parts.map((v, i) => v > 0 && <span key={i} className="min-h-1 rounded-[4px]" style={{ flex: v, background: CATEGORY_TONE[i % CATEGORY_TONE.length] }} />)}
              </div>
              <span className="hidden max-w-full truncate text-caption text-(--fg-secondary) large:block">{c.label}</span>
            </div>
            </TooltipTrigger>
            <TooltipContent side="top" className="large:hidden">{c.label}</TooltipContent> {/* Standard has no names under the columns: pointing at one, or focusing it, names it (owner, 2026-12-07) */}
            </Tooltip>
          ))}
        </div>
        <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 p-1">
          {cats.map((name, i) => (
            <li key={name} className="flex min-w-36 items-center gap-2 text-body-sm text-(--fg-secondary) last:min-w-0">
              <Dot color={CATEGORY_TONE[i % CATEGORY_TONE.length]} />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
    </TooltipProvider>
  )
}

export function ChartSidebar({ highlights, incidents, localities, categories, problems = [], onOpenProblem, shown = true, delay = 0 }: { problems?: Spot[]; onOpenProblem?: (id: string) => void; shown?: boolean; delay?: number; highlights: ReactNode; incidents: Incident[]; localities: { code: number; name: string }[]; categories: { code: string; name: string }[] }) {
  const { cols, cats } = useMemo(() => {
    const name = new Map(localities.map((l) => [l.code, l.name]))
    const ordered = [...categories].sort((a, b) => Number(a.code === 'illegal_dumping') - Number(b.code === 'illegal_dumping')) // the bar style goes by position: dumping is always the hatched second one, whatever order the database sends
    const cat = ordered.map((c) => c.code)
    const by = new Map<number, number[]>() // locality -> reports per category
    for (const i of incidents) {
      const row = by.get(i.locality_code) ?? cat.map(() => 0)
      const k = cat.indexOf(i.category)
      if (k >= 0) row[k]++
      by.set(i.locality_code, row)
    }
    const ranked = [...by].map(([code, parts]) => ({ label: name.get(code) ?? String(code), parts, total: sum(parts) })).sort((a, b) => b.total - a.total)
    return { cols: ranked.slice(0, 5) as Col[], cats: ordered.map((c) => c.name) }
  }, [incidents, localities, categories])
  const spots = useMemo(() => problems.filter((p) => p.recurrences_n > 0).sort((a, b) => b.recurrences_n - a.recurrences_n).slice(0, 3), [problems])
  const ref = useSlide<HTMLElement>(shown, delay) // slides out to the right when the Filters open or the header button collapses it, and back in (owner, 2026-12-05)
  return (
    <aside ref={ref} inert={!shown} data-float="right" aria-label="Charts" className="absolute inset-y-0 right-0 z-20 hidden w-(--chart-w) bg-(--neutral-900) shadow-[inset_0_0_0_1px_var(--neutral-700)] large:shadow-[inset_1px_0_0_0_var(--neutral-600)] large:[--text-subtitle:16px] large:[--text-stat:24px] desk:block">
      <ScrollArea className="h-full" viewportClassName="[&>div]:!block [&>div]:h-full">
        <div className="mx-auto flex min-h-full flex-col gap-3 py-2 large:max-w-[402px] large:gap-6 large:py-3"> {/* owner's Figma, 2026-12-07: 8 px above and below at every size (none at the sides; a 402 px column from Large). A 40 px title, 12 px (16 from Large), then the sections 24 apart, 16 at the sides and 24 below */}
          <div className="flex h-10 shrink-0 items-center justify-between gap-2 pr-3 pl-4">
            <h2 className="truncate text-label text-(--fg-secondary)">Your highlights</h2>
            <Button type="button" variant="link" size="sm" padding="none" className="text-(--fg-primary)">Today <CaretDown weight="regular" className="size-4" aria-hidden /></Button> {/* in Figma; no periods to choose from yet */}
          </div>
          <div className="flex flex-1 flex-col gap-6 px-4 pb-6 large:gap-8 xlarge:pb-8">
            <Section title="Citizen’s Reports"><div className={CARD_GRID}>{highlights}</div></Section>
            {spots.length > 0 && <Section title="Top recurring spots"><Spots spots={spots} onOpen={onOpenProblem} /></Section>}
            <Section title="Team activity" className="hidden tall:flex"><TeamActivity /></Section>
            {cols.length > 0 && <Section title="Reports by categories" wide="Reports by Categories" className="flex-1"><Stacked cols={cols} cats={cats} /></Section>}
          </div>
        </div>
      </ScrollArea>
    </aside>
  )
}
