import { useState, type ReactNode } from 'react'
import { Cube } from '@phosphor-icons/react'
import { DragOver, Face } from '@/components/ModuleAuthorsGallery'
import { CountBadge } from '@/components/ui/chip'
import { ModuleThumbnail } from '@/components/modules/ModuleThumbnail'

/** Open /#module-previews (no sign-in): where a module's preview can show when it does not fit in its 170 px shelf card (owner, 2026-12-08). Point at or focus a card. No popover on top of the shelf's own rollover in any of them. Data is made up. */

const rows = (list: [string, string, number][]) => (
  <span className="flex flex-col gap-3">
    {list.map(([name, value, n]) => (
      <span key={name} className="flex flex-col gap-1 text-body-sm">
        <span className="flex justify-between gap-3"><span className="truncate text-(--fg-secondary)">{name}</span><span className="shrink-0">{value}</span></span>
        <span className="h-1 rounded-[1px] bg-(--neutral-300)" style={{ width: `${n}%` }} />
      </span>
    ))}
  </span>
)
const MODS: { title: string; by?: string; date: string; preview: ReactNode }[] = [
  { title: 'Did actions hold?', date: '8 Dec', preview: rows([['Warning notice', '12 days', 40], ['Tow request', '31 days', 100], ['Patrol visit', '5 days', 16]]) },
  { title: 'Nearby recurrences', date: '8 Dec', preview: rows([['Calle 53 # 21', '120 m', 25], ['Carrera 19 # 50', '260 m', 55], ['Calle 57 # 17', '470 m', 100]]) },
  { title: 'Reports on a calendar', by: 'Laura Gómez', date: '6 Dec', preview: <span className="grid grid-cols-7 gap-1">{Array.from({ length: 35 }, (_, i) => <span key={i} className={`h-4 rounded-[2px] ${[3, 9, 10, 16, 23, 24, 31].includes(i) ? 'bg-(--neutral-300)' : 'bg-(--neutral-700)'}`} />)}</span> },
  { title: 'Reports by time of day', by: 'Jose Ramírez', date: '2 Dec', preview: <span className="flex h-24 items-end gap-1">{[10, 8, 15, 40, 55, 30, 25, 45, 90, 100, 60, 20].map((h, i) => <span key={i} className="flex-1 rounded-[1px] bg-(--neutral-300)" style={{ height: `${h}%` }} />)}</span> },
]
type Mod = (typeof MODS)[number]

const Panel = ({ m, className = '' }: { m: Mod; className?: string }) => (
  <span className={`flex w-[260px] flex-col gap-3 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-3 ${className}`}>
    <span className="text-body-sm-medium text-(--fg-primary)">{m.title}</span>
    {m.preview}
  </span>
)

type Layout = 'map' | 'grow'
const OPTIONS: { id: Layout; name: string; note: string }[] = [
  { id: 'map', name: 'C · Ghost on the map, where it will dock', note: 'Pointing draws the module, faded and dashed, in the place it will take. Shows both what it is and where it goes; the shelf does not change. My pick.' },
  { id: 'grow', name: 'D · The card itself grows', note: 'The pointed card stretches upward and the others stay. Closest to the card, but the shelf’s outline moves.' },
]

const Lines = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <span key={i} className="h-2 rounded-full bg-(--neutral-700)" style={{ width: `${[92, 78, 86, 54][i % 4]}%` }} />)}</>

/** A still picture of an open recurrence at 1880 × 1000: header, agent panel, map with the Overview, History floating at the right and the AI modules button. */
const Screen = ({ children }: { children: ReactNode }) => (
  <div className="flex h-[1000px] w-full flex-col overflow-hidden rounded-md border border-(--neutral-700)">
    <div className="flex h-14 shrink-0 items-center border-b border-(--neutral-500) bg-(--neutral-900) px-4 text-body-sm-medium">Civic Pulse</div>
    <div className="flex min-h-0 flex-1">
      <div className="flex w-[34%] shrink-0 flex-col border-r border-(--neutral-500) bg-(--neutral-900)">
        <div className="flex h-[45px] items-center border-b border-(--neutral-700) bg-(--neutral-800) px-4 text-body-sm-medium">Calle 53 # 21</div>
        <div className="flex flex-1 flex-col justify-end gap-3 p-6">
          <Lines n={10} />
          <span className="mt-3 flex h-[52px] items-center rounded-lg bg-(--neutral-700) px-4 text-body text-(--fg-tertiary)">Ask Civic Pulse</span>
        </div>
      </div>
      <div className="relative min-w-0 flex-1 bg-[#19191f] bg-[repeating-linear-gradient(60deg,transparent_0_88px,#2b2b36_88px_96px),repeating-linear-gradient(-30deg,transparent_0_132px,#363644_132px_142px)]">
        <div className="absolute top-1.5 left-1.5 flex h-[420px] w-[300px] flex-col gap-3 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-4">
          <span className="text-body-sm text-(--fg-tertiary)">Recurrence overview</span>
          <Lines n={4} />
          <span className="h-[150px] rounded-md bg-(--neutral-800)" />
          <Lines n={5} />
        </div>
        <div className="absolute top-1.5 right-1.5 bottom-1.5 flex w-[360px] flex-col gap-3 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-4">
          <span className="text-body-sm-medium">History</span>
          {Array.from({ length: 5 }, (_, i) => <span key={i} className="flex flex-col gap-2 border-t border-(--neutral-700) pt-3"><Lines n={3} /></span>)}
        </div>
        <span className="absolute bottom-1.5 left-1.5 flex h-11 items-center gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-600) px-5 text-body-sm">My AI modules</span>
        {children}
      </div>
    </div>
  </div>
)

