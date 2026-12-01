import type { ReactNode } from 'react'
import { MinusCircle, PlusCircle } from '@phosphor-icons/react'
import { Collapse } from '@/components/ui/collapse'
import { CHECKS, DEMO_FACTS, OPTIONS, fit, type Facts, type SolutionId } from '@/lib/solutions'

/** Ten segments, orange to yellow to green (owner, 2026-11-29): the higher the percentage, the further along. Color variables only. */
const TONES = {
  gradual: ['orange-500', 'orange-400', 'orange-400', 'yellow-500', 'yellow-400', 'yellow-400', 'yellow-300', 'green-400', 'green-500', 'green-500'],
  bands: ['orange-500', 'orange-500', 'orange-500', 'yellow-500', 'yellow-500', 'yellow-500', 'green-500', 'green-500', 'green-500', 'green-500'],
}
export type Tone = keyof typeof TONES | 'score'
/** `score` paints every filled segment in the color its last one has reached. */
const color = (tone: Tone, i: number, filled: number) => `var(--${tone === 'score' ? TONES.bands[filled - 1] : TONES[tone][i]})`

/** The efficacy on one line: its name, ten segments (12 x 4 px, 4 apart; owner, 2026-11-30, 16 x 8 before) and the percentage. */
export function Efficacy({ value, name = 'Efficacy', tone = 'bands', bare = false }: { value: number; name?: string; tone?: Tone; bare?: boolean /* the name is already beside it */ }) {
  const filled = Math.round(value / 10)
  return (
    <span role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="flex items-center gap-3">
      {!bare && <span className="shrink-0">{name}</span>}
      <span className="flex h-1 gap-1" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => <span key={i} className="w-3 rounded-full bg-(--neutral-700)" style={i < filled ? { background: color(tone, i, filled) } : undefined} />)}
      </span>
      <span className="text-body-sm-strong text-(--neutral-100)">{value}%</span>
    </span>
  )
}

/** One option for a lasting fix: its estimate and why it is offered, the pros and cons, what to check, and how the estimate was worked out. Used by the conversation and the /#solutions galleries. */
export function SolutionCard({ id, facts = DEMO_FACTS, tone = 'bands', name = 'Efficacy', open = true, selected = false, onSelect, footer }: { footer?: ReactNode; id: SolutionId; facts?: Facts; tone?: Tone; name?: string; open?: boolean; selected?: boolean; onSelect?: () => void }) {
  const o = OPTIONS[id]
  const value = fit(id)
  const Title = onSelect ? 'span' : 'h2' // a heading may not sit inside a button
  const head = (
    <>
      {/* The title and, at the far right, the efficacy on one line (owner, 2026-11-30); on a narrow card the efficacy wraps under the title, still at the right. */}
      <span className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 ${selected ? 'bg-(--neutral-800) pb-4' : ''}`}>
        <Title className="text-body-sm-strong text-(--neutral-100)">{id} · {o.title}</Title>
        <span className="ml-auto"><Efficacy value={value} name={name} tone={tone} /></span>
      </span>
      {/* Why this option, from the recurrence's own counts; shown closed and open (owner, 2026-11-29); on the open card the title is filled and everything under it is `black` (owner, 2026-11-30). */}
      <span className={`px-4 pb-4 ${selected ? 'border-t border-(--neutral-700) pt-4' : 'pt-3'}`}><span className="text-body-sm-strong text-(--neutral-100)">Why this:</span> {o.why(facts)}</span>
    </>
  )
  return (
    <article className={`divide-y divide-(--neutral-700) overflow-hidden rounded-lg border text-body-sm text-(--neutral-200) ${selected ? 'border-(--neutral-600) bg-(--black)' : 'border-(--neutral-700) bg-(--neutral-900)'}`}> {/* solid by default, so the panel's dot texture does not show through (owner, 2026-12-01) */}
      {onSelect ? (
        // The open option never changes on hover.
        <button type="button" aria-pressed={selected} aria-expanded={open} onClick={onSelect} className={`flex w-full cursor-pointer flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${selected ? '' : 'hover:bg-(--neutral-800)'}`}>{head}</button>
      ) : (
        <div className="flex flex-col">{head}</div>
      )}
      {/* Opens and closes like a History report; a tapped one is scrolled into view once it has its height. */}
      <Collapse open={open} onOpened={(el) => onSelect && el.closest('[data-solution]')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })}>
        {() => (
          <div className="divide-y divide-(--neutral-700)">
            <div className="grid grid-cols-2 divide-x divide-(--neutral-700)">
              {([['Pros', PlusCircle, o.pros], ['Cons', MinusCircle, o.cons]] as const).map(([title, Icon, items]) => (
                <div key={title} className="flex flex-col gap-2 p-4">
                  <h3 className="text-body-sm-strong text-(--neutral-100)">{title}</h3>
                  <ul className="flex flex-col gap-2">
                    {items.map((item) => (
                      <li key={item} className="flex gap-2"><Icon weight="fill" className="mt-0.5 size-4 shrink-0 text-(--neutral-300)" aria-hidden />{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="p-4 text-(--neutral-300)">Check on site: {o.check}</p>
            <details className="p-4">
              <summary className="cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">How this is estimated</summary>
              <ul className="mt-2 flex flex-col gap-2">
                {CHECKS.map((c, i) => (
                  <li key={c.label} className="flex justify-between gap-4">
                    <span><span className="text-(--neutral-100)">{c.label}.</span> {c.because(facts)}</span>
                    <span className="shrink-0 whitespace-nowrap">{c.points * o.meets[i]} of {c.points}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-(--neutral-300)">It shows how well the option answers the evidence. It is not a chance of success.</p>
            </details>
            {footer && <div className="flex justify-end p-4">{footer}</div>}
          </div>
        )}
      </Collapse>
    </article>
  )
}
