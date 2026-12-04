import { Fragment, useEffect, useState } from 'react'
import { ArrowUp, Check, Plus } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { TimelineViewChart } from '@/components/TimelineViews'
import { Button } from '@/components/ui/button'
import type { Answer } from '@/lib/agent'
import { TIMELINE_CHOICES } from '@/lib/timelineViews'
import { useProblemDetail } from '@/lib/useProblemDetail'

/** The history in the conversation (owner, 2026-11-30): a chart straight away, then the other views offered in a sentence, each a link. No menu: it should read as a conversation, not a chatbot. */
export function TimelineAnswer({ result, onAsk }: { result: Answer; onAsk?: (question: string) => void }) {
  const choices = TIMELINE_CHOICES.filter((c) => result.choices?.includes(c.view))
  return (
    <div className="flex flex-col gap-3">
      {result.timeline && <Chart {...result.timeline} />}
      {choices.length > 0 && (
        <p className="text-muted-foreground">
          If it helps, I can also{' '}
          {choices.map(({ view, question, offer }, i) => (
            <Fragment key={view}>
              {i > 0 && (i === choices.length - 1 ? ', or ' : ', ')}
              <button type="button" className="cursor-pointer rounded-xs text-foreground underline decoration-(--neutral-400) underline-offset-4 outline-none hover:decoration-current focus-visible:ring-3 focus-visible:ring-ring/50" title={question} onClick={() => onAsk?.(question)}>{offer}</button>
            </Fragment>
          ))}.
        </p>
      )}
    </div>
  )
}

/** The answer charts' box, at the whole width of the conversation column: a time axis needs it (the other charts stop at --chart-max-w). "Add to my AI modules" shows when the pointer is on the chart or the keyboard reaches it, and always on touch (owner's try, 2026-11-30). */
function Chart({ problemId, status, view }: NonNullable<Answer['timeline']>) {
  const detail = useProblemDetail(problemId)
  const added = useModules().saved.includes('timeline') // an added chart keeps its confirmation in view
  return (
    <figure className="group flex w-full flex-col gap-2 rounded-lg border border-(--neutral-700) bg-(--neutral-900) p-[15px]">
      <figcaption className="flex min-h-8 items-center justify-between gap-3">
        <span className="text-body-sm-medium text-foreground">{TIMELINE_CHOICES.find((c) => c.view === view)?.title}</span>
        <span className={`${added ? 'opacity-100' : 'opacity-0'} transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none`} aria-live="polite">
          <AddToModules />
        </span>
      </figcaption>
      {detail ? <TimelineViewChart detail={detail} status={status} view={view} /> : <p className="text-meta text-muted-foreground">Loading…</p>}
    </figure>
  )
}

/** How long after the click the Add button confirms (owner, 2026-12-04: it must be sequential): the neon line runs, the AI modules button celebrates on the map (~1 s in, the last spark fades at ~3 s), and a beat later (0.3 s, owner: a subtle one) this button changes. */
const CONFIRM_MS = 3300

/** Keeps the recurrence timeline in the AI modules for later (owner, 2026-11-30). One button for both states, so the keyboard keeps its place. */
export function AddToModules() {
  const { on, placed, saved, save, sidebarOpen, toggleSidebar } = useModules()
  const saving = saved.includes('timeline') // clicked: the line and the celebration run first
  const [added, setAdded] = useState(saving) // then this button confirms, and the cue shows
  if (!saving && added) setAdded(false) // the modules started again
  useEffect(() => {
    if (!saving || added) return
    const t = setTimeout(() => setAdded(true), CONFIRM_MS)
    return () => clearTimeout(t)
  }, [saving, added])
  if (!on || placed.some((p) => p.type === 'timeline')) return null
  return (
    <span className="flex flex-wrap items-center justify-end gap-3">
      {/* Once added (owner, 2026-12-04, option D6): the button itself confirms where the eyes are (it pulses cobalt twice), and a cue opens the AI modules, where the module now lives. The AI modules button on the map celebrates too, far from here. */}
      <Button size="sm" variant={added ? 'ghost' : 'secondary'} className={`gap-1 ${added ? 'ai-local border border-(--cobalt-300) bg-(--cobalt-600)/30 text-(--cobalt-100) hover:bg-(--cobalt-600)/30' : ''}`} aria-disabled={saving} onClick={(e) => { if (saving) return; const r = e.currentTarget.getBoundingClientRect(); save('timeline', r.top + r.height / 2) }}>
        {added ? <Check weight="fill" className="fill-stroke size-4 text-(--cobalt-300)" aria-hidden /> : <Plus weight="regular" className="size-4" aria-hidden />}
        {added ? 'Added to my AI modules' : 'Add to my AI modules'}
      </Button>
      {added && !sidebarOpen && (
        <button type="button" onClick={toggleSidebar} className="sx-pop inline-flex items-center gap-1 rounded-sm px-1 text-caption-medium text-(--cobalt-200) underline-offset-4 hover:text-(--cobalt-100) hover:underline focus-visible:outline-2 focus-visible:outline-(--cobalt-300)" style={{ animationDelay: '.4s' }}>
          <ArrowUp weight="regular" className="size-4" aria-hidden />See it in AI modules
        </button>
      )}
    </span>
  )
}
