import { CheckCircle, Question, WarningCircle, type Icon } from '@phosphor-icons/react'
import { MATCH_LABEL, matchOf, type Match } from '@/lib/categoryMatch'

const LOOK: Record<Match, { Icon: Icon; color: string }> = {
  likely: { Icon: CheckCircle, color: 'var(--green-500)' },
  possibly: { Icon: Question, color: 'var(--yellow-500)' },
  unsure: { Icon: WarningCircle, color: 'var(--orange-500)' },
}

/** "Likely / Possibly / Unsure" with a solid icon (it only informs; the word carries the meaning, the color helps): how sure the AI is about the category it picked (owner, 2026-12-01). */
export function CategoryMatch({ confidence, gap = 'gap-1.5' }: { confidence: number | null; gap?: string }) {
  const match = matchOf(confidence)
  if (!match) return <>-</>
  const { Icon, color } = LOOK[match]
  return (
    <span className={`inline-flex items-center ${gap}`}>
      <Icon weight="fill" size={16} style={{ color }} className="fill-stroke" aria-hidden />
      {MATCH_LABEL[match]}
    </span>
  )
}
