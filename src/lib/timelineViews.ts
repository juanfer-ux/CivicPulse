import { buildTimeline } from '@/lib/timeline'
import type { ProblemDetailData } from '@/lib/problems' // type only: erased at build time, so this file needs no Supabase

/** The ways to show a recurrence's history, one per thing a person may be trying to find out (owner, 2026-11-30). A fourth, the story in words, was removed the same day: the History column already tells it. */
export type TimelineView = 'vehicles' | 'time' | 'calendar'
/** The views: the question that asks for each, the chart's title, and how the agent offers it in a sentence. */
export const TIMELINE_CHOICES: { view: TimelineView; question: string; title: string; offer: string }[] = [
  { view: 'vehicles', question: 'Is the same vehicle coming back?', title: 'Reports by vehicle', offer: 'check whether the same vehicle comes back' },
  { view: 'time', question: 'When should we send a patrol?', title: 'Reports by time of day', offer: 'look at the time of day' },
  { view: 'calendar', question: 'How often does it happen, and on which days?', title: 'Reports on a calendar', offer: 'put it on a calendar' },
]

const ZONE = 'America/Bogota'
const when = (iso: string) => {
  const d = new Date(iso)
  const [h, m] = d.toLocaleTimeString('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).split(':').map(Number)
  return {
    at: d.getTime(),
    day: d.toLocaleDateString('en-CA', { timeZone: ZONE }), // YYYY-MM-DD
    date: d.toLocaleDateString('en-GB', { timeZone: ZONE, day: 'numeric', month: 'short' }),
    clock: `${h}:${String(m).padStart(2, '0')}`,
    hour: h + m / 60,
  }
}
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** What every view draws: the reports and the actions in time order, in Bogotá time, plus the lanes chart's axis and vehicles. */
export function timelineData(detail: ProblemDetailData, label: (code: string) => string) {
  const tl = buildTimeline(detail, label)
  const plates = new Map(detail.occurrences.map((o) => [o.occurrence_id, o.subject_key?.replace('-', ' ')]))
  const incidents = new Map(detail.incidents.map((i) => [i.id, i]))
  const reports = detail.links
    .flatMap((l) => {
      const i = incidents.get(l.incident_id)
      return i ? [{ ...when(i.occurred_at), id: i.id, reference: i.reference, plate: l.occurrence_id ? plates.get(l.occurrence_id) : undefined }] : []
    })
    .sort((a, b) => a.at - b.at)
  const actions = detail.interventions
    .map((v) => ({ ...when(v.performed_at), id: v.id, name: label(v.action_type), outcome: v.outcome ? label(v.outcome) : 'Not recorded yet', agency: v.agency }))
    .sort((a, b) => a.at - b.at)
  return { tl, reports, actions }
}
export type Report = ReturnType<typeof timelineData>['reports'][number]
export type Action = ReturnType<typeof timelineData>['actions'][number]

export const byDay = <T extends { day: string }>(list: T[]) => [...list.reduce((m, x) => m.set(x.day, [...(m.get(x.day) ?? []), x]), new Map<string, T[]>()).values()]

/** Lunch and early evening, the same two windows the solutions count (lib/solutions.ts). */
export const PEAKS = [
  { name: 'Lunch', from: 12, to: 15 },
  { name: 'Evening', from: 18, to: 21 },
]
export function timeSummary(reports: Report[]) {
  const n = reports.length
  if (!n) return { text: 'No reports yet.', peaked: false }
  const inPeak = reports.filter((r) => PEAKS.some((p) => r.hour >= p.from && r.hour < p.to)).length
  if (inPeak / n >= 0.6) return { text: `${inPeak} of ${plural(n, 'report')} ${inPeak === 1 ? 'is' : 'are'} around lunch (12–3 PM) or early evening (6–9 PM).`, peaked: true }
  const windows = Array.from({ length: 23 }, (_, h) => ({ h, k: reports.filter((r) => r.hour >= h && r.hour < h + 2).length })).sort((a, b) => b.k - a.k)
  return { text: `Reports are spread through the day; the busiest two hours start at ${windows[0].h}:00 (${windows[0].k} of ${n}).`, peaked: false }
}

const DAY = 86_400_000
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`)
/** Whole weeks, Monday first, from the first thing on record to the last. */
export function calendar(reports: Report[], actions: Action[]) {
  const days = [...reports, ...actions].map((x) => utc(x.day))
  if (!days.length) return { text: 'No reports yet.', cells: [], weeks: 0, starts: [] as string[] }
  const first = Math.min(...days)
  const monday = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY
  const weeks = Math.floor((Math.max(...days) - monday) / (7 * DAY)) + 1
  /** The reports that followed an action, until the next one (the actions come in time order). */
  const followedBy = (a: Action) => {
    const next = actions[actions.indexOf(a) + 1]?.at ?? Infinity
    return reports.filter((r) => r.at > a.at && r.at <= next).map((r) => r.id)
  }
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const t = monday + i * DAY
    const that = reports.filter((r) => utc(r.day) === t)
    const done = actions.filter((a) => utc(a.day) === t)
    return {
      date: new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }),
      full: new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }), // the hover card's title
      reports: that.length,
      ids: that.map((r) => r.id),
      actions: done,
      followed: done.flatMap(followedBy),
    }
  })
  /** A date over the first column and over each column where a new month starts (never closer than 3 weeks, so the labels do not touch): the Monday that column begins on. */
  let last = -9
  const starts = Array.from({ length: weeks }, (_, w) => {
    const t = monday + w * 7 * DAY
    const month = (x: number) => new Date(x).getUTCMonth()
    if (w - last < 3 || (w > 0 && month(t) === month(t - 7 * DAY))) return ''
    last = w
    return new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' })
  })
  const reportDays = byDay(reports)
  const after = actions.length ? reportDays.filter((d) => d[0].at > actions[0].at).length : 0
  const text = `Reports on ${plural(reportDays.length, 'day')} in ${plural(weeks, 'week')}${actions.length ? `, ${after || 'none'}${after ? ' of them' : ''} after the first action` : ''}.`
  return { text, cells, weeks, starts }
}

const WEEKDAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays']
/** The first answer about a recurrence (owner, 2026-12-04), in words only: how often and over what period, when in the day and the week, which vehicles, and what was done and what followed. Every number is counted here, and a part with nothing to say is left out. Four short paragraphs. */
export function timelineSummary({ tl, reports, actions }: ReturnType<typeof timelineData>) {
  const n = reports.length
  if (!n) return 'This recurrence has no reports to draw yet.'
  const days = byDay(reports)
  const first = reports[0], last = reports[n - 1]
  const who: string[] = [`This recurrence has been reported ${n === 1 ? 'once' : `${n} times`}, on ${plural(days.length, 'different day')} over ${plural(calendar(reports, actions).weeks, 'week')}, from ${first.date} to ${last.date}.`]
  const perDay = Math.max(...days.map((d) => d.length))
  if (perDay > 1) who.push(`The busiest day had ${perDay} reports.`)
  const when: string[] = [timeSummary(reports).text]
  const byWeekday = WEEKDAYS.map((name, i) => ({ name, k: days.filter((d) => new Date(`${d[0].day}T00:00:00Z`).getUTCDay() === i).length })).sort((a, b) => b.k - a.k)
  if (days.length >= 3 && byWeekday[0].k > byWeekday[1].k) when.push(`${byWeekday[0].name} come up the most: ${byWeekday[0].k} of those ${days.length} days.`)
  const paras = [who.join(' '), when.join(' ')]
  const back = tl.vehicles.filter((v) => v.days > 1)
  if (tl.vehicles.length === 1) paras.push(`One plate is on record, reported on ${plural(tl.vehicles[0].days, 'day')}.`)
  else if (tl.vehicles.length) paras.push(`${tl.vehicles.length} plates are on record, ${back.length ? `${back.length} of them reported on more than one day` : 'each on a single day'}.`)
  if (!actions.length) paras.push('No action is on record yet.')
  else {
    const after = days.filter((d) => d[0].at > actions[0].at).length
    const done = actions.slice(0, 3).map((a) => `${a.name.toLowerCase()} on ${a.date}`).join(', ')
    paras.push(`${plural(actions.length, 'action')} on record: ${done}${actions.length > 3 ? ' and more' : ''}. ${after ? `Reports came on ${plural(after, 'day')} after the first one, so it has not gone quiet.` : 'No report came after the first action.'}`)
  }
  return paras.join('\n\n')
}

/** What a view shows, in the agent's words: every number counted here, and what it cannot tell said plainly. */
export function timelineTalk(view: TimelineView, { tl, reports, actions }: ReturnType<typeof timelineData>) {
  const n = reports.length
  if (!n) return 'This recurrence has no reports to draw yet.'
  if (view === 'vehicles') {
    const all = tl.vehicles.length
    if (!all) return 'This recurrence has no plates on record, so I cannot tell whether it is the same vehicle.'
    const back = tl.vehicles.filter((v) => v.days > 1).sort((a, b) => b.days - a.days)
    if (all === 1) return `This recurrence involves a single vehicle on record, ${tl.vehicles[0].plate}, reported on ${plural(tl.vehicles[0].days, 'day')}.`
    if (!back.length) return `This recurrence does not look like one repeat offender. Each of the ${all} plates shows up on a single day, which suggests the spot draws them more than any one driver does.`
    const top = back[0].days > (back[1]?.days ?? 0) ? ` ${back[0].plate} shows up the most, on ${back[0].days} days.` : '' // a tie names nobody
    const unplated = reports.filter((r) => !r.plate).length
    const rest = unplated ? ` ${plural(unplated, 'report')} ${unplated === 1 ? 'has' : 'have'} no plate.` : ''
    return back.length * 2 >= all
      ? `This recurrence often involves the same vehicles: ${back.length} of ${all} were reported on more than one day.${top}${rest}`
      : `This recurrence mostly involves different vehicles: ${back.length} of ${all} ${back.length === 1 ? 'was' : 'were'} reported on more than one day, and the rest on a single day.${top}${rest}`
  }
  if (view === 'time') {
    const inPeak = reports.filter((r) => PEAKS.some((p) => r.hour >= p.from && r.hour < p.to)).length
    return timeSummary(reports).peaked
      ? `This recurrence gathers around lunch and early evening: ${inPeak} of ${plural(n, 'report')} fall between 12–3 PM or 6–9 PM, so those are the two windows a patrol would need to cover. Keep in mind these are the times people reported it.`
      : `This recurrence has no clear rush hour. ${timeSummary(reports).text}`
  }
  const days = byDay(reports)
  const after = actions.length ? days.filter((d) => d[0].at > actions[0].at).length : 0
  const tail = !actions.length ? ' No action is on record yet.' : after ? ` Of those days, ${after} came after the first action, so it has not gone quiet.` : ' None of those days came after the first action.'
  return `This recurrence has been reported ${n === 1 ? 'once' : `${n} times`}, on ${plural(days.length, 'different day')} over ${plural(calendar(reports, actions).weeks, 'week')}.${tail}`
}
