import { plan } from '@/lib/agent'

/** DEMO (owner, 2026-11-28): the video's questions, in order, offered one at a time above the composer on one recurrence, so nobody has to remember them. `?script=0` hides the suggestion without a release. To remove it for good: delete this file, its chip in `InvestigatePanel.tsx` and the featured row in `App.tsx`. The flow is written in docs/ai-agent.md. */
export const DEMO_ADDRESS = /cl 12b #3-30/i // the narrow street (supabase/seed/narrow_street_demo.sql); Cra 7 #120-18 until 2026-11-29
export const DEMO_SCRIPT = [
  'Can you walk me through what’s been happening here?', // first since 2026-11-30 (owner): what happened, what is around, why, what to do; a spoken summary only since 2026-12-04
  'Is there a way I can see that information in a timeline?', // the calendar chart comes with this question (owner, 2026-12-04)
  'What is around this recurrence?',
  'What nearby could explain why it keeps coming back?',
  'Do you have any recommendations for solving this for good?',
  'When do parking obstruction incidents occur most frequently in La Candelaria?',
  'Which parking obstruction recurrences need the most attention?',
]
const kindOf = (question: string) => plan(question, [])?.kind
/** The first step not asked yet in this conversation; a step typed by hand in other words counts too (same kind of question). */
export function nextDemoQuestion(address: string | undefined, asked: string[]) {
  if (!address || !DEMO_ADDRESS.test(address) || new URLSearchParams(location.search).get('script') === '0') return null
  const done = new Set(asked.map(kindOf))
  return DEMO_SCRIPT.find((q) => !done.has(kindOf(q))) ?? null
}
