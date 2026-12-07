import { useMemo, type ReactNode } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import { Button } from '@/components/ui/button'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { Incident } from '@/lib/incidents'
import { useSlide } from '@/lib/useSlide'
import { cn } from '@/lib/utils'

/**
 * Chart Sidebar (owner's Figma, 2026-12-05: Landing Standard 1440, Large 1800, Extra large 2560): a column flush with the map area's right edge, shown while nothing is open. Three sections, the same at every size, sized by the tier: 300 / 400 / 550 px (`--chart-w`, index.css).
 * 1. Localities highlights: the Stat Cards, two per row (4 at Standard and Large, 6 from Extra large).
 * 2. Top localities: a donut of the four busiest and "Others", with its legend (under the donut at Standard, beside it from Large).
 * 3. Reports by category: stacked columns for the five busiest localities.
 * Each title row has the Figma ghost small "Button" at the right (owner, 2026-12-05); it has no action yet.
 */
const config = { value: { label: 'Reports', color: 'var(--cobalt-300)' } } satisfies ChartConfig
const CATEGORY_TONE = ['var(--cat-0)', 'var(--cat-1)'] // the two categories (Obstructive parking, Illegal dumping), version 2 (owner's Figma V2.0 Landing, 2026-12-06): brand-primary at 80 % and neutral-300 at every size (Figma V2 has neutral-400 from Large, 1.7:1, lifted for contrast); the vars are set on the card in `Stacked`. The legend dots follow the bars // TEST (owner, 2026-12-06): dumping is a neutral diagonal hatch (neutral-300 on neutral-600, an 8 px tile cut on whole pixels so every stripe is 2 px of 8, 2026-12-07; stops sit between pixel centers, keep them), parking a solid neutral-200, so the two differ by texture and not only by tone
const TONES = [['--neutral-200', 1], ['--neutral-200', 0.7], ['--neutral-300', 1], ['--neutral-300', 0.9], ['--neutral-300', 0.85]] as const // the donut's slices and legend dots: neutrals, none under 3:1 against the card (WCAG 1.4.11; owner's Figma V2 went down to 1.2:1, lifted on 2026-12-06); the conversation's donuts keep `donutTone`
const tone = (i: number) => { const [token, opacity] = TONES[Math.min(i, TONES.length - 1)]; return { color: `var(${token})`, opacity } }
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)

function Section({ title, children, className, bodyClass }: { title: string; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section aria-label={title} className={cn('flex flex-col px-5 large:mx-auto large:w-full large:max-w-[410px] large:py-2', className)}>
      <div className="flex h-10 items-center justify-between gap-2 py-1"> {/* From Large the sections are at most 380 px wide of content (420 with the 20 px sides), centered in the 450 px column (owner's Figma, 2026-12-05, fourth pass). Figma Case Actions (owner's Figma, 2026-12-05): the title, body-sm-medium in `tertiary`, and a ghost small Button at the right, label "Button" for now, no action yet */}
        <h2 className="min-w-0 truncate text-body-sm-medium text-(--fg-tertiary)">{title}</h2>
        <Button type="button" variant="ghost" size="sm">Button</Button>
      </div>
      <div className={cn('py-2', bodyClass)}>{children}</div>
    </section>
  )
}

function Dot({ color, opacity = 1 }: { color: string; opacity?: number }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ background: color, opacity }} />
}

const TOP_AS_BARS = true // TEST (owner, 2026-12-06): Top localities as ranked bars, the donut was hard to read; false brings the donut back

