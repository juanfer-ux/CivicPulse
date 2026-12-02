import { useEffect, useRef, useState } from 'react'
import { Check, CircleNotch } from '@phosphor-icons/react'
import { CaseCard, type CaseState } from '@/components/CaseCard'
import { SolutionsAnswer } from '@/components/SolutionsAnswer'
import { Button } from '@/components/ui/button'
import type { Answer } from '@/lib/agent'
import { useAuth } from '@/lib/auth'
import type { SentEvent } from '@/lib/problems'
import { caseDraft, type SolutionId } from '@/lib/solutions'

const PREPARE_MS = 2800 // (1600 until 2026-11-30, owner: longer, so it feels natural)
/** History listens (Dashboard); null takes the sent case back. */
const announce = (detail: SentEvent | null) => void window.dispatchEvent(new CustomEvent('civic:case', { detail }))
const Note = ({ children }: { children: string }) => <span className="flex items-center gap-2 text-body-sm text-(--neutral-300)"><Check className="size-4" aria-hidden />{children}</span>

/** The three options in the conversation and the case made from one of them (owner, 2026-11-29): create, review, approve and send. Simulated and not stored (prototype, 2026-11-30): a refresh, or leaving the conversation, puts the case back to not sent. */
export function SolutionsTurn({ text, solutions, picked, onPick }: { text: string; solutions: NonNullable<Answer['solutions']>; picked: SolutionId | 0; onPick: (id: SolutionId | 0) => void }) {
  const { problemId, facts, record } = solutions
  const { can } = useAuth()
  const [made, setMade] = useState<SolutionId | null>(null)
  const [state, setState] = useState<'preparing' | CaseState>('preparing')
  const to = useRef('')
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state !== 'sent') return
    announce({ problemId, kind: 'case_sent', created_at: new Date().toISOString(), to: to.current })
    return () => announce(null)
  }, [state, problemId])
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
  // The case stays readable as it changes: its top when it appears, its foot while deciding.
  useEffect(() => {
    if (made) box.current?.scrollIntoView({ block: state === 'reject' || state === 'sending' ? 'end' : 'start', behavior: 'smooth' })
  }, [made, state])
  const allowed = can('propose_recommendation') && can('decide_recommendation') // who is offered a case
  const locked = state === 'sending' || state === 'sent'
  const footer = (id: SolutionId) =>
    made === id && state !== 'preparing' ? <Note>Case below</Note> : locked ? <Note>A case was already sent</Note> : <Button size="sm" onClick={() => (setMade(id), setState('preparing'))}>Create case</Button>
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
            </>
          )}
        </div>
      )}
    </div>
  )
}
