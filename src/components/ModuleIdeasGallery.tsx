import { useState, type DragEvent } from 'react'
import { ChartBar, DotsSixVertical, Plus, Sparkle, X } from '@phosphor-icons/react'
import { MODULES, type ModuleType } from '@/lib/modules'

/** Open /#module-ideas (no sign-in): ways "My AI modules" could show and be put on the map (owner, 2026-12-08; A was dropped). The module boxes are empty on purpose. One rule everywhere: only a grip drags, so nothing starts moving by accident; a click does the same for keyboard users. */

const TYPES = (Object.keys(MODULES) as ModuleType[]).slice(0, 4)
const IDEAS = [
  { id: 'b', name: 'B · Shelf from the button', note: 'Point at the button and the shelf unfolds right under it. Drag a module by its grip: the shelf steps aside, so every corner can take it, and closes when you leave it.' },
  { id: 'c', name: 'C · Side rail', note: 'Point at an icon: the preview comes out. Drag it by “Drag to a corner” and the four corners light up, or click the preview to use the first free one. A dot on the rail means it is on the map.' },
  { id: 'd', name: 'D · Pin to the place', note: 'Point at a name to see the module. Click it to pin, or drag the preview by its grip to a place. A pinned card moves only by its title bar.' },
] as const
type Idea = (typeof IDEAS)[number]['id']
const SPOTS = [['left-3', 'top'], ['right-3', 'top'], ['left-3', 'bottom'], ['right-3', 'bottom']] as const

type Handle = { draggable: true; onDragStart: (e: DragEvent<HTMLElement>) => void; onDragEnd: () => void }

const Box = ({ h = 'h-[83px]' }: { h?: string }) => <span className={`block w-full rounded-md bg-(--neutral-800) ${h}`} aria-hidden />

function Card({ type, onRemove, handle }: { type: ModuleType; onRemove: () => void; handle?: Handle }) {
  return (
    <span className="flex w-full flex-col gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-3 shadow-lg">
      <span className="flex items-center justify-between gap-2 text-body-sm-medium">
        <span {...handle} className={`flex min-w-0 flex-1 items-center gap-1 ${handle ? 'cursor-grab' : ''}`}>
          {handle && <DotsSixVertical className="size-4 flex-none text-(--fg-tertiary)" aria-hidden />}
          {MODULES[type].title}
        </span>
        <button type="button" aria-label={`Remove ${MODULES[type].title}`} onClick={onRemove} className="cursor-pointer rounded-sm text-(--fg-tertiary) hover:text-(--fg-primary)"><X className="size-4" aria-hidden /></button>
      </span>
      <Box h="h-[120px]" />
    </span>
  )
}

