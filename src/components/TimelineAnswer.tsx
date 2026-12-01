import { Fragment } from 'react'
import { Check, Plus } from '@phosphor-icons/react'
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
  return (
    <figure className="group flex w-full flex-col gap-2 rounded-lg border border-(--neutral-700) bg-(--neutral-900) p-[15px]">
      <figcaption className="flex min-h-8 items-center justify-between gap-3">
        <span className="text-body-sm-medium text-foreground">{TIMELINE_CHOICES.find((c) => c.view === view)?.title}</span>
        <span className="opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none" aria-live="polite">
          <AddToModules />
        </span>
      </figcaption>
      {detail ? <TimelineViewChart detail={detail} status={status} view={view} /> : <p className="text-meta text-muted-foreground">Loading…</p>}
    </figure>
  )
}

/** Keeps the recurrence timeline in the AI modules for later (owner, 2026-11-30). One button for both states, so the keyboard keeps its place. */
function AddToModules() {
  const { on, placed, saved, save } = useModules()
  if (!on || placed.some((p) => p.type === 'timeline')) return null
  const added = saved.includes('timeline')
  return (
    <Button size="sm" variant={added ? 'ghost' : 'secondary'} className="gap-1" aria-disabled={added} onClick={() => !added && save('timeline')}>
      {added ? <Check weight="fill" className="size-4" aria-hidden /> : <Plus weight="regular" className="size-4" aria-hidden />}
      {added ? 'In your AI modules' : 'Add to my AI modules'}
    </Button>
  )
}
