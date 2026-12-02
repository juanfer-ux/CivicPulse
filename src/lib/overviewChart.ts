/** The Trend section of an open recurrence (History column, owner 2026-11-30): days in Bogotá time, what followed each action and the sentence above the chart. Pure, so tests can import it. */
import type { ProblemDetailData } from '@/lib/problems' // type only: erased at build time, so this file needs no Supabase

const DAY = 86_400_000
const BOGOTA = 5 * 3_600_000 // UTC−5, no daylight saving
/** The Bogotá day a moment falls on, as a day number. */
export const dayOf = (iso: string) => Math.floor((Date.parse(iso) - BOGOTA) / DAY)
export const dayText = (day: number) => new Date(day * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export interface Series {
  reports: string[]
  actions: { at: string; name: string }[]
}

/** The dates the chart draws: the confirmed reports of an occurrence (what the overview's "Reports" number counts) and the actions. */
export function seriesOf({ links, incidents, interventions }: ProblemDetailData, label: (code: string) => string): Series {
  const counted = new Set(links.filter((l) => l.state === 'confirmed' && l.occurrence_id).map((l) => l.incident_id))
  return {
    reports: incidents.filter((i) => counted.has(i.id)).map((i) => i.occurred_at),
    actions: interventions.map((v) => ({ at: v.performed_at, name: label(v.action_type) })),
  }
}

/** Each action with the number of reports that followed it, until the next action: what can be read of whether it worked. */
export const afterEach = ({ reports, actions }: Series) => {
  const sorted = [...actions].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return sorted.map((a, i) => {
    const next = i + 1 < sorted.length ? Date.parse(sorted[i + 1].at) : Infinity
    const after = reports.filter((r) => Date.parse(r) > Date.parse(a.at) && Date.parse(r) <= next)
    // days from the action to the last report that followed it
    return { ...a, reports: after.length, days: after.length ? Math.max(...after.map(dayOf)) - dayOf(a.at) : 0 }
  })
}

/** What the chart says in words: reports after the last action, and how long it has been quiet (from two weeks). */
export function headline({ reports, actions }: Series, today: string) {
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`
  if (!reports.length) return { main: 'No reports yet', quiet: null }
  const lastAction = actions.length ? Math.max(...actions.map((a) => Date.parse(a.at))) : null
  const since = lastAction === null ? null : reports.filter((r) => Date.parse(r) > lastAction).length
  const weeks = Math.floor((dayOf(today) - Math.max(...reports.map(dayOf))) / 7)
  return {
    main: since === null ? `${n(reports.length, 'report')}, no action yet` : since ? `${n(since, 'report')} since the last action` : 'No reports since the last action',
    quiet: weeks >= 2 ? `Quiet for ${n(weeks, 'week')}` : null,
  }
}
