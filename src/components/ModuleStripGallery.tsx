import { useState, type ReactNode } from 'react'
import { stripColumns } from '@/lib/modules'

/** Open /#module-strip (no sign-in): how a module made for the narrow column lays out when someone docks it in the wide bottom strip (owner, 2026-12-08). Data is made up. */

const bars = (list: [string, string, number, string][]) => list.map(([name, value, share, note]) => (
  <li key={name} className="flex min-w-0 flex-col gap-1.5">
    <span className="flex items-baseline gap-2 text-body-sm"><span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{name}</span><span className="text-body-sm-medium">{value}</span></span>
    <span className="block h-1 rounded-[1.5px] bg-(--neutral-800)"><span className="block h-full rounded-[1px] bg-(--neutral-300)" style={{ width: `${share}%` }} /></span>
    <span className="truncate text-caption text-(--fg-tertiary)">{note}</span>
  </li>
))
const facts = (list: [string, string][]) => list.map(([k, v]) => (
  <li key={k} className="flex min-w-0 flex-col gap-0.5 border-l border-(--neutral-600) pl-3"><span className="truncate text-caption text-(--fg-tertiary)">{k}</span><span className="truncate text-body-sm-medium">{v}</span></li>
))
const feed = (list: [string, string][]) => list.map(([when, text]) => (
  <li key={when} className="flex min-w-0 flex-col gap-1"><span className="text-caption text-(--fg-tertiary)">{when}</span><span className="line-clamp-2 text-body-sm text-(--fg-secondary)">{text}</span></li>
))

/** `min`: how narrow one column may be, by kind of content. */
export const CASES: { title: string; kind: string; min: number; items: ReactNode[] }[] = [
  { title: 'Nearby recurrences', kind: 'Rows with a bar · at least 240', min: 240, items: bars([['Cl 6 con Cra 9', '1.1 km', 66, '2 returns · Active'], ['Dg 19A #19', '1.9 km', 66, '2 returns · Active'], ['Cl 45A Entre Cra 28 y Av. Cra 30', '4.2 km', 66, '2 returns · Active'], ['Cra 13 #62-40', '5.7 km', 100, '3 returns · Monitoring']]) },
  { title: 'Did actions hold?', kind: 'Rows with a bar, only two of them', min: 240, items: bars([['Tow', '3 days', 30, '15 Nov · then it came back'], ['Warning', '10 days', 100, '8 Nov · no report since']]) },
  { title: 'Vehicles seen here', kind: 'A long list, ten rows', min: 240, items: bars(['FIC 211', 'BTR 904', 'KLM 330', 'HDS 018', 'PQA 552', 'ZXC 101', 'MNB 777', 'QWE 245', 'RTY 610', 'UIO 489'].map((p, i) => [p, `${10 - i} reports`, 100 - i * 9, `last seen ${20 - i} Nov`])) },
  { title: 'Key facts', kind: 'Label and value · at least 120', min: 120, items: facts([['First reported', '3 Nov'], ['Last reported', '6 Dec'], ['Returns', '4'], ['Reports', '18'], ['Interventions', '3'], ['Locality', 'Teusaquillo'], ['Category', 'Obstructive parking'], ['Status', 'Active']]) },
  { title: 'What reports say', kind: 'Short texts · at least 260', min: 260, items: feed([['6 Dec, 5:10 PM', 'A truck is parked across the ramp again and wheelchairs have to go into the road.'], ['3 Dec, 6:02 PM', 'Same corner, two cars on the sidewalk next to the school gate.'], ['27 Nov, 12:40 PM', 'Delivery van blocking the crossing at lunch.'], ['24 Nov, 5:55 PM', 'Cars on both sides, the bus cannot turn.']]) },
]

export const Card = ({ title, width, children, today }: { title: string; width: number; children: ReactNode; today?: boolean }) => (
  <div className="flex h-[224px] flex-col overflow-hidden rounded-md border border-(--neutral-600) bg-(--neutral-900)" style={{ width }}>
    <div className={`flex shrink-0 px-4 pt-3 pb-3 ${today ? 'flex-col gap-1' : 'items-baseline gap-3'}`}>
      <h3 className="shrink-0 text-label text-(--fg-secondary)">{title}</h3>
      <span className="truncate text-caption-sm text-(--fg-tertiary)">Created by AI · check before acting</span>
    </div>
    <div className="min-h-0 flex-1 overflow-auto px-4 pb-4">{children}</div>
  </div>
)

const WIDTHS = [1460, 960, 640, 360]
const RULES = [
  'Everything on one line when each item keeps its minimum width (rows 240, facts 120, texts 260).',
  'When it does not fit, even rows: four items go 2 + 2. Text and details never shrink or hide.',
  'The columns always share the whole width, also with only two items.',
  'Order goes left to right, then down: the most important first.',
  'More than fits in the strip’s height scrolls inside the card.',
  'In the strip, the title and the AI note share one line, to give the height back to the content.',
  'Charts over time (timelines, calendars) are not this: they take the whole width.',
]

export function ModuleStripGallery() {
  const [width, setWidth] = useState(WIDTHS[0])
  return (
    <main className="flex min-h-screen flex-col gap-6 bg-(--neutral-900) p-6 text-(--fg-primary)">
      <ol className="list-decimal pl-5 text-body-sm text-(--fg-secondary)">{RULES.map((r) => <li key={r}>{r}</li>)}</ol>
      <div className="flex items-center gap-2 text-body-sm">
        Strip width
        {WIDTHS.map((w) => <button key={w} type="button" aria-pressed={w === width} onClick={() => setWidth(w)} className="h-8 cursor-pointer rounded-sm border border-(--neutral-600) px-3 aria-pressed:border-(--neutral-100)">{w}</button>)}
      </div>
      {CASES.map((c) => (
        <section key={c.title} aria-label={c.title} className="flex flex-col gap-2">
          <h2 className="text-body-sm-medium">{c.title} <span className="text-(--fg-tertiary)">· {c.kind}</span></h2>
          <p className="text-caption text-(--fg-tertiary)">Today</p>
          <Card title={c.title} width={width} today><ul className="grid grid-cols-2 content-start gap-x-6 gap-y-3">{c.items}</ul></Card>
          <p className="text-caption text-(--fg-tertiary)">With the rules</p>
          <Card title={c.title} width={width}><ul className="grid content-start gap-x-6 gap-y-4" style={{ gridTemplateColumns: `repeat(${stripColumns(width - 34, c.items.length, c.min)}, minmax(0, 1fr))` }}>{c.items}</ul></Card>
        </section>
      ))}
    </main>
  )
}
