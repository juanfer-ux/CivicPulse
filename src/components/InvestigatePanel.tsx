import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sparkle, ThumbsDown, ThumbsUp } from '@phosphor-icons/react'
import { Alert } from '@/components/ui/alert'
import { AgentHome } from '@/components/AgentHome'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ABOUT, Composer, ReferenceTag } from '@/components/Composer'
import { PanelHeader } from '@/components/PanelHeader'
import { TimelineAnswer } from '@/components/TimelineAnswer'
import { answer, plan, type Answer, type Area, type PlacesShown } from '@/lib/agent'
import { ThinkingSteps } from '@/components/SolutionsAnswer'
import { SolutionsTurn } from '@/components/CaseFlow'
import { THINK_MS, thinkingSteps, type PickedSolution } from '@/lib/solutions'
import { fetchLocalities } from '@/lib/incidents'
import { nextDemoQuestion } from '@/lib/demoScript'

// The charts (Recharts) are their own file, fetched right after the app loads so the first answer already has them; nothing is drawn while they load, never the plain bars.
const loadChart = () => import('@/components/AnswerCharts')
const AnswerChart = lazy(loadChart)

export type Turn = { question: string; result?: Answer; error?: string }

/** `turns` are this conversation's questions and answers; the app keeps one list per conversation (the sidebar's Investigations). `onTurns` edits the conversation with this id, even if the person has switched to another one meanwhile. */
export function InvestigatePanel({ chatId, turns, onTurns, onHighlight, highlightIds, onFocusArea, onZoomArea, recurrenceId = null, emptyFor = null, recurrence = null, incident = null, onOpenRecurrence, placesFor = null, onPlaces, solution = null, onSolution, onClearMap }: { onClearMap?: (recurrenceId: string) => void; solution?: PickedSolution | null; onSolution?: (s: PickedSolution | null) => void; incident?: SidebarIncident | null; recurrence?: SidebarRecurrence | null; emptyFor?: 'recurrence' | 'incident' | null; placesFor?: PlacesShown | null; onPlaces?: (places: PlacesShown | null) => void; recurrenceId?: string | null; onOpenRecurrence?: (id: string) => void; chatId: number; turns: Turn[]; onTurns: (id: number, edit: (t: Turn[]) => Turn[]) => void; onHighlight: (ids: string[], areas?: Area[], spots?: string[][]) => void; highlightIds: string[]; onFocusArea: (code: number | null) => void; onZoomArea: (code: number) => void }) {
  const setTurns = (edit: (t: Turn[]) => Turn[]) => onTurns(chatId, edit)
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const [noteOpen, setNoteOpen] = useState(true) // the AI note under the greeting; its X closes it for this session
  const box = useRef<HTMLDivElement>(null) // the conversation's scrolling viewport
  const stick = useRef(true) // the view follows the end of the conversation until the person scrolls up
  const home = turns.length === 0 && !emptyFor // the New Investigation landing (owner's Figma, 2026-12-05): the AI note at the top, the headline and the message box centered together
  const next = busy ? null : nextDemoQuestion(recurrence?.address, turns.map((t) => t.question)) // DEMO: the video's next question

  useEffect(() => void loadChart(), [])
  useEffect(() => {
    const on = (e: Event) => { setText((e as CustomEvent<string>).detail); document.querySelector<HTMLInputElement>('input[name="q"]')?.focus() }
    window.addEventListener('civic:ask', on)
    return () => window.removeEventListener('civic:ask', on)
  }, [])
  const sendRef = useRef<(q: string) => void>(() => {})
  useEffect(() => { sendRef.current = (q) => void ask(q) }) // the latest ask, for the event below
  useEffect(() => {
    const on = (e: Event) => sendRef.current((e as CustomEvent<string>).detail) // a button elsewhere asks the agent outright (the Overviews' "Create case", owner 2026-12-04); `civic:ask` only fills the box
    window.addEventListener('civic:send', on)
    return () => window.removeEventListener('civic:send', on)
  }, [])

  // The conversation stays at the bottom, as in Claude (owner, 2026-12-04; before, a new question went to the top of the panel, 2026-12-02): a new question and a conversation just opened show the end, and the view follows the answer as it grows, until the person scrolls up to read (then it leaves them there). Only the viewport scrolls, never an ancestor.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const onScroll = () => { stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }
    const ro = new ResizeObserver(() => { if (stick.current) el.scrollTo({ top: el.scrollHeight }) })
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    el.addEventListener('scroll', onScroll)
    return () => { el.removeEventListener('scroll', onScroll); ro.disconnect() }
  }, [])
  useLayoutEffect(() => {
    const el = box.current
    if (!el || !turns.length) return
    stick.current = true
    el.scrollTo({ top: el.scrollHeight })
  }, [turns.length, chatId])

  /** Which steps to show: those of the kind of question, when it is about the open recurrence. */
  const stepsFor = (q: string) => (recurrenceId ? plan(q, [])?.kind : undefined)
  async function ask(question: string) {
    const q = question.trim()
    if (!q || busy) return
    setBusy(true)
    setTurns((t) => [...t, { question: q }])
    let turn: Turn
    try {
      // Every answer takes its time on screen (owner, 2026-11-30; only the options did): the steps are shown even though the data comes back at once.
      const pause = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : thinkingSteps(stepsFor(q)).length * THINK_MS
      const [result] = await Promise.all([fetchLocalities().then((l) => answer(q, l, { recurrenceId })), new Promise((done) => setTimeout(done, pause))])
      onHighlight(result.highlightIds, result.areas, result.spots)
      if (result.places) onPlaces?.(result.places) // a question about places draws them at once, and only when the answer arrives (owner, 2026-11-28)
      if (result.solutions) { onPlaces?.(null); onSolution?.(null) } // the options start on a clean map: one is drawn only when it is tapped
      const kind = plan(q, [])?.kind
      if (recurrenceId && (kind === 'causes' || kind === 'solutions')) onClearMap?.(recurrenceId) // the panels step aside with the answer (owner, 2026-11-29)
      turn = { question: q, result }
    } catch (e) {
      turn = { question: q, error: e instanceof Error ? e.message : 'Something went wrong' }
    }
    setTurns((t) => [...t.slice(0, -1), turn])
    setBusy(false)
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    void ask(text)
    setText('')
  }

  const note = (
    <Alert className="border-(--neutral-900) bg-(--black)/65" icon={<Sparkle weight="fill" className="fill-stroke size-5" aria-hidden />} onClose={() => setNoteOpen(false)}>
      CivicPulse AI groups related reports into patterns. Nothing goes to the authorities until you’ve reviewed it.
    </Alert>
  )
  const form = (
    <form onSubmit={onSubmit} className={`flex w-full max-w-[800px] items-center gap-2 max-desk:flex-row desk:flex-col desk:items-stretch desk:gap-3 max-desk:mx-auto desk:mx-auto desk:shrink-0 ${home ? '' : 'desk:py-5'} ${turns.length ? 'desk:px-9 desk:max-w-[calc(var(--agent-content-w)+80px)]' : emptyFor ? 'desk:px-12 desk:max-w-[calc(var(--agent-content-w)+96px)]' : ''}`}> {/* The message box's visible edges are the content's (owner, 2026-11-30): the Composer has a 4 px invisible rim, so its padding is the content's inset less 4 (landing 74, conversation 40); except in a recurrence's or incident's conversation, where the box stays at 40 and the content sits 32 inside it (owner, 2026-12-01). An empty case panel has no content and keeps 48 */}
          {next && (
            <Button type="button" variant="outline" className="relative z-10 h-auto min-h-9 max-w-full desk:mx-1 justify-start gap-2 self-start border-[0.5px] border-(--neutral-400) bg-(--neutral-900) px-3 py-2 text-left whitespace-normal max-desk:hidden" onClick={() => void ask(next)}> {/* DEMO (owner, 2026-11-28): the suggested next question, see lib/demoScript.ts */}
              <Sparkle weight="regular" className="size-4 shrink-0 text-(--neutral-200)" aria-hidden />
              {next}
            </Button>
          )}
          <div className="relative z-10"><Composer value={text} onChange={setText} busy={busy} placeholder={home ? 'Ask Civic Pulse' : undefined} /></div>
    </form>
  )

  return (
    <Card className="isolate min-h-0 flex-1 gap-3 overflow-visible bg-ai desk:flex-row desk:gap-0 max-md:gradient-border md:max-desk:rounded-none md:max-desk:border-0 md:max-desk:bg-transparent desk:rounded-none desk:border-0 desk:bg-transparent desk:[--card-spacing:0px]">
      {/* Dotted texture (owner, 2026-11-15; whole panel 2026-11-16): a dot every 8 px (about 2 px wide), colored by a gradient from neutral-900 at the top to neutral-600 at the bottom, made by masking the gradient with the dots; behind everything, from the top of the panel to the bottom (title row, chat and composer), not only the chat area. */}
        {turns.length === 0 && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"> {/* Figma Star (owner's Figma, 2026-11-17, it replaced the ellipse): a four-pointed star, 502 x 502, centered, 305 px below the panel's bottom edge (so only its top points show), a gradient at about 50 degrees from `cobalt-400` (10 %) through `red-300` (61 %) to `yellow-300`, 20 % opacity (40, then 30, until 2026-11-30), blurred 120 in Figma (60 px in CSS); the landing only, it goes once a conversation starts; behind the dots and everything else. Since 2026-11-30 (owner's Figma) the landing with nothing open has it at the top left, turned 180 degrees, its box 170 px left of and 129 px above the panel; with a recurrence or incident open it stays at the bottom */}
          {/* Figma Star on New Investigation (owner's Figma, 2026-12-05), read node by node: a 917 px star (Figma second pass, the three landing frames: 916.8, 915.1 at Extra large) turned 180 degrees whose box starts 473.5 px left of the panel and 158.5 px above its top (panel 1,113 high), so about 355 px above the bottom; anchored to the left edge (Figma's horizontal constraint is left); fill cobalt-400 10 %, orange-300 61 %, yellow-300 100 %; 30 % opacity, still (no animation, owner 2026-12-05); a layer blur of 139.4 (70 px here). Figma's TEXTURE grain (size 1.7) is not drawn (owner, 2026-12-05). A recurrence's or incident's empty panel keeps the older star. */}
          <svg viewBox="0 0 502 502" className={`absolute ${recurrence || incident ? 'size-[502px] opacity-25 blur-[60px] -bottom-[305px] left-1/2 -translate-x-1/2' : 'size-[917px] opacity-30 blur-[70px] -left-[473.5px] bottom-[354.5px] rotate-180'}`}>
            <defs>
              <linearGradient id="agent-star" x1="0.144" y1="0.061" x2="0.849" y2="0.909">
                <stop offset="0.1" stopColor="var(--cobalt-400)" /> {/* cobalt-400 10 %, red-300 60.6 %, yellow-300 100 % (cobalt-500, indigo-400, red-300 on 2026-11-27) */}
                <stop offset="0.606" stopColor={recurrence || incident ? 'var(--red-300)' : 'var(--orange-300)'} />
                <stop offset="1" stopColor="var(--yellow-300)" />
              </linearGradient>
            </defs>
            <path fill="url(#agent-star)" d="M 0 0 L 70.65 41.67 C 181.92 107.31 320.07 107.31 431.34 41.67 L 502 0 L 460.32 70.65 C 394.68 181.92 394.68 320.07 460.32 431.34 L 502 502 L 431.34 460.32 C 320.07 394.68 181.92 394.68 70.65 460.32 L 0 502 L 41.67 431.34 C 107.31 320.07 107.31 181.92 41.67 70.65 L 0 0 Z" />
          </svg>
        </div>
        )}
        <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,var(--neutral-900),var(--neutral-600))] ${turns.length ? 'opacity-40' : 'opacity-60'}`} style={{ maskImage: 'radial-gradient(#000 1px, transparent 1.5px)', maskSize: '8px 8px', WebkitMaskImage: 'radial-gradient(#000 1px, transparent 1.5px)', WebkitMaskSize: '8px 8px' }} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PanelHeader recurrence={recurrence} incident={incident} />
      <CardContent className={`flex min-h-0 flex-1 flex-col gap-3 desk:gap-0 desk:p-0`}> {/* the body and the chat area are centered in the whole panel (the sidebar's rail is a header cell now, owner's Figma 2026-11-20, so nothing is reserved at a side). The padding is on the content INSIDE the scroll area, never on the scroll area: the scrollbar stays on the panel's own edge. */}
        {/* The scrollbar sits on the panel's own edge (owner, 2026-11-05): the scroll area is full width and the centered column is inside it. */}
        {home && noteOpen && (
          <div className="hidden shrink-0 p-3 desk:block"> {/* Figma Investigation Notice (owner's Figma, 2026-12-05): the Alert 12 px from the panel's edges, `black` at 65 % with a 1 px `neutral-900` line, a cobalt-300 sparkle */}
            {note}
          </div>
        )}
        <div className="relative min-h-0 flex-1">
        <ScrollArea className="relative h-full" viewportRef={box} viewportClassName={turns.length === 0 ? '[&>div]:!flex [&>div]:min-h-full [&>div]:flex-col' : '[&>div]:!block'}> {/* the landing's group is centered vertically between the strip and the composer (owner, 2026-11-17, with a screenshot; Figma's body is centered both ways); taller content scrolls from the top; a conversation starts at the top */}
        <div className={`flex w-full flex-1 flex-col`}>
        <div className={`flex w-full flex-col gap-3 text-body ${turns.length === 0 ? 'flex-1' : ''} max-desk:mx-auto max-desk:max-w-[800px] desk:mx-auto ${turns.length ? `desk:gap-8 desk:max-w-[calc(var(--agent-content-w)+80px)] ${emptyFor ? 'desk:px-[72px]' : 'desk:px-10'} desk:py-10` : emptyFor ? 'desk:gap-0 desk:max-w-[calc(var(--agent-content-w)+148px)] desk:px-16 desk:py-8' : 'desk:max-w-[800px] desk:px-10 desk:justify-center desk:gap-8'}`}> {/* Figma Conversation body (owner's Figma, 2026-11-29): the landing has 32 px above and below and 64 at the sides (48 all round before), a conversation 40 all round; the content is at most --agent-content-w (840) wide in both; a recurrence's or incident's conversation has 32 px more inside, 72 at the sides (owner, 2026-12-01) (the landing's maximum adds the Dashboard's 10 px sides); the landing is centered vertically (AgentHome) */}
          {home && <><AgentHome />{form}</>}
          {turns.length === 0 && emptyFor && (
            <div className="flex flex-1 items-center justify-center px-8 text-center"> {/* Empty state (owner, 2026-11-23): a recurrence with no conversation and no history shows an empty agent panel with one hint line (Figma Agent Panel · Empty) */}
              <p className="max-w-[320px] text-body-sm text-(--fg-secondary)">No conversation about this {emptyFor} yet. Ask the agent anything about it.</p>
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className="flex flex-col gap-4 desk:gap-6"> {/* 24 px between a question and its answer on desktop (owner's Figma, 2026-11-24; it was 20, 16 before) */}
              <Question text={t.question} />
              {!t.result && !t.error && <ThinkingSteps steps={thinkingSteps(stepsFor(t.question))} />}
              {t.error && <p className="text-incident">{t.error}</p>}
              {t.result?.solutions && (
                <div className="flex flex-col gap-3">
                  <SolutionsTurn key={chatId} text={t.result.text} solutions={t.result.solutions} picked={solution?.problemId === t.result.solutions.problemId ? solution.id : 0} onPick={(id) => onSolution?.(id ? { problemId: t.result!.solutions!.problemId, id } : null)} onAsk={(q) => void ask(q)} />
                  <Feedback />
                </div>
              )}
              {t.result && !t.result.solutions && <AnswerView onAsk={(q) => void ask(q)} result={t.result} placesOn={placesFor} onPlaces={onPlaces} shown={t.result.highlightIds === highlightIds} onFocusArea={onFocusArea} onZoomArea={onZoomArea} onPickRecurrence={onOpenRecurrence} onToggle={(on) => onHighlight(on ? t.result!.highlightIds : [], on ? t.result!.areas : [], on ? t.result!.spots : [])} />}
            </div>
          ))}
        </div>
        </div>
        </ScrollArea>
        </div>
        {home && noteOpen && (
          <div aria-hidden className="invisible hidden shrink-0 px-8 py-4 desk:block"> {/* Figma's second Alert at the bottom has 0 opacity but still takes its place (32 px at the sides, 16 above and below): it keeps the headline and the message box centered where Figma has them, 16 px above the panel's middle at 555 px. Same text, so it is as tall as the real one at the same width */}
            {note}
          </div>
        )}
        {!home && <div className="w-full">{form}</div>}
      </CardContent>
      </div>
    </Card>
  )
}

/** The person's question (Figma Message, role user). */
export function Question({ text }: { text: string }) {
  const m = ABOUT.exec(text) // "About report PRK-0909: …" shows the reference as the same tag as in the message box (owner, 2026-12-03)
  return (
    <p className="self-end rounded-lg bg-(--neutral-800) p-3 text-(--fg-secondary)">
      {m ? <>{m[1]}<ReferenceTag>{m[2]}</ReferenceTag> {text.slice(m[0].length)}</> : text}
    </p>
  )
}

/** Thumbs under an answer (Figma Message, role assistant). For now they only mark the choice on screen. */
function Feedback() {
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const pick = (v: 'up' | 'down') => setVote((cur) => (cur === v ? null : v))
  return (
    <div className="flex">
      <Button size="icon" variant="ghost" className="size-5 max-desk:size-8" aria-label="Helpful" aria-pressed={vote === 'up'} onClick={() => pick('up')}>
        <ThumbsUp className={`size-4 ${vote === 'up' ? 'text-foreground' : 'text-muted-foreground'}`} />
      </Button>
      <Button size="icon" variant="ghost" className="size-5 max-desk:size-8" aria-label="Not helpful" aria-pressed={vote === 'down'} onClick={() => pick('down')}>
        <ThumbsDown className={`size-4 ${vote === 'down' ? 'text-foreground' : 'text-muted-foreground'}`} />
      </Button>
    </div>
  )
}

/** `shown`: this answer is the one ringed on the map. The button clears it, or brings it back after clearing (or from an older answer). */

/** The answer's small bar list: a label, a bar sized by value, and the number. */
/** The shades of the plain ranking, biggest first (Figma **Answer Chart**); rows past the fourth take the last one. */
const RANK = [['--cobalt-400', 1], ['--cobalt-300', 0.8], ['--cobalt-200', 0.6], ['--cobalt-100', 0.3]] as const
const rankTone = (i: number) => {
  const [token, opacity] = RANK[Math.min(i, RANK.length - 1)]
  return { background: `var(${token})`, opacity }
}

export function Bars({ bars, onFocus, onPick }: { bars: Answer['bars']; onFocus?: (code: number | null) => void; onPick?: (code: number) => void }) {
  const max = Math.max(1, ...bars.map((b) => b.value))
  return (
    <ul className="flex flex-col gap-2 rounded-lg border border-(--neutral-700) bg-(--neutral-900) p-[15px]"> {/* Figma **Answer Chart** (owner, 2026-11-27) */}
      {bars.map((b, i) => (
        <li
          key={b.label}
          className={`grid h-5 grid-cols-[7.5rem_1fr_2rem] items-center gap-2 ${b.code && onPick ? 'cursor-pointer' : ''}`}
          onMouseEnter={() => b.code && onFocus?.(b.code)}
          onMouseLeave={() => onFocus?.(null)}
          onClick={() => b.code && onPick?.(b.code)}
        >
          <span className="truncate text-body-sm text-(--fg-secondary)">{b.label}</span>
          <span className="h-3.5">
            <span className="block h-full rounded-sm" style={{ width: `${(b.value / max) * 100}%`, ...rankTone(i) }} />
          </span>
          <span className="text-right text-meta-medium tabular-nums text-(--fg-primary)">{b.value}</span>
        </li>
      ))}
    </ul>
  )
}

export function AnswerView({ onAsk, result, shown, onToggle, onFocusArea, onZoomArea, onPickRecurrence, placesOn = null, onPlaces }: { result: Answer; shown: boolean; placesOn?: PlacesShown | null; onAsk?: (question: string) => void; onPlaces?: (places: PlacesShown | null) => void; onToggle: (on: boolean) => void; onFocusArea?: (code: number | null) => void; onZoomArea?: (code: number) => void; onPickRecurrence?: (id: string) => void }) {
  // Only the answer that is on the map can point at it.
  const link = shown && result.areas?.length ? { onFocus: onFocusArea, onPick: onZoomArea } : {}
  return (
    <div className="flex flex-col gap-3">
      {result.bars.length === 0 && <p className="whitespace-pre-line text-muted-foreground">{result.text}</p>}
      {result.bars.length > 0 && (
        <div className="w-full max-w-(--chart-max-w)"> {/* charts and graphs in the conversation are narrower than the text column (owner, 2026-11-15) */}
          {result.chart ? (
            <Suspense fallback={null}>
              <AnswerChart kind={result.chart} bars={result.bars} onPickRecurrence={onPickRecurrence} {...link} />
            </Suspense>
          ) : (
            <Bars bars={result.bars} {...link} />
          )}
        </div>
      )}
      {result.bars.length > 0 && <p className="text-muted-foreground">{result.text}</p>} {/* an answer with a chart or bars: the text goes under the graphic, every time (owner, 2026-11-17) */}
      {/* The evidence details are not shown either (owner, 2026-11-23, with the limitations): `Answer.evidence` is still filled. */}
      {/* The numbered limitations are not shown under any answer (owner, 2026-11-23: "remove all these disclaimers, on each question"). The Answer still carries them (`limitations`), and the tests read them. */}
      {result.choices && <TimelineAnswer result={result} onAsk={onAsk} />}
      {result.highlightIds.length > 0 && (
        <Button size="sm" variant="outline" className="self-start border-[0.5px] border-(--neutral-400) bg-(--neutral-900) px-3" onClick={() => onToggle(!shown)}> {/* answer actions are outline small buttons (owner's Figma, 2026-11-17) */}
          {shown ? 'Clear map highlight' : 'Show on map'}
        </Button>
      )}
      {result.places && onPlaces && (
        <Button size="sm" variant="outline" className="self-start border-[0.5px] border-(--neutral-400) bg-(--neutral-900) px-3" onClick={() => onPlaces(placesOn === result.places ? null : result.places!)}>
          {placesOn === result.places ? 'Hide places on map' : 'Show places on map'}
        </Button>
      )}
      <Feedback />
    </div>
  )
}
