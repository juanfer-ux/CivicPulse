import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowUp, Check, Plus, Sparkle, X } from '@phosphor-icons/react'
import { SPARKS } from '@/components/modules/ModulesButton'
import { Button } from '@/components/ui/button'

/**
 * Open /#modules-added (no sign-in): the options for the moment a module is added to "my AI modules" (owner, 2026-12-04),
 * each on its own link (`#modules-added-d`, `-d-rings`, `-d-border`, `-d-local`, `-d-neon`, `-d-line`) inside a mock of the whole screen: the agent panel with the answer and its
 * Add button, and the map of an open recurrence with the Overview card, the AI modules button, the close X and the right sidebar.
 * Plain markup, nothing is real or stored. The chosen one moves to `ModulesButton.tsx` and index.css (and must honor reduced motion).
 */

type Fx = { delay?: number; rings?: number; flash?: boolean; glow?: boolean; border?: boolean; callout?: boolean; local?: boolean; neon?: boolean }
const OPTIONS: Record<string, { tag: string; name: string; note: string; fx: Fx }> = {
  d: { tag: 'D1', name: 'D1 · Glow and callout', note: 'The button glows with sparks for a few seconds and a card slides under it for about 8 seconds: "Added to your AI modules".', fx: { glow: true, callout: true } },
  'd-rings': { tag: 'D2', name: 'D2 · Glow, rings and callout', note: 'D1, plus three wide cobalt rings that leave the button as it lands.', fx: { glow: true, rings: 3, callout: true } },
  'd-border': { tag: 'D3', name: 'D3 · Glow with cobalt border', note: 'D1, but the glow draws a 1 px cobalt border around the button. The border fades out with the glow, so the button ends up normal.', fx: { glow: true, border: true, callout: true } },
  'd-local': { tag: 'D4', name: 'D4 · Confirmation at the Add button', note: 'D1, and where the eyes are the Add button pulses cobalt twice and reads "Added to my AI modules", with a "See it in AI modules" cue next to it that opens the AI modules.', fx: { glow: true, callout: true, local: true } },
  'd-neon': { tag: 'D5', name: 'D5 · Neon line along the border', note: 'D1, and a bright cobalt neon line leaves the chat panel\'s edge at the height of the Add button, runs up the border of the map to the AI modules button, and the glow, sparks and callout fire as it arrives.', fx: { delay: 1, glow: true, callout: true, neon: true } },
  'd-line': { tag: 'D6', name: 'D6 · Confirmation and neon line', note: 'D4 and D5 together: the Add button confirms where you are looking, and a neon line leaves the chat panel\'s edge at its height and runs up the map\'s border to the AI modules button, where the glow, sparks and callout fire.', fx: { delay: 1, glow: true, callout: true, local: true, neon: true } },
}

