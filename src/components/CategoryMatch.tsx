import { Check, ExclamationMark, Question, type Icon } from '@phosphor-icons/react'
import { MATCH_LABEL, matchOf, type Match } from '@/lib/categoryMatch'

const LOOK: Record<Match, { Icon: Icon; color: string; mark: string }> = {
  likely: { Icon: Check, color: 'var(--green-500)', mark: 'var(--green-900)' },
  possibly: { Icon: Question, color: 'var(--yellow-500)', mark: 'var(--yellow-900)' },
  unsure: { Icon: ExclamationMark, color: 'var(--orange-500)', mark: 'var(--orange-900)' },
}

/** "Likely / Possibly / Unsure" with a solid icon (it only informs; the word carries the meaning, the color helps; a coloured box with a dark mark since 2026-12-03): how sure the AI is about the category it picked (owner, 2026-12-01). */
export function CategoryMatch({ confidence, gap = 'gap-1.5' }: { confidence: number | null; gap?: string }) {
  const match = matchOf(confidence)
  if (!match) return <>-</>
  const { Icon, color, mark } = LOOK[match]
  return (
    <span className={`inline-flex items-center ${gap}`}>
      <span className="grid size-[18px] shrink-0 place-items-center rounded-sm" style={{ background: color, color: mark }} aria-hidden>{/* a coloured 18 px box with a dark mark: check, question or exclamation (owner, 2026-12-03; Figma Category Match) */}
        <Icon size={16} />
      </span>
      {MATCH_LABEL[match]}
    </span>
  )
}