/** Ranked bars: name and number on one line, a thin bar under it, all against the biggest. "Others" is a sum of many, so its bar is dimmer (neutral-400, 2026-12-06, about 1.5:1 on the track: the owner chose it over neutral-300). */
function Ranked({ parts }: { parts: { label: string; value: number }[] }) {
  const total = sum(parts.map((p) => p.value))
  const max = Math.max(...parts.map((p) => p.value))
  return (
    <ul className="flex flex-col gap-4 rounded-[12px] bg-(--sb-card) px-4 py-5 large:rounded-[6px] large:p-5" aria-label={`Reports by locality: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
      {parts.map((p) => (
        <li key={p.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline gap-2 text-body-sm">
            <span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{p.label}</span>
            <span className="text-body-sm-strong tabular-nums text-(--fg-primary)">{p.value} · {Math.round((p.value / total) * 100)} %</span>
          </div>
          <div className="h-[3px] rounded-full bg-(--neutral-900)"><div className="h-full rounded-full" style={{ width: `${(p.value / max) * 100}%`, background: p.label === 'Others' ? 'var(--sb-others)' : 'var(--neutral-200)' }} /></div>
        </li>
      ))}
    </ul>
  )
}

function Donut({ parts }: { parts: { label: string; value: number }[] }) {
  const total = sum(parts.map((p) => p.value))
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 rounded-[12px] bg-(--sb-card) px-4 py-[30px] large:rounded-[6px] large:flex-row large:flex-wrap large:gap-3 large:p-2.5" role="img" aria-label={`Reports by locality: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
      <div className="grid shrink-0 place-items-center py-6 large:px-2 large:py-3"> {/* Figma Graph: 24 px above and below the 141 px donut at Standard; from Large (fourth pass) a 119 px donut with 12 px above and below and 8 at the sides */}
        <ChartContainer config={config} className="size-[142px] large:size-[119px]">
          <PieChart>
            <Pie data={parts} dataKey="value" nameKey="label" innerRadius="59%" outerRadius="98.5%" paddingAngle={2} isAnimationActive={false} stroke="none">
              {parts.map((p, i) => <Cell key={p.label} fill={tone(i).color} fillOpacity={tone(i).opacity} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
      </div>
      <div className="w-full max-w-[240px] large:min-w-[190px] large:max-w-[340px] large:flex-1 large:p-2.5"> {/* Figma Data_Chart (fourth pass): 10 px around it from Large; its legend is at least 155 px wide, the row wraps under the donut when it does not fit */}
        <ul className="flex w-full flex-col gap-3 large:gap-2">
          {parts.map((p, i) => (
            <li key={p.label} className="flex items-center gap-2 text-body-sm">
              <Dot color={tone(i).color} opacity={tone(i).opacity} />
              <span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{p.label}</span>
              <span className="text-body-sm-strong tabular-nums text-(--fg-primary)">{p.value} · {Math.round((p.value / total) * 100)} %</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

type Col = { label: string; total: number; parts: number[] }

/** Stacked columns (Figma Answer Chart · Stacked Bars, owner's Figma 2026-12-05, third pass): the card fills the room left, the columns share the width (each bar is its column minus 8 px at each side), the total over each stack, the second category on top, 2 px between the two, the names under them from Large only, the legend in a wrapping row. */
function Stacked({ cols, cats }: { cols: Col[]; cats: string[] }) {
  const max = Math.max(1, ...cols.map((c) => c.total))
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-[8px] bg-(--sb-card) px-2.5 py-4 [--cat-0:var(--neutral-200)] [--cat-1:linear-gradient(135deg,var(--neutral-300)_0_9.375%,var(--neutral-600)_0_46.875%,var(--neutral-300)_0_59.375%,var(--neutral-600)_0_96.875%,var(--neutral-300)_0)_0_0/8px_8px] large:rounded-[6px] large:p-2.5">
      <div className="flex w-full flex-1 flex-col gap-3 p-1 large:p-4" role="img" aria-label={`Reports by category: ${cols.map((c) => `${c.label} ${c.total}`).join(', ')}`}>
        <div className="flex min-h-[172px] flex-1 gap-2 p-2 large:min-h-[148px]">
          {cols.map((c) => (
            <div key={c.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-body font-medium tabular-nums text-(--fg-primary)">{c.total}</span>
              <div className="flex w-full flex-col-reverse gap-0.5 px-2 large:mx-auto large:w-8 large:px-0" style={{ height: `calc((100% - 30px) * ${c.total / max})` }}>
                {c.parts.map((v, i) => v > 0 && <span key={i} className="min-h-1 rounded-[4px]" style={{ flex: v, background: CATEGORY_TONE[i % CATEGORY_TONE.length] }} />)}
              </div>
              <span className="hidden max-w-full truncate text-caption text-(--fg-secondary) large:block">{c.label}</span>
            </div>
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 p-1">
          {cats.map((name, i) => (
            <li key={name} className="flex min-w-36 items-center gap-2 text-body-sm text-(--fg-secondary) last:min-w-0">
              <Dot color={CATEGORY_TONE[i % CATEGORY_TONE.length]} />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function ChartSidebar({ highlights, incidents, localities, categories, shown = true, delay = 0 }: { shown?: boolean; delay?: number; highlights: ReactNode; incidents: Incident[]; localities: { code: number; name: string }[]; categories: { code: string; name: string }[] }) {
  const { donut, cols, cats } = useMemo(() => {
    const name = new Map(localities.map((l) => [l.code, l.name]))
    const cat = categories.map((c) => c.code)
    const by = new Map<number, number[]>() // locality -> reports per category
    for (const i of incidents) {
      const row = by.get(i.locality_code) ?? cat.map(() => 0)
      const k = cat.indexOf(i.category)
      if (k >= 0) row[k]++
      by.set(i.locality_code, row)
    }
    const ranked = [...by].map(([code, parts]) => ({ label: name.get(code) ?? String(code), parts, total: sum(parts) })).sort((a, b) => b.total - a.total)
    const top = ranked.slice(0, 4).map((r) => ({ label: r.label, value: r.total }))
    return { donut: [...top, { label: 'Others', value: sum(ranked.slice(4).map((r) => r.total)) }].filter((p) => p.value > 0), cols: ranked.slice(0, 5) as Col[], cats: categories.map((c) => c.name) }
  }, [incidents, localities, categories])
  const ref = useSlide<HTMLElement>(shown, delay) // slides out to the right when the Filters open or the header button collapses it, and back in (owner, 2026-12-05)
  return (
    <aside ref={ref} inert={!shown} data-float="right" aria-label="Charts" className="absolute inset-y-0 right-0 z-20 hidden w-(--chart-w) bg-(--neutral-900) shadow-[inset_0_0_0_1px_var(--neutral-700)] large:shadow-[inset_1px_0_0_0_var(--neutral-600)] large:[--text-subtitle:16px] large:[--text-stat:24px] desk:block">
      <ScrollArea className="h-full" viewportClassName="[&>div]:!block [&>div]:h-full">
        <div className="flex min-h-full flex-col gap-4 py-6">
          <Section title="Localities highlights" bodyClass="large:py-1">
            <div className="grid grid-cols-2 gap-2 [--stat-fill:var(--sb-card)] [--stat-line:transparent] [--stat-px:16px] [--stat-pt:16px] [--stat-pb:12px] [--stat-gap:0px] large:[--stat-gap:4px] max-large:[&_[data-stat=trend]]:size-4! max-large:[&_[data-stat=trend]_svg]:size-3! [&>*]:min-w-[120px] [&>:nth-child(n+5)]:hidden [&_[data-stat=unit]]:hidden max-large:[&_[data-stat=graph]]:hidden!"> {/* the sidebar's Stat Cards (owner's Figma, 2026-12-05, third pass): four, two per row, neutral-700 line, never the "Reports" caption; Standard: name + the small trend mark (16 px box, 12 px arrow), no graph, 0 between header and numbers; from Large: the 24 px trend mark and the graph, 10 px between them; at least 120 px wide. The sidebar is 450 px at Large and Extra large, and at Extra large it keeps the Large sizes (the Figma frame sets the Large mode on it): subtitle 16 (label), stat number 24 at Large and Extra large (owner's Figma V3, 2026-12-06; Extra large had been forced to Large sizes 14 / 18 by an override, so its numbers never grew) */}{highlights}</div>
          </Section>
          {donut.length > 0 && <Section title="Top localities" bodyClass="py-1">{TOP_AS_BARS ? <Ranked parts={donut} /> : <Donut parts={donut} />}</Section>}
          {cols.length > 0 && <Section title="Reports by category" bodyClass="py-1"><Stacked cols={cols} cats={cats} /></Section>}
        </div>
      </ScrollArea>
    </aside>
  )
}
