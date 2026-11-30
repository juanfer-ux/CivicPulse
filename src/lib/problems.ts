import { supabase } from '@/lib/supabase'
import { take, warm } from '@/lib/warm'
import { shortAddress } from '@/lib/address'
import { polishIncident, type Incident } from '@/lib/incidents'
import { sentenceCase, titleCase } from '@/lib/titleCase'
import type { ProblemStatus } from '@/lib/statusColors'

/** A recurrence with its derived numbers. Recurrence counts OCCURRENCES, never reports (`reports_n` is intensity only). */
export interface ProblemRow {
  id: string
  reference: string
  title: string
  category: string
  locality_code: number
  lat: number
  lng: number
  location_description: string
  status: ProblemStatus
  occurrences_n: number
  recurrences_n: number
  reports_n: number
  interventions_n: number
  uncertain_n: number
  first_seen: string | null
  last_seen: string | null
  quiet: boolean
}

/** Every problem the signed-in user may see. Throws when the problems layer is not in the database yet (the caller then shows incidents only). */
async function loadProblems(): Promise<ProblemRow[]> {
  const [problems, stats] = await Promise.all([
    supabase.from('problems').select('id, reference, title, category, locality_code, lat, lng, location_description, status').is('merged_into', null),
    supabase.from('problem_stats').select('problem_id, occurrences_n, recurrences_n, reports_n, interventions_n, uncertain_n, first_seen, last_seen, quiet'),
  ])
  if (problems.error) throw problems.error
  if (stats.error) throw stats.error
  const byId = new Map((stats.data ?? []).map((s) => [s.problem_id as string, s]))
  return (problems.data ?? []).map((p) => {
    const s = byId.get(p.id as string)
    return {
      ...(p as Omit<ProblemRow, 'occurrences_n' | 'recurrences_n' | 'reports_n' | 'interventions_n' | 'uncertain_n' | 'first_seen' | 'last_seen' | 'quiet'>),
      title: titleCase(shortAddress(String(p.title))), // a title ends with the address
      location_description: titleCase(shortAddress(String(p.location_description))),
      occurrences_n: Number(s?.occurrences_n ?? 0),
      recurrences_n: Number(s?.recurrences_n ?? 0),
      reports_n: Number(s?.reports_n ?? 0),
      interventions_n: Number(s?.interventions_n ?? 0),
      uncertain_n: Number(s?.uncertain_n ?? 0),
      first_seen: s?.first_seen ?? null,
      last_seen: s?.last_seen ?? null,
      quiet: !!s?.quiet,
    }
  })
}

/** Ids of the incidents a problem already stands for (confirmed links): the map hides them, the problem represents them. Throws when the layer is not in the database yet. */
/** Incident id -> the problem it is confirmed into. */
async function loadLinkedIncidentIds(): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('incident_current_link').select('incident_id, problem_id').eq('state', 'confirmed')
  if (error) throw error
  return new Map((data ?? []).map((r) => [r.incident_id as string, r.problem_id as string]))
}

export const fetchProblems = () => take('problems', loadProblems)
export const fetchLinkedIncidentIds = () => take('linked', loadLinkedIncidentIds)
export const warmProblems = () => (warm('problems', loadProblems), warm('linked', loadLinkedIncidentIds))

export interface OccurrenceRow {
  occurrence_id: string
  subject_key: string | null
  ended_at: string | null
  ended_reason: string | null
  reports_n: number
  first_report_at: string | null
  last_report_at: string | null
  boundary_uncertain: boolean
}
export interface LinkRow {
  incident_id: string
  occurrence_id: string | null
  state: 'confirmed' | 'proposed'
  score: number | null
}
export interface InterventionRow {
  id: string
  action_type: string
  agency: string
  performed_at: string
  description: string
  outcome: string | null
}
export interface ProblemEvent {
  kind: string
  created_at: string
  to?: string // a sent case: who it went to
}
export interface ProblemDetailData {
  occurrences: OccurrenceRow[]
  links: LinkRow[]
  incidents: Incident[]
  /** Where each report came from, by incident id. */
  sources: Record<string, string>
  interventions: InterventionRow[]
  events: ProblemEvent[]
}

