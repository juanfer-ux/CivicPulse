import { useState, type ReactNode } from 'react'
import { DotsSixVertical, HandGrabbing, Sparkle } from '@phosphor-icons/react'
import { Avatar } from '@/components/ui/avatar'
import { CountBadge } from '@/components/ui/chip'

/** Open /#module-authors (no sign-in): ways to show who made a module, and when, on the cards of the AI modules shelf (owner, 2026-12-08). Every card drags as a whole to the drop box at the bottom right. People and dates are made up; initials stand in until there are photos (`Avatar` takes `src`). */

type Mod = { title: string; by?: string; date?: string } // no `by`: a default module, made by Civic Pulse AI
const MODS: Mod[] = [
  { title: 'Did actions hold?', date: '1 Dec' },
  { title: 'Nearby recurrences', date: '1 Dec' },
  { title: 'Reports on a calendar', by: 'Laura Gómez', date: '6 Dec' },
  { title: 'Reports by time of day around schools and bus stops', by: 'Jose Ramírez', date: '2 Dec' }, // two lines
]
const who = (m: Mod) => m.by ?? 'Civic Pulse AI'
const when = (m: Mod) => m.date ?? 'Built in'

export const Face = ({ m, className = '' }: { m: Mod; className?: string }) => m.by
  ? <Avatar size="sm" name={m.by} className={`border-(--cobalt-500) bg-(--cobalt-900) ${className}`} />
  : <span role="img" aria-label="Civic Pulse AI" className={`grid size-6 shrink-0 place-items-center rounded-full border border-(--neutral-600) bg-(--neutral-900) text-(--cobalt-200) ${className}`}><Sparkle weight="fill" className="fill-stroke size-4" aria-hidden /></span>

/** On pointing or focusing: the drag mark in the middle of the box it sits in. */
const Grab = () => <span className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden><DotsSixVertical className="size-6 text-(--fg-primary)" /></span>

/** F and G: the whole card answers the pointer. */
export const DragOver = () => (
  <span className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-(--neutral-800)/95 text-caption-medium text-(--fg-primary) opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden>
    <HandGrabbing className="size-6" />Drag to the map
  </span>
)

/** Everything inside one 170 px card: the name on top, the byline at the bottom, room for a preview between. */
const Inside = ({ m, children }: { m: Mod; children: ReactNode }) => (
  <span className="relative flex h-[128px] w-full flex-col justify-between overflow-hidden rounded-md bg-[#19191f] p-3 group-hover:bg-(--neutral-800)">
    <span className="line-clamp-2 text-caption-medium text-(--fg-secondary)">{m.title}</span>
    <span className="flex items-center gap-2">
      <span className="flex -space-x-1.5">
        <Face m={{ title: m.title }} />
        {m.by && <Face m={m} />}
      </span>
      <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{m.by?.split(' ')[0] ?? 'Built in'}</span>
      <CountBadge className="ml-auto">{m.date}</CountBadge>
    </span>
    {children}
  </span>
)

const Box = ({ children, h = 'h-[83px]' }: { children?: ReactNode; h?: string }) => (
  <span className={`relative block w-full rounded-md bg-[#19191f] ${h}`}>
    {children}
    <Grab />
  </span>
)
const Title = ({ m }: { m: Mod }) => <span className="line-clamp-2 text-caption text-(--fg-tertiary)">{m.title}</span>

