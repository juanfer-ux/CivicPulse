import { MATCH_LABEL, matchOf, type Match } from '@/lib/categoryMatch'

// Figma Category Match (owner, 2026-12-04): the word alone, no icon and no outline, in caption-strong; its colour is -500 (-300 for orange). It was an outlined chip with a mark until then.
const WORD: Record<Match, string> = { likely: 'var(--green-500)', possibly: 'var(--yellow-500)', unsure: 'var(--orange-300)' }

/** The word, its box trimmed to the capitals (Figma: 9 px tall, 1 px at the sides and below), so a block of 4 px above and below it is 18 px. */
function Chip({ color, children }: { color: string; children: string }) {
  return <span className="inline-block px-px pb-px text-caption-strong [text-box:trim-both_cap_alphabetic]" style={{ color }}>{children}</span>
}

/** "Confident / Cautious / Doubtful" (owner, 2026-12-04; Likely / Possibly / Unsure before) as a plain coloured word (it only informs; no icon, no outline since 2026-12-04): how sure the AI is about the category it picked (owner, 2026-12-01). */
export function CategoryMatch({ confidence }: { confidence: number | null; gap?: string }) {
  const match = matchOf(confidence)
  return match ? <Chip color={WORD[match]}>{MATCH_LABEL[match]}</Chip> : <>-</>
}

// A person's validation (owner, 2026-12-03), the same word: validated is green, still waiting is yellow, rejected is orange.
const VALIDATION: Record<string, { label: string; color: string }> = {
  human_validated: { label: 'Validated', color: WORD.likely },
  pending: { label: 'Pending', color: WORD.possibly },
  human_rejected: { label: 'Rejected', color: WORD.unsure },
}

export function ValidationStatus({ status }: { status: string }) {
  const v = VALIDATION[status]
  return v ? <Chip color={v.color}>{v.label}</Chip> : <>{status}</>
}
