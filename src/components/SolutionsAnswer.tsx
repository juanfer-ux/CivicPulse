import { useEffect, useState, type ReactNode } from 'react'
import { Check, CircleNotch, Sparkle } from '@phosphor-icons/react'
import { SolutionCard } from '@/components/SolutionCard'
import { Alert } from '@/components/ui/alert'
import { AI_NOTE, IDS, THINKING, THINK_MS, type Facts, type SolutionId } from '@/lib/solutions'

/** The steps while an answer is made (the three options by default): one at a time until it arrives (`done`: all ticked). */
export function ThinkingSteps({ done = false, steps = THINKING }: { done?: boolean; steps?: string[] }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (done || step >= steps.length - 1) return // the last step keeps turning until the answer is there
    const timer = window.setTimeout(() => setStep(step + 1), THINK_MS)
    return () => window.clearTimeout(timer)
  }, [done, step, steps.length])
  return (
    <ul className="flex flex-col gap-2 text-body-sm text-(--neutral-300)" aria-live="polite">
      {steps.slice(0, done ? steps.length : step + 1).map((label, i) => (
        <li key={label} className={`flex items-center gap-2 ${done ? '' : 'sx-pop'}`}>
          {done || i < step ? <Check className="size-4" aria-hidden /> : <CircleNotch className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
          {label}
        </li>
      ))}
    </ul>
  )
}

/** The answer with three options (owner, 2026-11-29): what it says, one AI note, then compact cards; a tapped card opens and is drawn on the map. */
export function SolutionsAnswer({ text, facts, picked, onPick, footer }: { text: string; facts: Facts; picked: SolutionId | 0; onPick: (id: SolutionId | 0) => void; footer?: (id: SolutionId) => ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <ThinkingSteps done />
      <p className="sx-pop text-(--fg-secondary)">{text}</p>
      <Alert variant="info" className="sx-pop" icon={<Sparkle weight="fill" className="fill-stroke size-5" aria-hidden />} title="AI estimates, not confirmed">{AI_NOTE}</Alert>
      {IDS.map((id, i) => (
        <div key={id} data-solution={id} className="sx-pop scroll-my-4" style={{ animationDelay: `${0.2 + i * 0.2}s` }}>
          <SolutionCard id={id} facts={facts} selected={picked === id} open={picked === id} onSelect={() => onPick(picked === id ? 0 : id)} footer={footer?.(id)} />
        </div>
      ))}
    </div>
  )
}
