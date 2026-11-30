/** What each of the three draft solutions draws on the demo street (docs/ai-agent.md, "Solutions and case"). Only geometry: the /#solutions gallery draws it today, the app's map can later. Street and car parks: OpenStreetMap (ODbL), snapshot 2026-11-29. */
export type Pt = [number, number] // [lng, lat]
const M = 111320 // meters in a degree of latitude
const east = (lat: number) => M * Math.cos((lat * Math.PI) / 180)

export const distM = (a: Pt, b: Pt) => Math.hypot((b[0] - a[0]) * east(a[1]), (b[1] - a[1]) * M)
export const lengthM = (path: Pt[]) => path.slice(1).reduce((sum, p, i) => sum + distM(path[i], p), 0)

/** The point `m` meters along the path (clamped to its ends). */
export function pointAt(path: Pt[], m: number): Pt {
  let left = Math.max(0, m)
  for (let i = 1; i < path.length; i++) {
    const d = distM(path[i - 1], path[i])
    if (left <= d && d > 0) {
      const t = left / d
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * t, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * t]
    }
    left -= d
  }
  return path[path.length - 1]
}

/** The part of the path between two distances. */
export function between(path: Pt[], from: number, to: number): Pt[] {
  let at = 0
  const inside = path.filter((p, i) => {
    at += i ? distM(path[i - 1], p) : 0
    return at > from && at < to
  })
  return [pointAt(path, from), ...inside, pointAt(path, to)]
}

/** The path moved sideways: positive meters to the left of its direction, negative to the right. For gentle bends (no miter joins). */
export function offsetPath(path: Pt[], m: number): Pt[] {
  return path.map((p, i) => {
    const a = path[Math.max(0, i - 1)]
    const b = path[Math.min(path.length - 1, i + 1)]
    const dx = (b[0] - a[0]) * east(p[1])
    const dy = (b[1] - a[1]) * M
    const len = Math.hypot(dx, dy) || 1
    return [p[0] - ((dy / len) * m) / east(p[1]), p[1] + ((dx / len) * m) / M]
  })
}

/** A point every `spacing` meters, starting half a space in. */
export const every = (path: Pt[], spacing: number) => Array.from({ length: Math.floor(lengthM(path) / spacing) }, (_, i) => pointAt(path, spacing * (i + 0.5)))

/** A small round footprint, to raise a post from. */
export const disc = ([lng, lat]: Pt, radius: number): Pt[] => Array.from({ length: 9 }, (_, i) => [lng + (Math.cos((i * Math.PI) / 4) * radius) / east(lat), lat + (Math.sin((i * Math.PI) / 4) * radius) / M])

/** Calle 12B between Carrera 3 and Carrera 4, in the direction of its one-way traffic. */
const BLOCK: Pt[] = [[-74.0707957, 4.5976667], [-74.071074, 4.5978572], [-74.0716814, 4.5982594], [-74.0716984, 4.5982707]]
export const SPOT: Pt = [-74.071378, 4.598058]
const STREET = between(BLOCK, 8, lengthM(BLOCK) - 8) // stop short of the corners
const KERB = 3.2 // meters from the middle of the street
export const CAR_PARKS: Pt[] = [[-74.0712025, 4.5976786], [-74.0712319, 4.5985612], [-74.0717342, 4.5975445]]
/** Where the demo reports are, in meters along the street from the spot (seed/narrow_street_demo.sql). */
export const REPORTS: Pt[] = [-6, -5, 9, 3, 11, 12, -12, -11, 6, -2, -3, 8, 14, 1].map((m) => [SPOT[0] - (m * 0.833) / east(SPOT[1]), SPOT[1] + (m * 0.553) / M])

export type SolutionId = 1 | 2 | 3
/** The option drawn on the map: which one, on which recurrence. */
export type PickedSolution = { problemId: string; id: SolutionId }
export interface Pin {
  at: Pt
  icon: 'no-parking' | 'posts' | 'patrol' | 'car-park'
  label: string
}
export interface Drawing {
  lane: Pt[] // the way through that stays clear
  kerbs: Pt[][]
  posts: Pt[]
  links: Pt[][]
  pins: Pin[]
}

