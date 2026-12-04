import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowsClockwise, Check, CircleNotch, Image, Prohibit, Sparkle } from '@phosphor-icons/react'
import { Efficacy } from '@/components/SolutionCard'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CaseDraft } from '@/lib/solutions'

export type CaseState = 'draft' | 'edit' | 'reject' | 'sending' | 'sent' | 'rejected'
export const SEND_MS = 5000 // the time to take it back (owner, 2026-12-04, a try; 2600 before, 1600 until 2026-11-30)
const FIELD = 'w-full rounded-sm border border-input bg-card px-3 py-2 text-body-sm outline-none focus-visible:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50'

/** Placeholders until the owner's photos arrive. */
function Photos() {
  return (
    <ul className="grid grid-cols-4 gap-2">
      {[1, 2, 3, 4].map((n) => (
        <li key={n} className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-sm bg-(--neutral-800) text-caption text-(--neutral-300)"><Image weight="fill" className="size-5" aria-hidden />Photo {n}</li>
      ))}
    </ul>
  )
}
const Bullets = ({ items }: { items: string[] }) => <ul className="list-disc pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>

/** What the authority receives, in two columns: the label at the left, the content at the right (the owner's pick in /#case, 2026-11-29). */
function Body({ c }: { c: CaseDraft }) {
  const rows: [string, ReactNode][] = [
    ['To', c.to],
    ['Subject', c.subject],
    ...(c.recurrence ? [['Recurring problem', <p key="r" className="flex gap-2"><ArrowsClockwise weight="fill" className="fill-stroke mt-0.5 size-4 shrink-0 text-(--orange-500)" aria-hidden />{c.recurrence}</p>] as [string, ReactNode]] : []),
    ['Problem', c.problem],
    ['Proposed action', c.action],
    ['Evidence', <Bullets key="e" items={c.evidence} />],
    ['Photos', <Photos key="p" />],
    ['Check on site', c.check.replace(/^./, (x) => x.toUpperCase())],
    ['Efficacy', <Efficacy key="x" value={c.efficacy} bare />],
  ]
  return (
    <dl className="divide-y divide-(--neutral-700)">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-3">
          <dt className="text-(--neutral-300)">{label}</dt>
          <dd className="min-w-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The case a person reviews, approves or rejects (owner, 2026-11-29). Sending is simulated and nothing is stored; `onSend` says who it is going to. */
export function CaseCard({ draft, state, onState, onSend }: { draft: CaseDraft; state: CaseState; onState: (s: CaseState) => void; onSend?: (to: string) => void }) {
  const [c, setC] = useState(draft)
  const [edited, setEdited] = useState(draft)
  const [reason, setReason] = useState('')
  const [sentAt, setSentAt] = useState(() => new Date())
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), []) // leaving the conversation drops a send still waiting
  function send() {
    onSend?.(c.to)
    onState('sending')
    timer.current = window.setTimeout(() => {
      setSentAt(new Date())
      onState('sent')
    }, SEND_MS)
  }
  function undo() {
    window.clearTimeout(timer.current)
    onState('draft')
  }
  const when = sentAt.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const status = state === 'sent' ? 'Sent (simulated)' : state === 'rejected' ? 'Rejected' : 'Draft, not sent'
  return (
    <article aria-label="Case" className="overflow-hidden rounded-lg border border-(--neutral-700) text-body-sm text-(--neutral-200)">
      <header className="flex items-center justify-between gap-3 border-b border-(--neutral-700) bg-(--neutral-800) p-4">
        <h3 className="text-body-sm-strong text-(--neutral-100)">Case for the authority</h3>
        <span role="status" className={`flex items-center gap-1.5 ${state === 'sent' ? 'text-(--green-400)' : state === 'rejected' ? 'text-(--red-300)' : 'text-(--neutral-300)'}`}>
          {state === 'sent' && <Check weight="fill" className="fill-stroke size-4" aria-hidden />}
          {state === 'rejected' && <Prohibit weight="fill" className="fill-stroke size-4" aria-hidden />}
          {status}
        </span>
      </header>
      {state === 'sent' ? (
        <>
          <p className="p-4">Sent to {c.to} on {when}, approved by you. This is a simulation: nothing left CivicPulse.</p>
          <details className="border-t border-(--neutral-700)">
            <summary className="cursor-pointer p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">View the case</summary>
            <div className="border-t border-(--neutral-700)"><Body c={c} /></div>
          </details>
        </>
      ) : state === 'rejected' ? (
        <div className="flex flex-col items-start gap-3 p-4">
          <p>Reason: {reason || 'No longer needed.'}</p>
          <Button size="sm" variant="outline" onClick={() => onState('draft')}>Create a new case</Button>
        </div>
      ) : state === 'edit' ? (
        <form className="flex flex-col gap-3 p-4" onSubmit={(e) => (e.preventDefault(), setC(edited), onState('draft'))}>
          <label className="flex flex-col gap-1">To<Input value={edited.to} onChange={(e) => setEdited({ ...edited, to: e.target.value })} required /></label>
          <label className="flex flex-col gap-1">Problem<textarea className={FIELD} rows={4} value={edited.problem} onChange={(e) => setEdited({ ...edited, problem: e.target.value })} required /></label>
          <label className="flex flex-col gap-1">Proposed action<textarea className={FIELD} rows={3} value={edited.action} onChange={(e) => setEdited({ ...edited, action: e.target.value })} required /></label>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => (setEdited(c), onState('draft'))}>Cancel</Button>
            <Button type="submit" size="sm">Save changes</Button>
          </div>
        </form>
      ) : (
        <>
          <Body c={c} />
          <div className="flex flex-col gap-3 border-t border-(--neutral-700) p-4">
            {state === 'reject' ? (
              <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), onState('rejected'))}>
                <label className="flex flex-col gap-1">Why reject it?<textarea className={FIELD} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required autoFocus /></label>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => onState('draft')}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={!reason.trim()}>Reject case</Button>
                </div>
              </form>
            ) : state === 'sending' ? (
              <div className="flex flex-col gap-2" role="status"> {/* an undo window (owner, 2026-12-04): the bar fills while it waits, Undo takes the case back to a draft */}
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2"><CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Sending to {c.to} (simulated)…</span>
                  <Button size="sm" variant="outline" onClick={undo}>Undo</Button>
                </div>
                <div className="relative h-0.5 overflow-hidden bg-(--neutral-700)"><span className="sx-fill absolute top-0 left-0 block h-0.5 bg-gradient-to-r from-(--cobalt-400) to-(--cobalt-100) shadow-[0_0_14px_3px_var(--cobalt-300)]" style={{ animationDuration: `${SEND_MS}ms` }} /></div> {/* the AI modules' neon line (owner, 2026-12-04): its gradient and glow, but one bar from A to B: the start stays put and the bar widens once */}
              </div>
            ) : (
              <>
                <Alert className="border-0 bg-(--neutral-800)/60 [--alert-icon:var(--cobalt-200)]" icon={<Sparkle weight="fill" className="size-5" aria-hidden />} title="Drafted by AI">Check it before sending. The final decision rests with the responsible official.</Alert>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => onState('reject')}>Reject</Button>
                  <Button size="sm" variant="outline" onClick={() => onState('edit')}>Edit</Button>
                  <Button size="sm" onClick={send}>Approve and send</Button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </article>
  )
}
