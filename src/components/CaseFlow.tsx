import { Fragment, useEffect, useRef, useState } from 'react'
import { Check, CircleNotch } from '@phosphor-icons/react'
import { CaseCard, type CaseState } from '@/components/CaseCard'
import { SolutionsAnswer } from '@/components/SolutionsAnswer'
import { Button } from '@/components/ui/button'
import type { Answer } from '@/lib/agent'
import { useAuth } from '@/lib/auth'
import type { SentEvent } from '@/lib/problems'
import { caseDraft, type SolutionId } from '@/lib/solutions'
import { TIMELINE_CHOICES } from '@/lib/timelineViews'

const FOLLOW_UPS = TIMELINE_CHOICES.filter((c) => c.view !== 'vehicles') // what to look at once the case is out: when to patrol, and how often it happens
const PREPARE_MS = 2800 // (1600 until 2026-11-30, owner: longer, so it feels natural)
/** History listens (Dashboard); null takes the sent case back. */
const announce = (detail: SentEvent | null) => void window.dispatchEvent(new CustomEvent('civic:case', { detail }))
const Note = ({ children }: { children: string }) => <span className="flex items-center gap-2 text-body-sm text-(--neutral-300)"><Check className="size-4" aria-hidden />{children}</span>

/** The three options in the conversation and the case made from one of them (owner, 2026-11-29): create, review, approve and send. Simulated and not stored (prototype, 2026-11-30): a refresh, or leaving the conversation, puts the case back to not sent. */
export function SolutionsTurn({ text, solutions, picked, onPick, onAsk }: { text: string; solutions: NonNullable<Answer['solutions']>; picked: SolutionId | 0; onPick: (id: SolutionId | 0) => void; onAsk?: (question: string) => void }) {
  const { problemId, facts, record } = solutions
  const { can, profile } = useAuth()
  const [made, setMade] = useState<SolutionId | null>(null)
  const [state, setState] = useState<'preparing' | CaseState>('preparing')
  const to = useRef('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state !== 'sent') return
    announce({ problemId, kind: 'case_sent', created_at: new Date().toISOString(), to: to.current, by: profile?.full_name ?? undefined }) // not taken back when the conversation goes: Dashboard drops it when the recurrence is left
  }, [state, problemId, profile?.full_name])
  const creating = !!made && state !== 'sent'
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('case-wide', { detail: creating })) // App takes the agent panel to 50 % and Dashboard puts the right sidebar away (owner, 2026-12-02)
    return () => void window.dispatchEvent(new CustomEvent('case-wide', { detail: false }))
  }, [creating])
  useEffect(() => {
    if (!made || state !== 'preparing') return
    const timer = window.setTimeout(() => setState('draft'), PREPARE_MS)
    return () => window.clearTimeout(timer)
  }, [made, state])
  // The case's foot stays in view from the draft on, so Approve and send is never hidden (owner, 2026-12-02; before, the draft was scrolled to its top and its buttons were cut off).
  useEffect(() => {
    if (made) box.current?.scrollIntoView({ block: state === 'preparing' ? 'start' : 'end', behavior: 'smooth' })
  }, [made, state])
  const allowed = can('propose_recommendation') && can('decide_recommendation') // who is offered a case
  const locked = state === 'sending' || state === 'sent'
  const footer = (id: SolutionId) =>
    made === id ? <Note>Case below</Note> : locked ? <Note>A case was already sent</Note> : <Button size="sm" onClick={() => (setMade(id), setState('preparing'))}>Create case</Button>
  return (
    <div className="flex flex-col gap-3">
      <SolutionsAnswer text={text} facts={facts} picked={picked} onPick={onPick} footer={allowed ? footer : undefined} />
      {made && (
        <div ref={box} className="flex scroll-my-4 flex-col gap-3">
          {state === 'preparing' ? (
            <p className="flex items-center gap-2 text-body-sm text-(--neutral-300)" role="status"><CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Preparing the case</p>
          ) : (
            <>
              <p className="sx-pop text-(--fg-secondary)">This recurrence’s case is ready for you to look over. Nothing goes out until you approve it.</p>
              <CaseCard key={made} draft={caseDraft(made, facts, record)} state={state} onState={setState} onSend={(recipient) => (to.current = recipient)} />
              {state === 'sent' && (
                <p className="sx-pop text-(--fg-secondary)"> {/* the agent answers once it is sent (owner, 2026-12-02): templated from the case's own numbers, no promise of a reply */}
                  This recurrence’s case is now with {to.current} (simulated). It rests on {record.returns} returns across {record.occurrences} occurrences. If it helps, I can also{' '}
                  {FOLLOW_UPS.map(({ question, offer }, i) => (
                    <Fragment key={question}>
                      {i > 0 && ', or '}
                      <button type="button" className="cursor-pointer rounded-xs text-foreground underline decoration-(--neutral-400) underline-offset-4 outline-none hover:decoration-current focus-visible:ring-3 focus-visible:ring-ring/50" title={question} onClick={() => onAsk?.(question)}>{offer}</button>
                    </Fragment>
                  ))}.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
