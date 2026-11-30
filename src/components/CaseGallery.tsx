import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, CircleNotch, PaperPlaneTilt } from '@phosphor-icons/react'
import { CaseCard, type CaseState } from '@/components/CaseCard'
import { Composer } from '@/components/Composer'
import { Pick } from '@/components/ConnectorGallery'
import { Question } from '@/components/InvestigatePanel'
import { RecurrenceDetailHeader } from '@/components/RecurrenceDetailHeader'
import { SolutionsAnswer } from '@/components/SolutionsAnswer'
import { SolutionMap } from '@/components/SolutionsGallery'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DEMO_FACTS, caseDraft, type SolutionId } from '@/lib/solutions'

/** Dev-only gallery at /#case (owner, 2026-11-29): from a picked option to a case that is approved and sent (simulated). Made-up data; nothing here is saved or sent. */
const PLACE = { address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: '2026-09-16T17:35:00Z', to: '2026-11-26T00:50:00Z' }
type Step = 'none' | 'preparing' | CaseState
const PREPARE_MS = 1600

export function CaseGallery() {
  const [picked, setPicked] = useState<SolutionId | 0>(2)
  const [made, setMade] = useState<SolutionId>(2) // the option the case is about
  const [step, setStep] = useState<Step>('none')
  const [run, setRun] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (step !== 'preparing') return
    const timer = window.setTimeout(() => setStep('draft'), PREPARE_MS)
    return () => window.clearTimeout(timer)
  }, [step])
  // The case must be readable as it changes: its top when it appears, its foot while deciding.
  useEffect(() => {
    if (step === 'none') return
    box.current?.scrollIntoView({ block: step === 'confirm' || step === 'reject' || step === 'sending' ? 'end' : 'start', behavior: 'smooth' })
  }, [step])
  const onState = useCallback((s: CaseState) => setStep(s), [])
  const jump = (s: Step) => (setStep(s), setPicked(made))
  return (
    <main className="flex h-screen flex-col gap-3 bg-(--neutral-900) p-3 text-(--neutral-100)">
      <div className="flex flex-wrap items-end gap-6">
        <h1 className="text-heading">The case: approve and send</h1>
        <Pick label="Show" options={[['none', 'Start'], ['draft', 'Draft'], ['edit', 'Edit'], ['reject', 'Reject'], ['confirm', 'Confirm'], ['sent', 'Sent'], ['rejected', 'Rejected']]} value={step === 'preparing' || step === 'sending' ? 'draft' : step} onChange={jump} />
        <button type="button" onClick={() => (setStep('none'), setPicked(2), setMade(2), setRun((n) => n + 1))} className="cursor-pointer rounded-md border border-(--neutral-500) px-3 py-1.5 text-body-sm outline-none hover:bg-(--neutral-800) focus-visible:ring-2 focus-visible:ring-ring">Start over</button>
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-lg border border-(--neutral-700)">
        <section aria-label="Agent" className="flex w-[700px] shrink-0 flex-col border-r border-(--neutral-700) bg-(--neutral-900)">
          <h2 className="truncate px-4 py-3 text-label text-(--fg-emphasis)">Cl 12B #3-30</h2>
          <RecurrenceDetailHeader category="Obstructive Parking" reference={PLACE.reference} locality="La Candelaria" status="active" />
          <ScrollArea className="min-h-0 flex-1" viewportClassName="[&>div]:!block">
            <div key={run} className="mx-auto flex w-full max-w-[calc(var(--agent-content-w)+80px)] flex-col gap-6 px-10 py-12 text-body">
              <Question text="Do you have any recommendations for solving this for good?" />
              <SolutionsAnswer text="This recurrence could be stopped in three ways. Tap one to see it on the map." facts={DEMO_FACTS} picked={picked} onPick={setPicked}
                footer={(id) => (step === 'none' || id !== made ? <Button size="sm" onClick={() => (setMade(id), setStep('preparing'))}>Create case</Button> : <span className="flex items-center gap-2 text-body-sm text-(--neutral-300)"><Check className="size-4" aria-hidden />Case below</span>)} />
              {step !== 'none' && (
                <div ref={box} className="flex scroll-my-4 flex-col gap-3">
                  {step === 'preparing' ? (
                    <p className="flex items-center gap-2 text-body-sm text-(--neutral-300)" role="status"><CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />Preparing the case</p>
                  ) : (
                    <>
                      <p className="sx-pop text-(--fg-secondary)">This recurrence has a case ready for your review. Nothing is sent until you approve it.</p>
                      <CaseCard key={made} draft={caseDraft(made, DEMO_FACTS, PLACE)} state={step} onState={onState} />
                    </>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
          <form onSubmit={(e) => e.preventDefault()} className="px-4 py-5"><Composer value="" onChange={() => {}} busy={false} /></form>
        </section>
        <div className="relative min-w-0 flex-1">
          <SolutionMap id={picked} closer={0.3} className="absolute inset-0" />
          {step === 'sent' && (
            // A preview of the entry History would get.
            <div className="sx-pop absolute top-3 right-3 z-10 w-[306px] overflow-hidden rounded-md border border-(--neutral-700) bg-(--black)">
              <div className="flex items-center gap-2.5 border-b border-(--neutral-800) px-[9px] py-[7px]"><PaperPlaneTilt weight="fill" className="size-4 text-(--blue-300)" aria-hidden /><p className="text-body-medium text-(--blue-300)">Case Sent</p></div>
              <p className="px-[15px] py-4 text-caption text-(--fg-secondary)">{caseDraft(made, DEMO_FACTS, PLACE).action} To Secretaría Distrital de Movilidad (simulated).</p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