function Demo({ id }: { id: Layout }) {
  const [at, setAt] = useState<number | null>(null)
  const m = MODS[at ?? 0]
  return (
    <Screen>
      {id === 'map' && at != null && <Panel m={m} className="absolute top-[440px] left-1.5 z-10 w-[300px] border-dashed border-(--cobalt-300) opacity-80" />}
      <div onMouseLeave={() => setAt(null)} className="absolute bottom-[56px] left-1.5 z-20 flex gap-4 rounded-md border border-(--neutral-700) bg-(--neutral-900) p-4 shadow-lg">
        <div className="flex flex-col gap-4">
          <ul className="flex items-end gap-4">
            {MODS.map((mod, i) => (
              <li key={mod.title}>
                <button type="button" onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} className={`group relative flex w-[170px] cursor-grab flex-col gap-2 overflow-hidden rounded-md border p-2 text-left ${at === i ? 'border-(--neutral-500)' : 'border-(--neutral-700)'}`}>
                  <span className="line-clamp-2 min-h-[2lh] text-caption-medium text-(--fg-secondary)">{mod.title}</span>
                  <span className={`flex w-full flex-col items-stretch justify-center overflow-hidden rounded-md bg-[#19191f] ${id === 'grow' && at === i ? 'min-h-[190px] p-2' : 'h-[72px]'}`}>{id === 'grow' && at === i ? mod.preview : <Cube className="size-8 self-center text-(--neutral-400)" aria-hidden />}</span>
                  <span className="flex w-full items-center gap-2">
                    <span className="flex -space-x-1.5">
                      <Face m={{ title: mod.title }} />
                      {mod.by && <Face m={mod} />}
                    </span>
                    <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{mod.by?.split(' ')[0] ?? 'Built in'}</span>
                    <CountBadge className="ml-auto">{mod.date}</CountBadge>
                  </span>
                  {id === 'map' && <DragOver />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Screen>
  )
}

const MODS_OPEN = [
  { type: 'held', title: 'Did actions hold?', date: '8 Dec', by: undefined },
  { type: 'nearby', title: 'Nearby recurrences', date: '8 Dec', by: undefined },
  { type: 'timeline-calendar', title: 'Reports on a calendar', date: '6 Dec', by: 'Laura Gómez' },
  { type: 'timeline-time', title: 'Reports by time of day', date: '2 Dec', by: 'Jose Ramírez' },
] as const

export function ModulePreviewGallery() {
  return (
    <main className="flex min-h-screen flex-col gap-8 bg-(--neutral-900) p-6 text-(--fg-primary)">
      {[120, 140, 160].map((h) => (
        <section key={h} aria-label={`Always open, ${h} px box`} className="flex flex-col gap-2">
          <h2 className="text-body-sm-medium">Always open · {h} px box</h2>
          <ul className="flex w-max items-start gap-4 rounded-md border border-(--neutral-700) p-4">
            {MODS_OPEN.map((mod) => (
              <li key={mod.type}>
                <button type="button" aria-label={`Add ${mod.title} to the map`} className="group relative flex w-[170px] cursor-grab flex-col gap-2 overflow-hidden rounded-md border border-(--neutral-700) p-2 text-left">
                  <span className="line-clamp-2 min-h-[2lh] text-caption-medium text-(--fg-secondary)">{mod.title}</span>
                  <span className="flex w-full rounded-md bg-[#19191f] p-2" style={{ height: h }}><ModuleThumbnail type={mod.type} /></span>
                  <span className="flex w-full items-center gap-2">
                    <span className="flex -space-x-1.5">
                      <Face m={{ title: mod.title }} />
                      {mod.by && <Face m={mod} />}
                    </span>
                    <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{mod.by?.split(' ')[0] ?? 'Built in'}</span>
                    <CountBadge className="ml-auto">{mod.date}</CountBadge>
                  </span>
                  <DragOver />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {OPTIONS.map((o) => (
        <section key={o.id} aria-label={o.name} className="flex flex-col gap-2">
          <h2 className="text-body-sm-medium">{o.name}</h2>
          <p className="text-body-sm text-(--fg-secondary)">{o.note}</p>
          <Demo id={o.id} />
        </section>
      ))}
    </main>
  )
}
