import { useEffect, useState } from 'react'
import { Composer } from '@/components/Composer'
import { Question } from '@/components/InvestigatePanel'
import { RecurrenceDetailHeader } from '@/components/RecurrenceDetailHeader'
import { SolutionsAnswer, ThinkingSteps } from '@/components/SolutionsAnswer'
import { SolutionMap } from '@/components/SolutionsGallery'
import { ScrollArea } from '@/components/ui/scroll-area'
import { DEMO_FACTS, THINKING, THINK_MS, type SolutionId } from '@/lib/solutions'

/** Dev-only gallery at /#solutions-chat (owner, 2026-11-29): the three options in a conversation, with the chosen one drawn on the map beside it. Made-up data; nothing here changes the app. */
function Conversation({ picked, onPick }: { picked: SolutionId | 0; onPick: (id: SolutionId | 0) => void }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setDone(true), THINKING.length * THINK_MS)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <div className="mx-auto flex w-full max-w-[calc(var(--agent-content-w)+80px)] flex-col gap-6 px-10 py-12 text-body">
      <Question text="Do you have any recommendations for solving this for good?" />
      {done ? <SolutionsAnswer text="This recurrence could be stopped in three ways. Tap one to see it on the map." facts={DEMO_FACTS} picked={picked} onPick={onPick} /> : <ThinkingSteps />}
    </div>
  )
}

export function SolutionsChatGallery() {
  const [picked, setPicked] = useState<SolutionId | 0>(0)
  const [run, setRun] = useState(0)
  return (
    <main className="flex h-screen flex-col gap-3 bg-(--neutral-900) p-3 text-(--neutral-100)">
      <div className="flex flex-wrap items-center gap-6">
        <h1 className="text-heading">The three options in the conversation</h1>
        <button type="button" onClick={() => (setPicked(0), setRun((n) => n + 1))} className="cursor-pointer rounded-md border border-(--neutral-500) px-3 py-1.5 text-body-sm outline-none hover:bg-(--neutral-800) focus-visible:ring-2 focus-visible:ring-ring">Replay</button>
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden rounded-lg border border-(--neutral-700)">
        <section aria-label="Agent" className="flex w-[700px] shrink-0 flex-col border-r border-(--neutral-700) bg-(--neutral-900)">
          <h2 className="truncate px-4 py-3 text-label text-(--fg-emphasis)">Cl 12B #3-30</h2>
          <RecurrenceDetailHeader category="Obstructive Parking" reference="PR-00097" locality="La Candelaria" status="active" />
          <ScrollArea className="min-h-0 flex-1" viewportClassName="[&>div]:!block">
            <Conversation key={run} picked={picked} onPick={setPicked} />
          </ScrollArea>
          <form onSubmit={(e) => e.preventDefault()} className="px-4 py-5"><Composer value="" onChange={() => {}} busy={false} /></form>
        </section>
        <SolutionMap id={picked} run={run} closer={0.3} className="h-full min-w-0 flex-1" />
      </div>
    </main>
  )
}
