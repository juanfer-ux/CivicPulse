// How sure the AI is that a report fits the category it picked (owner, 2026-12-01): shown in words, not as a percentage.
// It says nothing about whether the report is real; that is the person's validation. No imports, so tests can load it.

export type Match = 'likely' | 'possibly' | 'unsure'

export const LIKELY_FROM = 0.8 // a first guess to test once a real model exists
export const POSSIBLY_FROM = 0.5

export const MATCH_LABEL: Record<Match, string> = { likely: 'Confident', possibly: 'Cautious', unsure: 'Doubtful' }

export const matchOf = (confidence: number | null): Match | null =>
  confidence == null ? null : confidence >= LIKELY_FROM ? 'likely' : confidence >= POSSIBLY_FROM ? 'possibly' : 'unsure'