const OPTIONS: { name: string; note: string; card: (m: Mod) => ReactNode }[] = [
  {
    name: 'A · Byline under the name',
    note: 'Face, name and date in a second line. Everything is readable at a glance; the card grows a little.',
    card: (m) => (
      <>
        <Box />
        <Title m={m} />
        <span className="mt-1 flex items-center gap-2">
          <Face m={m} />
          <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{who(m).split(' ')[0]} · {when(m)}</span>
        </span>
      </>
    ),
  },
  {
    name: 'B · Face on the preview',
    note: 'Only the face and the date, in the corners of the box. The quietest; the name shows on pointing at the face.',
    card: (m) => (
      <>
        <Box>
          <span className="absolute right-2 bottom-2" title={who(m)}><Face m={m} /></span>
          <span className="absolute bottom-2.5 left-2 text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{when(m)}</span>
        </Box>
        <Title m={m} />
      </>
    ),
  },
  {
    name: 'C · Author first',
    note: 'The person leads, like a shared post. Best when you pick a module because of who made it.',
    card: (m) => (
      <span className="flex flex-col gap-2 rounded-md border border-(--neutral-700) p-2">
        <span className="flex items-center gap-2">
          <Face m={m} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-caption-medium text-(--fg-secondary)">{who(m)}</span>
            <span className="text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{when(m)}</span>
          </span>
        </span>
        <Box h="h-[72px]" />
        <Title m={m} />
      </span>
    ),
  },
  {
    name: 'D · AI made it, a person added it',
    note: 'Keeps the two facts apart: the sparkle says the AI built it, the face says who added it. Matches the module’s “Created by AI” note.',
    card: (m) => (
      <>
        <Box />
        <Title m={m} />
        <span className="mt-1 flex items-center gap-2">
          <span className="flex -space-x-1.5">
            <Face m={{ title: m.title }} />
            {m.by && <Face m={m} />}
          </span>
          <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{m.by ? `${m.by.split(' ')[0]} · ${m.date}` : 'Built in'}</span>
        </span>
      </>
    ),
  },
  {
    name: 'E · All inside, icon in the middle',
    note: 'Name, sparkle, face and date inside one card. Pointing lightens it and shows the drag mark in the middle; the information stays readable.',
    card: (m) => <Inside m={m}><Grab /></Inside>,
  },
  {
    name: 'F · All inside, whole card answers',
    note: 'Same card. Pointing covers it with a hand and “Drag to the map”: the clearest invitation, but it hides the information while you point.',
    card: (m) => (
      <Inside m={m}>
        <DragOver />
      </Inside>
    ),
  },
  {
    name: 'G · Title first, author last',
    note: 'The bordered card of C turned around: name on top, preview in the middle, author at the bottom with the date in the corner. Pointing shows the hand, as in F.',
    card: (m) => (
      <span className="relative flex flex-col gap-2 overflow-hidden rounded-md border border-(--neutral-700) p-2">
        <span className="line-clamp-2 min-h-[2lh] text-caption-medium text-(--fg-secondary)">{m.title}</span>
        <span className="block h-[72px] w-full rounded-md bg-[#19191f]" />
        <span className="flex items-center gap-2">
          <span className="flex -space-x-1.5">
            <Face m={{ title: m.title }} />
            {m.by && <Face m={m} />}
          </span>
          <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{m.by?.split(' ')[0] ?? 'Built in'}</span>
          <CountBadge className="ml-auto">{m.date}</CountBadge>
        </span>
        <DragOver />
      </span>
    ),
  },
]

export function ModuleAuthorsGallery() {
  const [dropped, setDropped] = useState<string[]>([])
  const add = (title: string) => setDropped((d) => (d.includes(title) ? d : [...d, title]))
  return (
    <main className="flex min-h-screen flex-col gap-8 bg-(--neutral-900) p-6 text-(--fg-primary)">
      {OPTIONS.map((o) => (
        <section key={o.name} aria-label={o.name} className="flex flex-col gap-2">
          <h2 className="text-body-sm-medium">{o.name}</h2>
          <p className="text-body-sm text-(--fg-secondary)">{o.note}</p>
          <ul className="flex w-max items-start gap-4 rounded-md border border-(--neutral-700) bg-(--neutral-900) p-4 shadow-lg">
            {MODS.map((m) => (
              <li key={m.title}>
                <button type="button" draggable onDragStart={(e) => e.dataTransfer.setData('text', m.title)} onClick={() => add(m.title)} aria-label={`Add ${m.title} to the map`} className="group flex w-[170px] cursor-grab flex-col gap-1 rounded-md text-left select-none active:cursor-grabbing">
                  {o.card(m)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.getData('text')) }} className="fixed right-6 bottom-6 flex min-h-[140px] w-[260px] flex-col items-center justify-center gap-1 rounded-md border border-dashed border-(--cobalt-300) bg-(--neutral-900) p-4 text-body-sm">
        {dropped.length ? dropped.map((t) => <span key={t}>{t}</span>) : 'Drop a card here'}
        {dropped.length > 0 && <button type="button" onClick={() => setDropped([])} className="mt-2 cursor-pointer text-caption text-(--fg-tertiary) underline">Clear</button>}
      </div>
    </main>
  )
}
