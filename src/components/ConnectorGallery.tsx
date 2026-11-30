import { useId, useState } from 'react'
import { Car, ForkKnife, Storefront, Warning } from '@phosphor-icons/react'

/** Dev-only gallery at /#connectors (owner, 2026-11-28): lines that connect the places of an answer to the recurrence on the map. Drawn in SVG over a stand-in map; nothing here changes the app. Pick a line (A to D), a motion (1 to 4) and a color. */
const LINES = { A: 'Solid', B: 'Dashed', C: 'Dotted', D: 'Raised arc, dashed' } as const
const MOTIONS = { 1: 'Draws once', 2: 'Flows in a loop', 3: 'One pulse travels', 4: 'Still' } as const
const COLORS = { 'Light neutral': 'var(--neutral-100)', 'Soft neutral': 'var(--neutral-200)', Cobalt: 'var(--cobalt-200)' } as const
type Line = keyof typeof LINES
type Motion = 1 | 2 | 3 | 4
type Color = keyof typeof COLORS
const NOTES: Record<string, string> = {
  A: 'Clearest, but reads as a proven link.', B: 'Reads as “possible, not proven”.', C: 'Quietest; gets lost over roads.', D: 'Stands out in 3D, but looks like a trip or a flow.',
  1: 'Shows the connection, then stays out of the way.', 2: 'Lively for a video; keeps pulling the eye.', 3: 'Movement only when you point at a row.', 4: 'No motion at all.',
}
// A pub, a shop and a car park around the recurrence, as in the Cra 7 answer. x and y are on the 440 x 300 drawing.
const SPOT = { x: 300, y: 150 }
const PLACES = [
  { id: 'food', name: 'Restaurants and fast food (22)', m: 39, x: 92, y: 168, Icon: ForkKnife },
  { id: 'shop', name: 'Shops (5)', m: 48, x: 150, y: 262, Icon: Storefront },
  { id: 'park', name: 'Car parks (3)', m: 25, x: 214, y: 92, Icon: Car },
]
const STYLE = `
.cx-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: cx-draw .6s ease-out forwards; }
.cx-flow { animation: cx-flow .9s linear infinite; }
@keyframes cx-draw { to { stroke-dashoffset: 0 } }
@keyframes cx-flow { to { stroke-dashoffset: -14 } }
@media (prefers-reduced-motion: reduce) { .cx-draw { animation: none; stroke-dashoffset: 0 } .cx-flow { animation: none } .cx-pulse { display: none } }
`
const path = (p: { x: number; y: number }, arc: boolean) => (arc ? `M${SPOT.x},${SPOT.y} Q${(SPOT.x + p.x) / 2},${Math.min(SPOT.y, p.y) - 70} ${p.x},${p.y}` : `M${SPOT.x},${SPOT.y} L${p.x},${p.y}`)

