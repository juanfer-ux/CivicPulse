import { useState, type ReactNode } from 'react'
import { ArrowsClockwise, Check, CircleNotch, Image, PaperPlaneTilt, Prohibit, Sparkle } from '@phosphor-icons/react'
import { Efficacy } from '@/components/SolutionCard'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CaseDraft } from '@/lib/solutions'

export type CaseState = 'draft' | 'edit' | 'reject' | 'confirm' | 'sending' | 'sent' | 'rejected'
const SEND_MS = 1600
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
    ...(c.recurrence ? [['Recurring problem', <p key="r" className="flex gap-2"><ArrowsClockwise weight="fill" className="mt-0.5 size-4 shrink-0 text-(--orange-500)" aria-hidden />{c.recurrence}</p>] as [string, ReactNode]] : []),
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

/** The case a person reviews, approves or rejects (owner, 2026-11-29). Sending is simulated; `save` records the decision (without it, in the gallery, nothing is saved). */
export function CaseCard({ draft, state, onState, save, sentAt: sentBefore, sentBy = 'you' }: { draft: CaseDraft; state: CaseState; onState: (s: CaseState) => void; save?: (decision: 'approved' | 'rejected', c: CaseDraft, reason: string) => Promise<void>; sentAt?: Date; sentBy?: string }) {
  const [c, setC] = useState(draft)
  const [edited, setEdited] = useState(draft)
  const [reason, setReason] = useState('')
  const [sentAt, setSentAt] = useState(() => sentBefore ?? new Date())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Written from the click, never from an effect, so a decision cannot be recorded twice.
  async function decide(decision: 'approved' | 'rejected') {
    setError('')
    setBusy(true)
    if (decision === 'approved') onState('sending')
    try {
      await Promise.all([save?.(decision, c, decision === 'rejected' ? reason : ''), decision === 'approved' ? new Promise((done) => setTimeout(done, SEND_MS)) : null])
      setSentAt(new Date())
      onState(decision === 'approved' ? 'sent' : 'rejected')
    } catch (e) {
      setError(`Not saved: ${e instanceof Error ? e.message : (e as { message?: string }).message ?? 'something went wrong'}`)
      if (decision === 'approved') onState('confirm')
    }
    setBusy(false)
  }
  const when = sentAt.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const status = state === 'sent' ? 'Sent (simulated)' : state === 'rejected' ? 'Rejected' : 'Draft, not sent'
  return (
    <article aria-label="Case" className="overflow-hidden rounded-lg border border-(--neutral-700) text-body-sm text-(--neutral-200)">
      <header className="flex items-center justify-between gap-3 border-b border-(--neutral-700) bg-(--neutral-800) p-4">
        <h3 className="text-body-sm-strong text-(--neutral-100)">Case for the authority</h3>
        <span role="status" className={`flex items-center gap-1.5 ${state === 'sent' ? 'text-(--green-400)' : state === 'rejected' ? 'text-(--red-300)' : 'text-(--neutral-300)'}`}>
          {state === 'sent' && <Check weight="fill" className="size-4" aria-hidden />}
          {state === 'rejected' && <Prohibit weight="fill" className="size-4" aria-hidden />}
          {status}
        </span>
      </header>
      {state === 'sent' ? (
        <>
          <p className="p-4">Sent to {c.to} on {when}, approved by {sentBy}. This is a simulation: nothing left CivicPulse.</p>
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
            {error && <p role="alert" className="text-(--red-300)">{error}</p>}
            {state === 'reject' ? (
              <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), void decide('rejected'))}>
                <label className="flex flex-col gap-1">Why reject it? It is kept with the case.<textarea className={FIELD} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required autoFocus /></label>
                <div className="flex justify-end gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => onState('draft')}>Cancel</Button>
                  <Button type="submit" size="sm" disabled={busy || !reason.trim()}>Reject case</Button>
                </div>
              </form>
            ) : state === 'confirm' ? (
              <>
                <p className="text-(--neutral-100)">Send this case to {c.to}? This is a simulation: nothing leaves CivicPulse.</p>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => onState('draft')}>Cancel</Button>
                  <Button size="sm" disabled={busy} onClick={() => void decide('approved')}><PaperPlaneTilt weight="regular" aria-hidden />Send</Button>
                </div>
              </>
            ) : state === 'sending' ? (
              <p className="flex items-center justify-end gap-2" role="status"><CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Sending (simulated)…</p>
            ) : (
              <>
                <Alert className="border-0 bg-(--neutral-800)/60 [--alert-icon:var(--cobalt-200)]" icon={<Sparkle weight="fill" className="size-5" aria-hidden />} title="Drafted by AI">Check it before sending. The final decision rests with the responsible official.</Alert>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => onState('reject')}>Reject</Button>
                  <Button size="sm" variant="outline" onClick={() => onState('edit')}>Edit</Button>
                  <Button size="sm" onClick={() => onState('confirm')}>Approve and send</Button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </article>
  )
}