export function drawing(id: SolutionId, bothSides = false): Drawing {
  const left = offsetPath(STREET, KERB)
  const right = offsetPath(STREET, -KERB)
  const at = (path: Pt[], share: number) => pointAt(path, lengthM(path) * share)
  const empty: Drawing = { lane: STREET, kerbs: [], posts: [], links: [], pins: [] }
  if (id === 1)
    return { ...empty, kerbs: [left, right], pins: [at(left, 0.3), at(right, 0.5), at(left, 0.7)].map((p, i) => ({ at: p, icon: 'no-parking', label: i === 1 ? 'No parking signs' : '' })) }
  if (id === 2) {
    const sides = bothSides ? [left, right] : [right]
    return { ...empty, posts: sides.flatMap((s) => every(s, 4)), pins: [{ at: at(right, 0.5), icon: 'posts', label: bothSides ? 'Posts on both sides' : 'Posts on one side' }] }
  }
  return {
    ...empty,
    links: CAR_PARKS.map((p) => [SPOT, p]),
    pins: [{ at: SPOT, icon: 'patrol', label: 'Patrol 12:30–2 and 6:30–8 PM' }, ...CAR_PARKS.map((p): Pin => ({ at: p, icon: 'car-park', label: `Car park · ${Math.round(distM(SPOT, p))} m` }))],
  }
}