const CSS = `
@keyframes ma-ring { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--cobalt-300) 85%, transparent); opacity: 1 } to { box-shadow: 0 0 0 30px transparent; opacity: 0 } }
@keyframes ma-flash { 0% { opacity: 0 } 18% { opacity: .5 } 100% { opacity: 0 } }
@keyframes ma-pop { 0% { scale: 1 } 30% { scale: 1.2 } 55% { scale: .95 } 78% { scale: 1.05 } 100% { scale: 1 } }
@keyframes ma-glow { 0%, 100% { box-shadow: 0 0 0 0 transparent } 25%, 75% { box-shadow: 0 0 16px 3px color-mix(in srgb, var(--cobalt-300) 60%, transparent) } 50% { box-shadow: 0 0 26px 6px color-mix(in srgb, var(--cobalt-300) 80%, transparent) } }
@keyframes ma-glowb { 0%, 100% { box-shadow: 0 0 0 0 transparent, 0 0 0 0 transparent } 25%, 75% { box-shadow: 0 0 0 1px var(--cobalt-300), 0 0 16px 3px color-mix(in srgb, var(--cobalt-300) 60%, transparent) } 50% { box-shadow: 0 0 0 1px var(--cobalt-300), 0 0 26px 6px color-mix(in srgb, var(--cobalt-300) 80%, transparent) } }
@keyframes ma-local { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--cobalt-300) 70%, transparent) } to { box-shadow: 0 0 0 14px transparent } }
@keyframes ma-neon { from { translate: 0 var(--from) } to { translate: 0 -170px } }
@keyframes ma-callout { 0% { opacity: 0; translate: 0 -10px; scale: .94 } 8% { opacity: 1; translate: 0 0; scale: 1.03 } 12% { scale: 1 } 86% { opacity: 1; translate: 0 0 } 100% { opacity: 0; translate: 0 -4px } }
.ma-ring { animation: ma-ring .95s ease-out var(--d, 0s) both }
.ma-flash { animation: ma-flash 1.4s ease-out var(--d, 0s) both }
.ma-pop { animation: ma-pop .75s ease-out var(--d, 0s) both }
.ma-glow { animation: ma-glow 1.2s ease-in-out var(--d, 0s) 4 backwards }
.ma-glowb { animation: ma-glowb 1.2s ease-in-out var(--d, 0s) 4 backwards }
.ma-local { animation: ma-local .9s ease-out 2 backwards }
.ma-neon { animation: ma-neon 1.15s cubic-bezier(.45, 0, .85, .6) both }
.ma-callout { animation: ma-callout 9s ease-out var(--d, 0s) both }
@media (prefers-reduced-motion: reduce) { .ma-ring, .ma-flash, .ma-pop, .ma-glow, .ma-glowb, .ma-local { animation: none } .ma-neon-box { display: none } }
`

/** Earlier turns of the conversation, so the Add button sits low in the panel and the flight to the top is long (owner, 2026-12-04). */
const EARLIER = [
  ['When did the reports on this street start?', 'The first report came on 13 September, a car left on the sidewalk outside number 68. Two more followed within the week, all from the same block and all in the evening.'],
  ['Which days had the most reports?', 'Fridays and Saturdays hold seven of the fourteen reports. The busiest single day was 4 October, with three reports in a row between 6 and 9 pm.'],
  ['Was anything done after the reports?', 'A patrol passed on 20 September and a no-parking sign went up on 2 October. Reports fell for about a week after each, then came back.'],
  ['What kind of vehicles are they?', 'Mostly private cars, nine of the ten. One was a delivery van that stayed two nights. None had a visible permit or a plate that repeats.'],
  ['Do the reports come from the same people?', 'No. The fourteen reports come from eleven different people, which is why this is one recurrence and not a single complaint.'],
  ['How far is it from the nearest school?', 'About 220 metres. Most reports fall outside school hours, between 6 pm and 9 pm, when the sidewalk is used by people walking home.'],
  ['Did the street ever stay clear for long?', 'The longest clear stretch was 12 days, from 21 September to 3 October. It ended the day after the patrol stopped passing.'],
  ['Who handled the patrol and the sign?', 'The patrol was logged by the local mobility office and the sign by the district works team. Neither recorded a follow-up visit afterward.'],
  ['What do the neighbouring streets show?', 'Two nearby blocks have one incident each in the same weeks. They are not part of this recurrence, but they sit within 300 metres of it.'],
  ['Is there anything unusual in the photos?', 'Eight reports include photos. In five of them the car sits on the corner ramp, which blocks wheelchair access to the crossing.'],
]

const ROADS = ['M0 180 L1400 260', 'M0 420 L1400 360', 'M300 0 L360 900', 'M820 0 L760 900', 'M1180 0 L1240 900']
const Line = ({ w }: { w: string }) => <span className={`block h-2.5 rounded-xs bg-(--neutral-700) ${w}`} />
const Card = ({ title, w, children }: { title: string; w: number; children: ReactNode }) => (
  <section className="overflow-hidden rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg" style={{ width: w }}>
    <p className="flex h-10 items-center px-4 text-label text-(--fg-secondary)">{title}</p>
    <div className="flex flex-col gap-3 p-4">{children}</div>
  </section>
)