/** Everything the problem panel shows. RLS limits every query to what the user may see. */
export async function fetchProblemDetail(problemId: string): Promise<ProblemDetailData> {
  const [occ, links, ivs, events, platforms, cases] = await Promise.all([
    supabase.from('occurrence_stats').select('occurrence_id, subject_key, ended_at, ended_reason, reports_n, first_report_at, last_report_at, boundary_uncertain').eq('problem_id', problemId).order('first_report_at'),
    supabase.from('incident_current_link').select('incident_id, occurrence_id, state, score').eq('problem_id', problemId).in('state', ['confirmed', 'proposed']),
    supabase.from('interventions').select('id, action_type, agency, performed_at, description, intervention_results(id, outcome)').eq('problem_id', problemId).order('performed_at'),
    supabase.from('problem_events').select('kind, created_at').eq('problem_id', problemId).in('kind', ['resolved', 'reopened']).order('created_at'),
    supabase.from('source_platforms').select('code, name'),
    supabase.from('recommendations').select('evidence, decisions(decision, decided_at)').eq('evidence->>problem_id', problemId).eq('status', 'approved'), // sent cases (docs/ai-agent.md); not part of the problems layer, so a failure only leaves them out
  ])
  for (const r of [occ, links, ivs, events, platforms]) if (r.error) throw r.error
  const linkRows = (links.data ?? []) as LinkRow[]
  const ids = linkRows.map((l) => l.incident_id)
  const [incidents, sources] = ids.length
    ? await Promise.all([
        supabase.from('incidents').select('*').in('id', ids).order('occurred_at'),
        supabase.from('incident_sources').select('incident_id, platform').in('incident_id', ids),
      ])
    : [{ data: [], error: null }, { data: [], error: null }]
  if (incidents.error) throw incidents.error
  if (sources.error) throw sources.error
  const platformName = new Map((platforms.data ?? []).map((p) => [p.code as string, p.name as string]))
  return {
    // oldest first, so "Occurrence n" is the nth time it happened whatever order the server answers in
    occurrences: ((occ.data ?? []).map((o) => ({ ...o, reports_n: Number(o.reports_n) })) as OccurrenceRow[]).sort((a, b) => Date.parse(a.first_report_at ?? '') - Date.parse(b.first_report_at ?? '')),
    links: linkRows,
    incidents: ((incidents.data ?? []) as Incident[]).map(polishIncident),
    sources: Object.fromEntries((sources.data ?? []).map((s) => [s.incident_id as string, platformName.get(s.platform as string) ?? String(s.platform)])),
    interventions: (ivs.data ?? []).map((v) => {
      const results = (v.intervention_results ?? []) as { id: number; outcome: string }[]
      return { id: v.id, action_type: v.action_type, agency: v.agency, performed_at: v.performed_at, description: sentenceCase(String(v.description ?? '')), outcome: results.sort((a, b) => b.id - a.id)[0]?.outcome ?? null }
    }) as InterventionRow[],
    events: [
      ...((events.data ?? []) as ProblemEvent[]),
      ...((cases.data ?? []) as { evidence: { to?: string }; decisions: { decision: string; decided_at: string }[] }[]).flatMap((c) => c.decisions.filter((d) => d.decision === 'approved').map((d) => ({ kind: 'case_sent', created_at: d.decided_at, to: c.evidence.to }))),
    ],
  }
}

export interface LatestPhoto { reference: string; at: string; placeholder: boolean }
const photoCache = new Map<string, Promise<LatestPhoto | null>>()
/** The newest photo of a recurrence (owner, 2026-11-24): the photo of the newest report of its newest occurrence. Reports are linked to the problem, so the newest linked report is in the newest occurrence. No files exist yet (every row is a placeholder), so `placeholder` is true until the Citizen Agent attaches one. Cached per recurrence: the hover card asks on every hover. */
export function fetchLatestPhoto(problemId: string): Promise<LatestPhoto | null> {
  let p = photoCache.get(problemId)
  if (!p) {
    p = (async () => {
      const links = await supabase.from('incident_current_link').select('incident_id').eq('problem_id', problemId).in('state', ['confirmed', 'proposed'])
      const ids = (links.data ?? []).map((l) => l.incident_id as string)
      if (!ids.length) return null
      const inc = await supabase.from('incidents').select('id, reference, occurred_at').in('id', ids).order('occurred_at', { ascending: false }).limit(1)
      const latest = inc.data?.[0]
      if (!latest) return null
      const media = await supabase.from('incident_media').select('is_placeholder').eq('incident_id', latest.id).eq('kind', 'photo').order('created_at', { ascending: false }).limit(1)
      return { reference: String(latest.reference), at: String(latest.occurred_at), placeholder: media.data?.[0]?.is_placeholder !== false }
    })().catch(() => null)
    photoCache.set(problemId, p)
  }
  return p
}