function Scene({ line, motion, color, labels, glow, active, run = 0 }: { line: Line; motion: Motion; color: Color; labels: boolean; glow: boolean; active?: string | null; run?: number }) {
  const uid = useId().replace(/:/g, '')
  const ink = COLORS[color]
  const dash = line === 'A' ? undefined : line === 'C' ? '1 6' : '7 7'
  return (
    <svg viewBox="0 0 440 300" className="w-full rounded-lg" style={{ background: '#1b1b22' }} role="img" aria-label={`${LINES[line]}, ${MOTIONS[motion]}`}>
      <g stroke="#363644" strokeWidth="7" fill="none"><path d="M-10 250 L450 70" /><path d="M120 -10 L330 310" /><path d="M-10 60 L450 235" strokeWidth="3" /></g>
      <ellipse cx={SPOT.x} cy={SPOT.y} rx="190" ry="108" fill="var(--yellow-300)" fillOpacity="0.04" stroke="var(--yellow-300)" strokeOpacity="0.3" />
      {PLACES.map((p, i) => {
        const dim = active && active !== p.id
        const d = path(p, line === 'D')
        const delay = `${i * 0.15}s`
        const mid = line === 'D' ? { x: (SPOT.x + p.x) / 2, y: (SPOT.y + p.y) / 4 + Math.min(SPOT.y, p.y) / 2 - 35 } : { x: (SPOT.x + p.x) / 2, y: (SPOT.y + p.y) / 2 }
        return (
          <g key={`${p.id}-${run}`} opacity={dim ? 0.25 : 1}>
            {motion === 1 && (
              <mask id={`${uid}-${p.id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="440" height="300"><path d={d} pathLength={1} fill="none" stroke="#fff" strokeWidth="8" className="cx-draw" style={{ animationDelay: delay }} /></mask>
            )}
            {glow && <path d={d} fill="none" stroke={ink} strokeOpacity="0.22" strokeWidth="9" strokeLinecap="round" style={{ filter: 'blur(4px)' }} />}
            <path d={d} fill="none" stroke={ink} strokeOpacity={active === p.id ? 1 : 0.75} strokeWidth={active === p.id ? 2.5 : 1.5} strokeDasharray={dash} strokeLinecap="round" className={motion === 2 ? 'cx-flow' : undefined} mask={motion === 1 ? `url(#${uid}-${p.id})` : undefined} />
            {motion === 3 && (!active || active === p.id) && (
              <circle r="4" fill={ink} className="cx-pulse" key={String(active)}><animateMotion dur="1s" repeatCount="1" fill="freeze" path={d} /></circle>
            )}
            {labels && (
              <g transform={`translate(${mid.x} ${mid.y})`}><rect x="-19" y="-9" width="38" height="18" rx="4" fill="#09090b" /><text textAnchor="middle" dy="4" fontSize="11" fill="var(--neutral-100)">{p.m} m</text></g>
            )}
            <g transform={`translate(${p.x} ${p.y})`}>
              <polygon points="0,-12 12,-6 0,0 -12,-6" fill="#9a9aa6" /><polygon points="-12,-6 0,0 0,8 -12,2" fill="#585863" /><polygon points="12,-6 0,0 0,8 12,2" fill="#737381" />
              <line y1="-12" y2="-34" stroke="var(--neutral-200)" strokeOpacity="0.6" strokeWidth="1.5" />
              <rect x="-13" y="-60" width="26" height="26" rx="2" fill="#09090b" /><foreignObject x="-8" y="-55" width="16" height="16"><p.Icon weight="fill" size={16} color="var(--neutral-100)" /></foreignObject>
            </g>
          </g>
        )
      })}
      <foreignObject x={SPOT.x - 16} y={SPOT.y - 46} width="32" height="32"><Warning weight="fill" size={32} color="var(--yellow-300)" /></foreignObject>
      <circle cx={SPOT.x} cy={SPOT.y} r="4" fill="var(--yellow-300)" />
    </svg>
  )
}

export function Pick<T extends string | number>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset className="flex flex-wrap items-center gap-2">
      <legend className="mb-1 text-caption-medium text-(--neutral-300)">{label}</legend>
      {options.map(([v, name]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`cursor-pointer rounded-md border px-3 py-1.5 text-body-sm outline-none focus-visible:ring-2 focus-visible:ring-ring ${v === value ? 'border-(--neutral-100) bg-(--neutral-700)' : 'border-(--neutral-500) hover:bg-(--neutral-800)'}`}>{name}</button>
      ))}
    </fieldset>
  )
}

export function ConnectorGallery() {
  const [line, setLine] = useState<Line>('C') // the owner's pick, 2026-11-28: C2, soft neutral, glow, distances (built on the map)
  const [motion, setMotion] = useState<Motion>(2)
  const [color, setColor] = useState<Color>('Soft neutral')
  const [glow, setGlow] = useState(true)
  const [labels, setLabels] = useState(true)
  const [active, setActive] = useState<string | null>(null)
  const [run, setRun] = useState(0)
  return (
    <main className="h-screen overflow-auto bg-(--neutral-900) p-8 text-(--neutral-100)">
      <style>{STYLE}</style>
      <h1 className="text-heading">Connector lines: from an answer’s places to the recurrence</h1>
      <p className="mt-2 max-w-3xl text-body-sm text-(--neutral-200)">Hover or focus a row to highlight its line. Pick by name, for example “B1, light neutral, with distances”. Nothing here changes the app.</p>

      <section className="mt-6 flex max-w-5xl flex-col gap-4">
        <div className="flex flex-wrap gap-6">
          <Pick label="Line" options={Object.entries(LINES).map(([k, v]) => [k as Line, `${k} · ${v}`])} value={line} onChange={(v) => (setLine(v), setRun((n) => n + 1))} />
          <Pick label="Motion" options={Object.entries(MOTIONS).map(([k, v]) => [Number(k) as Motion, `${k} · ${v}`])} value={motion} onChange={(v) => (setMotion(v), setRun((n) => n + 1))} />
          <Pick label="Color" options={Object.keys(COLORS).map((k) => [k as Color, k])} value={color} onChange={setColor} />
          <Pick label="Distances" options={[[1, 'Show'], [0, 'Hide']]} value={labels ? 1 : 0} onChange={(v) => setLabels(!!v)} />
          <Pick label="Glow" options={[[1, 'On'], [0, 'Off']]} value={glow ? 1 : 0} onChange={(v) => setGlow(!!v)} />
          <button type="button" onClick={() => setRun((n) => n + 1)} className="cursor-pointer self-end rounded-md border border-(--neutral-500) px-3 py-1.5 text-body-sm hover:bg-(--neutral-800)">Replay</button>
        </div>
        <div className="grid grid-cols-[320px_1fr] gap-4">
          <ul className="flex flex-col self-start rounded-lg border border-(--neutral-700) p-2">
            {PLACES.map((p) => (
              <li key={p.id}>
                <button type="button" onMouseEnter={() => setActive(p.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(p.id)} onBlur={() => setActive(null)} className="flex w-full cursor-pointer items-center gap-3 rounded-md p-2 text-left outline-none hover:bg-(--neutral-800) focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid size-7 shrink-0 place-items-center rounded-[2px] bg-(--neutral-700)" aria-hidden><p.Icon weight="fill" className="size-4" /></span>
                  <span className="flex-1 text-body-sm-medium">{p.name}</span>
                  <span className="text-body-sm text-(--neutral-300)">{p.m} m</span>
                </button>
              </li>
            ))}
          </ul>
          <Scene line={line} motion={motion} color={color} labels={labels} glow={glow} active={active} run={run} />
        </div>
      </section>

      {([['Line styles', Object.keys(LINES) as Line[]], ['Motion', [1, 2, 3, 4] as Motion[]]] as const).map(([title, keys]) => (
        <section key={title} className="mt-10 max-w-5xl">
          <h2 className="text-heading">{title}</h2>
          <div className="mt-4 grid grid-cols-2 gap-6">
            {keys.map((k) => (
              <figure key={k}>
                <Scene line={typeof k === 'string' ? k : line} motion={typeof k === 'number' ? k : 4} color={color} labels={labels} glow={glow} run={run} />
                <figcaption className="mt-2 text-meta text-(--neutral-200)"><span className="text-body-sm-strong text-(--neutral-100)">{k} · {typeof k === 'string' ? LINES[k] : MOTIONS[k]}</span><br />{NOTES[k]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