export function ModulesAddedPreview() {
  const key = location.hash.slice('#modules-added-'.length)
  const o = OPTIONS[key]
  const [n, setN] = useState(0) // 0: not added yet; each Replay goes back to 0
  const asideRef = useRef<HTMLElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false) // the AI modules column: the button toggles it, and so does the cue next to the Add button
  const [neon, setNeon] = useState<{ x: number; y: number } | null>(null) // where the neon line starts: the panel's right edge, at the Add button's height
  if (!o) {
    return (
      <div className="min-h-svh bg-background p-8 text-foreground">
        <h1 className="text-heading">When a module is added to my AI modules</h1>
        <p className="mt-1 max-w-[640px] text-meta text-muted-foreground">Six options, each on its own link, on a mock of the whole screen: an open recurrence with the agent panel and its answer, and the map. Click "Add to my AI modules" in the answer.</p>
        <ul className="mt-6 flex max-w-[640px] flex-col gap-3">
          {Object.entries(OPTIONS).map(([k, v]) => (
            <li key={k}><a href={`#modules-added-${k}`} onClick={() => setTimeout(() => location.reload())} className="flex flex-col gap-0.5 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-4 hover:bg-(--neutral-700)"><span className="text-label">{v.name}</span><span className="text-meta text-muted-foreground">{v.note}</span></a></li>
          ))}
        </ul>
      </div>
    )
  }
  const { fx } = o
  const d = { '--d': `${fx.delay ?? 0}s` } as CSSProperties
  const add = () => {
    const a = addRef.current?.getBoundingClientRect(), e = asideRef.current?.getBoundingClientRect()
    if (fx.neon && a && e) setNeon({ x: e.right, y: a.top + a.height / 2 })
    setN((v) => v + 1)
  }
  const replay = () => { setN(0); setNeon(null); setOpen(false) }
  return (
    <div className="relative flex h-svh overflow-hidden bg-(--neutral-800) text-foreground">
      <style>{CSS}</style>

      {/* the agent panel: header with the street, the conversation, the message box */}
      <aside ref={asideRef} className="z-10 flex w-[min(1100px,40vw)] shrink-0 flex-col border-r border-(--neutral-600) bg-(--neutral-900)">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-(--neutral-700) px-4"><span className="grid size-8 place-items-center rounded-sm bg-(--black) text-caption-strong">CP</span><span className="text-label">Calle 26 · Carrera 68</span></header>
        <div ref={(el) => el?.scrollTo(0, el.scrollHeight)} className="flex flex-1 flex-col gap-4 overflow-y-auto px-8 py-6"> {/* a long chat scrolls to its end, like the real one */}
          {EARLIER.map(([q, r]) => (
            <div key={q} className="flex flex-col gap-4">
              <p className="self-end rounded-md bg-(--neutral-700) px-3 py-2 text-body-sm">{q}</p>
              <p className="text-body-sm text-(--fg-secondary)">{r}</p>
            </div>
          ))}
          <p className="self-end rounded-md bg-(--neutral-700) px-3 py-2 text-body-sm">Show me the history of this recurrence</p>
          <p className="text-body-sm text-(--fg-secondary)">This recurrence has 10 occurrences and 14 reports since 13 Sept. Here is how they unfolded over time.</p>
          <figure className="flex max-w-[480px] flex-col gap-3 rounded-md border border-(--neutral-700) p-4">
            <figcaption className="text-caption-medium text-(--fg-secondary)">Recurrence timeline · PR-00097</figcaption>
            <div className="flex h-28 items-end gap-2" aria-hidden>{[22, 30, 26, 44, 38, 60, 52, 74, 88, 96].map((h, i) => <span key={i} className="flex-1 rounded-xs bg-(--cobalt-600)" style={{ height: `${h}%` }} />)}</div>
            <p className="text-caption text-(--fg-secondary)">10 vehicles, none reported on more than one day.</p>
          </figure>
          <div className="flex flex-wrap items-center gap-3">
            <Button ref={addRef} size="sm" variant={n ? 'ghost' : 'secondary'} className={`gap-1 ${n && fx.local ? 'ma-local border border-(--cobalt-300) bg-(--cobalt-600)/30 text-(--cobalt-100) hover:bg-(--cobalt-600)/30' : ''}`} aria-disabled={!!n} onClick={() => !n && add()}>
              {n ? <Check weight="fill" className={`size-4 ${fx.local ? 'fill-stroke text-(--cobalt-300)' : ''}`} aria-hidden /> : <Plus weight="regular" className="size-4" aria-hidden />}
              {n ? (fx.local ? 'Added to my AI modules' : 'In your AI modules') : 'Add to my AI modules'}
            </Button>
            {n > 0 && fx.local && <button type="button" onClick={() => setOpen(true)} className="sx-pop inline-flex items-center gap-1 rounded-sm px-1 text-caption-medium text-(--cobalt-200) underline-offset-4 hover:text-(--cobalt-100) hover:underline focus-visible:outline-2 focus-visible:outline-(--cobalt-300)" style={{ animationDelay: '.4s' }}><ArrowUp weight="regular" className="size-4" aria-hidden />See it in AI modules</button>}
          </div>
        </div>
        <div className="m-4 rounded-md border border-(--neutral-600) bg-(--black)/45 px-4 py-3 text-body-sm text-(--fg-tertiary)">Ask about this recurrence…</div>
      </aside>

      {/* the map of an open recurrence */}
      <main className="relative min-w-0 flex-1">
        <svg className="absolute inset-0 size-full" aria-hidden>{ROADS.map((r) => <path key={r} d={r} stroke="var(--neutral-500)" strokeOpacity="0.4" strokeWidth="8" fill="none" />)}</svg>
        <span className="absolute top-[44%] left-[42%] size-24 rounded-full border-2 border-(--cobalt-300) bg-(--cobalt-300)/15" aria-hidden />
        <div className="absolute top-12 left-1.5"><Card title="Overview" w={300}><Line w="w-full" /><Line w="w-3/4" /><span className="block h-24 rounded-sm bg-(--neutral-800)" /><div className="grid grid-cols-2 gap-3"><span className="h-12 rounded-sm border border-(--neutral-700)" /><span className="h-12 rounded-sm border border-(--neutral-700)" /></div></Card></div>

        {/* an imaginary top bar (36 px, 6 px in): the AI modules button at its left end, the close X at its right end; Overview and the right sidebar sit below it */}
        <div className="absolute top-1.5 left-1.5 z-20 h-9">
          <span key={n} className="relative block h-full" style={d}>
            <button type="button" aria-pressed={open} onClick={() => setOpen((v) => !v)} className={`relative inline-flex h-full items-center gap-1.5 rounded-md border border-(--neutral-600) px-3 text-body-sm shadow-lg ${open ? 'bg-(--neutral-600)' : 'bg-(--neutral-900) hover:bg-(--neutral-700)'} ${n ? 'ma-pop' : ''} ${n && fx.glow ? (fx.border ? 'ma-glowb' : 'ma-glow') : ''}`}>
              <span className="grid"><Sparkle weight="regular" className="size-4" aria-hidden /></span>AI modules
              {n > 0 && fx.flash && <span className="ma-flash pointer-events-none absolute inset-0 rounded-[inherit] bg-(--cobalt-600)" aria-hidden />}
              {n > 0 && Array.from({ length: fx.rings ?? 0 }, (_, i) => <span key={i} className="ma-ring pointer-events-none absolute inset-0 rounded-[inherit]" style={{ '--d': `${(fx.delay ?? 0) + i * 0.28}s` } as CSSProperties} aria-hidden />)}
              {n > 0 && <span aria-hidden>{SPARKS.map(([x, y, sd], i) => <span key={i} className="ai-spark" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${(fx.delay ?? 0) + sd}s` } as CSSProperties} />)}</span>}
            </button>
            {n > 0 && fx.callout && (
              <span className="ma-callout pointer-events-none absolute top-full left-0 mt-2.5 block w-[272px] rounded-md border border-(--cobalt-400) bg-(--neutral-800) p-3 shadow-lg" style={d}>
                <span className="absolute -top-1.5 left-8 size-3 rotate-45 border-t border-l border-(--cobalt-400) bg-(--neutral-800)" aria-hidden />
                <span className="flex items-center gap-1.5 text-body-sm-medium text-(--fg-primary)"><Check weight="fill" className="fill-stroke size-4 text-(--green-400)" aria-hidden />Added to your AI modules</span>
                <span className="mt-1 block text-caption text-(--fg-secondary)">Use it on any recurrence or incident.</span>
              </span>
            )}
          </span>
        </div>

        {/* the close X, and the right sidebar (Trend and History) below the bar, 6 px from the edges and from each other */}
        <span className="absolute top-1.5 right-1.5 grid h-9 w-9 place-items-center rounded-md border border-(--neutral-600) bg-(--neutral-900) shadow-lg" aria-hidden><X className="size-4" /></span>
        <div className="absolute top-12 right-1.5 bottom-1.5 flex gap-1.5">
          <div className="flex flex-col gap-1.5">
            <Card title="Trend" w={320}><Line w="w-3/4" /><span className="block h-20 rounded-sm bg-(--cobalt-600)/35" /><Line w="w-full" /><Line w="w-2/3" /></Card>
            <Card title="History" w={320}><span className="block h-11 rounded-sm border border-(--neutral-600)" /><Line w="w-full" /><Line w="w-5/6" /><Line w="w-full" /><Line w="w-2/3" /></Card>
          </div>
          {open && ( /* the AI modules column, at the right edge, History moves left (as in the app) */
            <div className="sx-pop self-start">
              <Card title="AI modules" w={320}>
                {n > 0 ? (
                  <div className="flex flex-col gap-3 rounded-md border border-(--cobalt-400) p-3">
                    <p className="text-caption-medium text-(--fg-secondary)">Recurrence timeline · PR-00097</p>
                    <div className="flex h-16 items-end gap-1.5" aria-hidden>{[22, 30, 26, 44, 38, 60, 52, 74, 88, 96].map((h, i) => <span key={i} className="flex-1 rounded-xs bg-(--cobalt-600)" style={{ height: `${h}%` }} />)}</div>
                  </div>
                ) : <p className="text-caption text-(--fg-secondary)">Nothing added yet.</p>}
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* the neon line: from the panel's right edge, level with the Add button, up the map's border to the AI modules button (its centre, 24 px down) */}
      {neon && n > 0 && (
        <div key={n} className="ma-neon-box pointer-events-none fixed z-30 w-[3px] overflow-hidden" style={{ left: neon.x - 1.5, top: 24, height: neon.y - 24 }} aria-hidden>
          <span className="ma-neon absolute top-0 left-0 block h-[170px] w-[3px] bg-gradient-to-t from-transparent via-(--cobalt-400) to-(--cobalt-100) shadow-[0_0_14px_3px_var(--cobalt-300)]" style={{ '--from': `${neon.y - 24}px` } as CSSProperties} />
        </div>
      )}

      {/* the test controls, outside the mock */}
      <nav className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-md border border-(--neutral-500) bg-(--neutral-700) px-3 py-2 text-meta shadow-lg">
        <span className="text-label">{o.name}</span>
        <Button size="sm" variant="secondary" onClick={replay}>Replay</Button>
        {Object.entries(OPTIONS).map(([k, v]) => k !== key && <a key={k} href={`#modules-added-${k}`} onClick={() => setTimeout(() => location.reload())} className="underline underline-offset-4">{v.tag}</a>)}
        <a href="#modules-added" onClick={() => setTimeout(() => location.reload())} className="text-(--fg-secondary) underline underline-offset-4">All</a>
      </nav>
    </div>
  )
}
