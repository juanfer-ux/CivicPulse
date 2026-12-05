import { useMemo, type ReactNode } from 'react'
import { Car } from '@phosphor-icons/react'
import { Cell, Pie, PieChart } from 'recharts'
import { Button } from '@/components/ui/button'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { ScrollArea } from '@/components/ui/scroll-area'
import { donutTone } from '@/lib/donutTones'
import type { Incident } from '@/lib/incidents'

/**
 * Chart Sidebar (owner's Figma, 2026-12-05: Landing Standard 1440, Large 1800, Extra large 2560): a column flush with the map area's right edge, shown while nothing is open. Three sections, the same at every size, sized by the tier: 300 / 400 / 550 px (`--chart-w`, index.css).
 * 1. Localities highlights: the Stat Cards, two per row (4 at Standard and Large, 6 from Extra large).
 * 2. Top localities: a donut of the four busiest and "Others", with its legend (under the donut at Standard, beside it from Large).
 * 3. Reports by category: stacked columns for the five busiest localities.
 * Each title row has the Figma ghost small "Button" at the right (owner, 2026-12-05); it has no action yet.
 */
const config = { value: { label: 'Reports', color: 'var(--cobalt-300)' } } satisfies ChartConfig
const CATEGORY_TONE = ['var(--cobalt-200)', 'var(--cobalt-400)'] // the two categories, as the Figma legend dots
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="px-5 large:py-2">
      <div className="flex h-10 items-center justify-between gap-2 py-1"> {/* Figma Case Actions (owner's Figma, 2026-12-05): the title, body-sm-medium in `tertiary`, and a ghost small Button at the right, label "Button" for now, no action yet */}
        <h2 className="min-w-0 truncate text-body-sm-medium text-(--fg-tertiary)">{title}</h2>
        <Button type="button" variant="ghost" size="sm">Button</Button>
      </div>
      <div className="py-2">{children}</div>
    </section>
  )
}

function Dot({ color, opacity = 1 }: { color: string; opacity?: number }) {
  return <span className="size-2 shrink-0 rounded-full" style={{ background: color, opacity }} />
}

function Donut({ parts }: { parts: { label: string; value: number }[] }) {
  const total = sum(parts.map((p) => p.value))
  return (
    <div className="flex flex-col items-center gap-6 rounded-[6px] border border-(--neutral-700) bg-(--surface) px-4 py-[30px] large:flex-row large:flex-wrap large:justify-center large:px-[18px]" role="img" aria-label={`Reports by locality: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
      <div className="relative grid shrink-0 place-items-center large:w-41 large:p-3">
        <ChartContainer config={config} className="size-[131px]">
          <PieChart>
            <Pie data={parts} dataKey="value" nameKey="label" innerRadius={37} outerRadius={61} paddingAngle={2} isAnimationActive={false} stroke="none">
              {parts.map((p, i) => <Cell key={p.label} fill={donutTone(i).color} fillOpacity={donutTone(i).opacity} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
        <Car className="absolute size-8 text-(--neutral-300)" aria-hidden />
      </div>
      <ul className="flex w-full flex-col gap-3 large:w-auto large:max-w-[320px] large:min-h-[131px] large:min-w-[155px] large:flex-1 large:justify-between large:gap-1 xlarge:px-2.5">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2 text-body-sm">
            <Dot color={donutTone(i).color} opacity={donutTone(i).opacity} />
            <span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{p.label}</span>
            <span className="text-body-sm-strong tabular-nums text-(--fg-primary)">{p.value} · {Math.round((p.value / total) * 100)} %</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

type Col = { label: string; total: number; parts: number[] }

/** Stacked columns (Figma Answer Chart · Stacked Bars): the total over each stack, the second category on top, 2 px between the two, a 4 px radius. */
function Stacked({ cols, cats }: { cols: Col[]; cats: string[] }) {
  const max = Math.max(1, ...cols.map((c) => c.total))
  return (
    <div className="flex flex-col gap-2 rounded-[8px] border border-(--neutral-700) bg-(--surface) px-5 py-4 large:gap-1 large:rounded-[6px] large:p-2.5">
      <div className="flex flex-col gap-3 px-1 py-2.5 large:py-1" role="img" aria-label={`Reports by category: ${cols.map((c) => `${c.label} ${c.total}`).join(', ')}`}>
        <div className="flex gap-2 py-2">
          {cols.map((c) => (
            <div key={c.label} className="flex h-[125px] min-w-0 flex-1 flex-col items-center justify-end gap-1.5 large:h-[148px]">
              <span className="text-body-sm-strong tabular-nums text-(--fg-primary)">{c.total}</span>
              <div className="flex w-full max-w-10 flex-col-reverse gap-0.5" style={{ height: `calc((100% - 53px) * ${c.total / max})` }}>
                {c.parts.map((v, i) => v > 0 && <span key={i} className="min-h-1 rounded-[4px]" style={{ flex: v, background: CATEGORY_TONE[i % CATEGORY_TONE.length] }} />)}
              </div>
              <span className="max-w-full truncate text-caption text-(--fg-secondary)">{c.label}</span>
            </div>
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 large:flex-col large:p-1">
          {cats.map((name, i) => (
            <li key={name} className="flex items-center gap-2 text-body-sm text-(--fg-secondary)">
              <Dot color={CATEGORY_TONE[i % CATEGORY_TONE.length]} />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function ChartSidebar({ highlights, incidents, localities, categories }: { highlights: ReactNode; incidents: Incident[]; localities: { code: number; name: string }[]; categories: { code: string; name: string }[] }) {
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
  return (
    <aside data-float="right" aria-label="Charts" className="absolute inset-y-0 right-0 z-20 hidden w-(--chart-w) bg-(--neutral-900) shadow-[inset_0_0_0_1px_var(--neutral-700)] large:shadow-[inset_1px_0_0_0_var(--neutral-700)] desk:block">
      <ScrollArea className="h-full" viewportClassName="[&>div]:!block">
        <div className="flex flex-col large:gap-5 large:py-4">
          <Section title="Localities highlights">
            <div className="grid grid-cols-2 gap-2 [--stat-line:var(--neutral-700)] [--stat-gap:0px] xlarge:[--stat-gap:4px] max-large:[&_[data-stat=trend]]:size-4! max-large:[&_[data-stat=trend]_svg]:size-3! [&>*]:min-w-[120px] xlarge:[&>*]:min-w-[175px] max-xlarge:[&>:nth-child(n+5)]:hidden [&_[data-stat=unit]]:hidden max-large:[&_[data-stat=graph]]:hidden! large:max-xlarge:[&_[data-stat=trend]]:hidden"> {/* the sidebar's Stat Cards: neutral-700 line (owner's Figma, 2026-12-05) instead of the card's own neutral-600; the fill is the card's own neutral-800. Parts shown per tier (owner's Figma, 2026-12-05): never the "Reports" caption; Standard: name + the small trend mark (16 px box, 12 px arrow, Figma Stat Trend size=small), no graph; Large: graph, no trend mark; Extra large: both, with the 24 px trend mark and 4 px between header and numbers. Card padding is the component's own (16 + the 1 px line; the 20 px sides of the earlier frames went back to 16), at least 120 px wide (175 from Extra large), Figma instance overrides */}{highlights}</div>
          </Section>
          {donut.length > 0 && <Section title="Top localities"><Donut parts={donut} /></Section>}
          {cols.length > 0 && <Section title="Reports by category"><Stacked cols={cols} cats={cats} /></Section>}
        </div>
      </ScrollArea>
    </aside>
  )
}
