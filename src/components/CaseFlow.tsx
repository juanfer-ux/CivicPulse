import { useEffect, useRef, useState } from 'react'
import { Check, CircleNotch } from '@phosphor-icons/react'
import { CaseCard, type CaseState } from '@/components/CaseCard'
import { SolutionsAnswer } from '@/components/SolutionsAnswer'
import { Button } from '@/components/ui/button'
import type { Answer } from '@/lib/agent'
import { useAuth } from '@/lib/auth'
import { fetchSentCase, saveCase, type SentCase } from '@/lib/cases'
import { caseDraft, caseRow, type CaseDraft, type SolutionId } from '@/lib/solutions'

const PREPARE_MS = 1600
const Note = ({ children }: { children: string }) => <span className="flex items-center gap-2 text-body-sm text-(--neutral-300)"><Check className="size-4" aria-hidden />{children}</span>

/** The three options in the conversation and the case made from one of them (owner, 2026-11-29): create, review, approve and send (simulated). A recurrence with a case already sent shows that one instead. */
export function SolutionsTurn({ text, solutions, picked, onPick }: { text: string; solutions: NonNullable<Answer['solutions']>; picked: SolutionId | 0; onPick: (id: SolutionId | 0) => void }) {
  const { problemId, facts, record } = solutions
  const { session, can } = useAuth()
  const [earlier, setEarlier] = useState<SentCase | null>(null)
  const [made, setMade] = useState<SolutionId | null>(null)
  const [state, setState] = useState<'preparing' | CaseState>('preparing')
  const saved = useRef<{ id?: string; key?: string }>({})
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    fetchSentCase(problemId).then((s) => live && setEarlier(s), () => {}) // no cases readable: offer to create one, the database still decides
    return () => { live = false }
  }, [problemId])
  useEffect(() => {
    if (!made || state !== 'preparing') return
    const timer = window.setTimeout(() => setState('draft'), PREPARE_MS)
    return () => window.clearTimeout(timer)
  }, [made, state])
  // The case stays readable as it changes: its top when it appears, its foot while deciding.
  useEffect(() => {
    if (made) box.current?.scrollIntoView({ block: state === 'confirm' || state === 'reject' || state === 'sending' ? 'end' : 'start', behavior: 'smooth' })
  }, [made, state])
  const allowed = can('propose_recommendation') && can('decide_recommendation') // drives the screen only; the database enforces it
  const locked = !!earlier || state === 'sending' || state === 'sent'
  const save = async (decision: 'approved' | 'rejected', c: CaseDraft, reason: string) => {
    await saveCase(caseRow(problemId, made!, facts, record, c), decision, reason, saved.current)
    if (decision === 'approved') window.dispatchEvent(new Event('civic:case')) // History shows it
  }
  const footer = (id: SolutionId) =>
    made === id && state !== 'preparing' ? <Note>Case below</Note> : locked ? <Note>A case was already sent</Note> : <Button size="sm" onClick={() => (setMade(id), setState('preparing'))}>Create case</Button>
  return (
    <div className="flex flex-col gap-3">
      <SolutionsAnswer text={text} facts={facts} picked={picked} onPick={onPick} footer={allowed ? footer : undefined} />
      {earlier && (
        <>
          <p className="text-(--fg-secondary)">This recurrence already has a case that was sent.</p>
          <CaseCard draft={earlier.draft} state="sent" onState={() => {}} sentAt={new Date(earlier.at)} sentBy={earlier.by === session?.user.id ? 'you' : 'an operator'} />
        </>
      )}
      {made && !earlier && (
        <div ref={box} className="flex scroll-my-4 flex-col gap-3">
          {state === 'preparing' ? (
            <p className="flex items-center gap-2 text-body-sm text-(--neutral-300)" role="status"><CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Preparing the case</p>
          ) : (
            <>
              <p className="sx-pop text-(--fg-secondary)">This recurrence has a case ready for your review. Nothing is sent until you approve it.</p>
              <CaseCard key={made} draft={caseDraft(made, facts, record)} state={state} onState={setState} save={save} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