/** What the answer counts in the recurrence's own data; every number on the cards comes from here (rule 1: code, never a model). */
export interface Facts {
  reports: number
  atPeak: number // reported around lunch or early evening
  noSign: number // say there is no sign, or that they saw none
  actions: string[] // action types on record, oldest first
  cameBack: boolean // a report arrived after the last action
  carParks: number // mapped within CAR_PARK_M
}
const CAR_PARK_M = 70
const bogotaHour = (iso: string) => Number(new Date(iso).toLocaleString('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', hourCycle: 'h23' }))
export function factsOf(reports: { description: string; occurred_at: string }[], actions: { action_type: string; performed_at: string }[], places: { label: string; dist: number }[]): Facts {
  const done = [...actions].sort((a, b) => Date.parse(a.performed_at) - Date.parse(b.performed_at))
  const last = done.length ? Date.parse(done[done.length - 1].performed_at) : Infinity
  return {
    reports: reports.length,
    atPeak: reports.map((r) => bogotaHour(r.occurred_at)).filter((h) => (h >= 12 && h <= 14) || (h >= 18 && h <= 20)).length,
    // ponytail: two English phrasings, as the demo reports write them; real report text needs real reading
    noSign: reports.filter((r) => /\bno (parking |no[- ]parking )?sign\b/i.test(r.description)).length,
    actions: done.map((a) => a.action_type),
    cameBack: reports.some((r) => Date.parse(r.occurred_at) > last),
    carParks: places.filter((p) => p.label === 'parking' && p.dist <= CAR_PARK_M).length,
  }
}
/** The demo case's counts, for the galleries (a test keeps them equal to the seed's reports). */
export const DEMO_FACTS: Facts = { reports: 14, atPeak: 14, noSign: 3, actions: ['warning', 'fine', 'tow'], cameBack: true, carParks: 3 }
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`
const listed = (actions: string[]) => {
  const words = [...new Set(actions)].map((a) => `a ${a.replace(/_/g, ' ')}`)
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]
}

/** How the estimate is worked out (owner, 2026-11-29): five things the data shows, each worth some points. It is how well an option answers the evidence, not a probability: nothing records how often these solutions work. */
export const CHECKS: { label: string; points: number; because: (f: Facts) => string }[] = [
  { label: 'Stops parking with nobody there', points: 40, because: (f) => (!f.actions.length ? 'No action is recorded yet.' : f.cameBack ? `Reports came back after ${listed(f.actions)}.` : `No report since ${listed(f.actions)}.`) },
  { label: 'Works at the reported hours', points: 20, because: (f) => `${f.atPeak} of ${plural(f.reports, 'report')} ${f.atPeak === 1 || f.reports === 1 ? 'is' : 'are'} around lunch or early evening.` },
  { label: 'Answers “there is no sign”', points: 20, because: (f) => (f.noSign ? `${plural(f.noSign, 'report')} ${f.noSign === 1 ? 'says' : 'say'} there is no sign, or none was seen.` : 'No report mentions a sign.') },
  { label: 'Gives drivers another place', points: 10, because: (f) => (f.carParks ? `${plural(f.carParks, 'car park')} mapped within ${CAR_PARK_M} m.` : `No car park is mapped within ${CAR_PARK_M} m.`) },
  { label: 'Not tried here before', points: 10, because: (f) => (f.actions.length ? `On record so far: ${listed(f.actions)}.` : 'No action is recorded yet.') },
]
export const OPTIONS: Record<SolutionId, { title: string; action: string; why: (f: Facts) => string; meets: number[]; pros: string[]; cons: string[]; check: string }> = {
  1: {
    title: 'No-parking signs and painted kerb',
    action: 'Paint no-parking markings on both kerbs of the block and put up no-parking signs.',
    why: (f) => (f.noSign ? `${plural(f.noSign, 'report')} ${f.noSign === 1 ? 'says' : 'say'} there is no sign, or none was seen.` : 'A sign and a marked kerb make the rule visible.'),
    meets: [0, 1, 1, 0, 1], // the share of each check's points, in the order of CHECKS
    pros: ['Makes the rule visible, all day', 'Light work on the street'],
    cons: ['Drivers can still ignore it', 'Paint and signs need upkeep'],
    check: 'whether a sign already exists, and the legal marking.',
  },
  2: {
    title: 'Posts so cars cannot park',
    action: 'Install posts every 4 m along one side of the block, so cars cannot park there.',
    why: (f) => (f.actions.length && f.cameBack ? `Reports came back after ${listed(f.actions)}; posts work with nobody there.` : 'Posts work with nobody there.'),
    meets: [1, 1, 0.5, 0, 1],
    pros: ['Works with nobody there', 'Cars cannot take the posted side'],
    cons: ['Can hinder deliveries and emergency stops', 'Needs installation work'],
    check: 'street width, deliveries and emergency access.',
  },
  3: {
    title: 'Patrols at peak hours and nearby parking',
    action: 'Patrol the block 12:30–2 and 6:30–8 PM, and sign the way to the nearby car parks.',
    why: (f) => `${f.atPeak} of ${plural(f.reports, 'report')} ${f.atPeak === 1 || f.reports === 1 ? 'is' : 'are'} around lunch or early evening${f.carParks ? `, with ${plural(f.carParks, 'car park')} within ${CAR_PARK_M} m` : ''}.`,
    meets: [0, 1, 0, 1, 0],
    pros: ['Nothing to build', 'Shows drivers where to park instead'],
    cons: ['Lasts only while patrols continue', 'Cars came back after earlier enforcement'],
    check: 'that the car parks take the public and have space.',
  },
}
export const fit = (id: SolutionId) => CHECKS.reduce((sum, c, i) => sum + c.points * OPTIONS[id].meets[i], 0)

/** The one note over the three options (owner, 2026-11-29). */
export const AI_NOTE = 'They come from this recurrence’s reports and can be wrong. Check on site before deciding; the final decision rests with the responsible official.'
/** The steps shown while the options are drafted. */
export const THINKING = ['Reading the reports', 'Looking at the past actions', 'Checking the places around', 'Drafting three options']
export const THINK_MS = 800
export const IDS: SolutionId[] = [1, 2, 3]
/** The drawings exist for one street: a recurrence qualifies when it has a narrow-street report on it. */
export const canDraft = (reports: { obstruction_subtype: string | null; lat: number; lng: number }[]) => reports.some((r) => r.obstruction_subtype === 'narrow_street' && distM([r.lng, r.lat], SPOT) < 80)
/** Every point of a drawing, so the camera can frame it. */
export function drawingPoints(id: SolutionId, bothSides = false) {
  const d = drawing(id, bothSides)
  return [...d.kerbs.flat(), ...d.posts, ...d.links.flat(), ...d.pins.map((p) => p.at)].map(([lng, lat]) => ({ lng, lat }))
}

/** The case the agent drafts from a picked option, for a person to approve (docs/ai-agent.md, "The case"). Every number comes from `facts`. */
export interface CaseDraft {
  to: string
  subject: string
  recurrence: string // that it keeps coming back, with its numbers (owner, 2026-11-29)
  problem: string
  action: string
  evidence: string[]
  check: string
  efficacy: number
}
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'America/Bogota' })
function recurrenceOf(facts: Facts, r: Pick<CaseRecord, 'occurrences' | 'returns' | 'from' | 'to'>) {
  const span = `${plural(facts.reports, 'report')} between ${shortDay(r.from)} and ${shortDay(r.to)}`
  if (!r.returns) return `${span}; it has not come back so far.`
  const last = facts.actions[facts.actions.length - 1]
  return `This problem keeps coming back: it has returned ${plural(r.returns, 'time')} (${plural(r.occurrences, 'occurrence')}, ${span}).${last && facts.cameBack ? ` It was reported again after the last action, ${listed([last])}.` : ''}`
}
export function caseDraft(id: SolutionId, facts: Facts, place: Pick<CaseRecord, 'address' | 'reference' | 'occurrences' | 'returns' | 'from' | 'to'>): CaseDraft {
  return {
    to: 'Secretaría Distrital de Movilidad', // the agency of the demo case's past actions
    subject: `${place.returns ? 'Recurring problem: ' : ''}${OPTIONS[id].title} · ${place.address} (${place.reference})`,
    recurrence: recurrenceOf(facts, place),
    problem: `Parked vehicles block this narrow one-way street. ${plural(facts.reports, 'report')}; ${facts.atPeak} around lunch or early evening${facts.noSign ? `; ${facts.noSign} say there is no sign, or none was seen` : ''}.`,
    action: OPTIONS[id].action,
    evidence: [
      `${plural(facts.reports, 'confirmed report')}`,
      facts.actions.length ? `On record: ${listed(facts.actions)}${facts.cameBack ? '; reports came back afterwards' : ''}` : 'No past action on record',
      facts.carParks ? `${plural(facts.carParks, 'car park')} mapped within ${CAR_PARK_M} m` : `No car park mapped within ${CAR_PARK_M} m`,
    ],
    check: OPTIONS[id].check,
    efficacy: fit(id),
  }
}

/** What a case needs to know about its recurrence. */
export interface CaseRecord {
  locality_code: number
  category: string
  address: string
  reference: string
  occurrences: number
  returns: number
  from: string // first and last report
  to: string
  incidentIds: string[]
}
/** The case as a row of `recommendations`; what the table has no column for goes in `evidence`. */
export function caseRow(problemId: string, id: SolutionId, facts: Facts, record: CaseRecord, c: CaseDraft) {
  return {
    locality_code: record.locality_code,
    category: record.category,
    title: c.subject,
    problem: c.problem,
    period_start: record.from,
    period_end: record.to,
    evidence: { problem_id: problemId, solution: id, to: c.to, recurrence: c.recurrence, evidence: c.evidence, check: c.check, efficacy: c.efficacy, facts, incident_ids: record.incidentIds },
    limitations: 'Efficacy is not a chance of success. Report text is only searched for a missing sign; photos are not read. Sending is simulated.',
    proposed_intervention: c.action,
  }
}
export function caseFromRow(row: { title: string; problem: string; proposed_intervention: string; evidence: Record<string, unknown> }): CaseDraft {
  const e = row.evidence as Partial<{ to: string; recurrence: string; evidence: string[]; check: string; efficacy: number }>
  return { to: e.to ?? '', subject: row.title, recurrence: e.recurrence ?? '', problem: row.problem, action: row.proposed_intervention, evidence: e.evidence ?? [], check: e.check ?? '', efficacy: e.efficacy ?? 0 }
}