function Stage({ idea }: { idea: Idea }) {
  const [spots, setSpots] = useState<(ModuleType | null)[]>([null, null, null, null]) // the four corners (B and C)
  const [drag, setDrag] = useState<ModuleType | null>(null)
  const [pins, setPins] = useState<Partial<Record<ModuleType, { x: number; y: number }>>>({}) // D, % of the map

  // The drag image is the whole card, not the little grip. The state changes a tick later: moving the source inside dragstart cancels the drag in Chrome.
  const source = (type: ModuleType): Handle => ({ draggable: true, onDragStart: (e) => { e.dataTransfer.setData('text', type); e.dataTransfer.setDragImage(e.currentTarget.parentElement!, 24, 16); setTimeout(() => setDrag(type)) }, onDragEnd: () => setDrag(null) })
  const take = (type: ModuleType) => setSpots((s) => s.map((t) => (t === type ? null : t)))
  const put = (type: ModuleType, at?: number) => setSpots((s) => {
    const next = s.map((t) => (t === type ? null : t))
    const i = at ?? next.indexOf(null)
    if (i >= 0) next[i] = type
    return next
  })
  const pin = (type: ModuleType, x: number, y: number) => setPins((p) => ({ ...p, [type]: { x, y } }))
  const removePin = (type: ModuleType) => setPins((p) => ({ ...p, [type]: undefined }))
  const preview = (type: ModuleType, onClick: () => void, grip: string, h?: string) => (
    <span key={type} className="flex w-full flex-col gap-1">
      <span {...source(type)} className="flex cursor-grab items-center gap-1 text-caption text-(--fg-secondary)"><DotsSixVertical className="size-4" aria-hidden />{grip}</span>
      <button type="button" aria-label={`Add ${MODULES[type].title}`} onClick={onClick} className="cursor-pointer rounded-md"><Box h={h} /></button>
    </span>
  )
  /** A preview that comes out on hover or focus, and stays (see-through) while its own module is being dragged. */
  const popover = (type: ModuleType, where: string, onClick: () => void) => (
    <span className={`absolute z-10 block w-[286px] ${where} ${drag === type ? 'pointer-events-none visible opacity-0' : 'invisible group-focus-within:visible group-hover:visible'}`}>
      <span className="flex flex-col gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-3 shadow-lg">
        <span className="text-body-sm-medium">{MODULES[type].title}</span>
        {preview(type, onClick, idea === 'c' ? 'Drag to a corner' : 'Drag to a place', 'h-[150px]')}
      </span>
    </span>
  )

  return (
    <div
      className="relative min-h-0 select-none flex-1 overflow-hidden rounded-md border border-(--neutral-700) bg-[#19191f] bg-[linear-gradient(var(--neutral-800)_1px,transparent_1px),linear-gradient(90deg,var(--neutral-800)_1px,transparent_1px)] bg-[size:64px_64px]"
      onDragOver={idea === 'd' ? (e) => e.preventDefault() : undefined}
      onDrop={idea === 'd' ? (e) => {
        e.preventDefault()
        const r = e.currentTarget.getBoundingClientRect()
        if (drag) pin(drag, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
        setDrag(null)
      } : undefined}
    >
      <span className="absolute top-1/2 left-1/2 size-4 -translate-1/2 rounded-full border-2 border-(--neutral-100) bg-(--cobalt-400)" aria-label="The open recurrence" />

      {idea !== 'd' && SPOTS.map(([side, edge], i) => {
        const type = spots[i]
        const x = idea === 'c' && side === 'right-3' ? 'right-[76px]' : side
        const y = edge === 'top' ? 'top-14' : 'bottom-3'
        return (
          <div key={i} className={`absolute w-[280px] ${x} ${y}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (drag) put(drag, i); setDrag(null) }}>
            {type ? <Card type={type} handle={source(type)} onRemove={() => take(type)} />
              : drag && <span className="flex h-[176px] items-center justify-center rounded-md border border-dashed border-(--cobalt-300) bg-(--cobalt-400)/15 text-body-sm">Drop here</span>}
          </div>
        )
      })}

      {idea === 'b' && (
        <span className="group absolute top-3 left-3 z-10" onKeyDown={(e) => { if (e.key === 'Escape') (document.activeElement as HTMLElement | null)?.blur() }}>
          <button type="button" className="flex h-11 items-center gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-900) px-5 text-body-sm shadow-lg group-focus-within:bg-(--neutral-600) group-hover:bg-(--neutral-600)">
            <Sparkle className="size-4" aria-hidden />My AI modules
          </button>
          {/* kept open, but unseen, while dragging: closing it would take the grip away and cancel the drag */}
          <span className={`absolute top-full left-0 block w-[min(880px,calc(100vw-56px))] pt-1.5 transition-[translate,opacity] ${drag ? 'pointer-events-none visible -translate-y-4 opacity-0' : 'invisible group-focus-within:visible group-hover:visible'}`}>
            <span className="grid grid-cols-4 gap-3 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-4 shadow-lg">
              {TYPES.map((t) => preview(t, () => put(t), MODULES[t].title))}
            </span>
          </span>
        </span>
      )}

      {idea === 'c' && (
        <div className="absolute top-1/2 right-3 z-10 flex -translate-y-1/2 flex-col gap-1.5 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-1.5 shadow-lg">
          {TYPES.map((t) => {
            const on = spots.includes(t)
            return (
              <span key={t} className="group relative">
                <button type="button" aria-label={MODULES[t].title} aria-pressed={on} onClick={() => (on ? take(t) : put(t))} className={`relative flex size-11 cursor-pointer items-center justify-center rounded-md ${on ? 'bg-(--neutral-600)' : 'hover:bg-(--neutral-700)'}`}>
                  <ChartBar className="size-5" aria-hidden />
                  {on && <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-(--cobalt-300)" aria-hidden />}
                </button>
                {!on && popover(t, 'top-1/2 right-full -translate-y-1/2 pr-3', () => put(t))}
              </span>
            )
          })}
        </div>
      )}

      {idea === 'd' && (
        <>
          <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            {TYPES.map((t) => pins[t] && <line key={t} x1="50%" y1="50%" x2={`${pins[t].x}%`} y2={`${pins[t].y}%`} stroke="var(--cobalt-300)" strokeWidth="1" strokeDasharray="4 4" />)}
          </svg>
          {TYPES.map((t) => pins[t] && (
            <span key={t} className="absolute block w-[220px] -translate-1/2" style={{ left: `${pins[t].x}%`, top: `${pins[t].y}%` }}><Card type={t} handle={source(t)} onRemove={() => removePin(t)} /></span>
          ))}
          <div className="absolute bottom-3 left-3 flex gap-1.5">
            {TYPES.map((t, i) => (
              <span key={t} className="group relative">
                <button type="button" onClick={() => pin(t, 18 + i * 21, i % 2 ? 76 : 24)} className="flex h-11 cursor-pointer items-center gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-900) px-4 text-body-sm shadow-lg hover:bg-(--neutral-700)"><Plus className="size-4" aria-hidden />{MODULES[t].title}</button>
                {!pins[t] && popover(t, 'bottom-full left-0 pb-1.5', () => pin(t, 18 + i * 21, i % 2 ? 76 : 24))}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function ModuleIdeasGallery() {
  const [idea, setIdea] = useState<Idea>('b')
  return (
    <main className="flex h-screen flex-col gap-3 bg-(--neutral-900) p-4 text-(--fg-primary)">
      <nav className="flex gap-1.5" aria-label="Ideas">
        {IDEAS.map((d) => (
          <button key={d.id} type="button" aria-pressed={d.id === idea} onClick={() => setIdea(d.id)} className={`h-11 cursor-pointer rounded-md border border-(--neutral-600) px-4 text-body-sm ${d.id === idea ? 'bg-(--neutral-600)' : 'hover:bg-(--neutral-700)'}`}>{d.name}</button>
        ))}
      </nav>
      <p className="text-body-sm text-(--fg-secondary)">{IDEAS.find((d) => d.id === idea)!.note}</p>
      <Stage key={idea} idea={idea} />
    </main>
  )
}
