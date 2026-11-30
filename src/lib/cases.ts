import { supabase } from '@/lib/supabase'
import { decide, propose, type Draft } from '@/lib/recommendations'
import { caseFromRow, type CaseDraft } from '@/lib/solutions'

// A case is a row of `recommendations` and the person's decision a row of `decisions`: the existing rules, permissions and audit triggers apply. Sending is simulated (docs/ai-agent.md, "The case").
export interface SentCase {
  draft: CaseDraft
  at: string
  by: string
}

/** The newest approved case of a recurrence, if one was sent. */
export async function fetchSentCase(problemId: string): Promise<SentCase | null> {
  const { data, error } = await supabase.from('recommendations').select('title, problem, proposed_intervention, evidence, decisions(decision, decided_at, decided_by)').eq('evidence->>problem_id', problemId).eq('status', 'approved').order('created_at', { ascending: false }).limit(1)
  if (error) throw error
  const row = data?.[0] as (Parameters<typeof caseFromRow>[0] & { decisions: { decision: string; decided_at: string; decided_by: string }[] }) | undefined
  const d = row?.decisions.find((x) => x.decision === 'approved')
  return row && d ? { draft: caseFromRow(row), at: d.decided_at, by: d.decided_by } : null
}

/** Writes the case, then the decision. `saved` remembers a case whose decision failed, so trying again does not write it twice (unless it was edited since). */
export async function saveCase(row: Draft, decision: 'approved' | 'rejected', reason: string, saved: { id?: string; key?: string }) {
  const key = JSON.stringify(row)
  if (saved.key !== key) Object.assign(saved, { id: undefined, key })
  saved.id ??= await propose(row)
  await decide(saved.id, decision, reason)
  Object.assign(saved, { id: undefined, key: undefined }) // decided: the next case is a new one
}
