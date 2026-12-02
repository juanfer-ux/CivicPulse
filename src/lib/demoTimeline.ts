import type { ProblemDetailData } from '@/lib/problems'

/** The narrow-street demo history for the timeline galleries (supabase/seed/narrow_street_demo.sql), counted back from 29 Nov 2026. */
export const END = Date.UTC(2026, 10, 29, 17)
export const DAY = 86_400_000
// days ago, Bogotá time, vehicle, plate
export const REPORTS = (
  [
    [74, '12:35', 'car', 'FIC 211'], [74, '12:50', 'car', 'FIC 211'], [74, '13:20', 'car', 'FIC 212'],
    [52, '19:05', 'car', 'FIC 221'], [52, '19:30', 'van', 'FIC 222'], [52, '20:10', 'van', 'FIC 222'],
    [31, '13:05', 'car', 'FIC 231'], [31, '13:25', 'car', 'FIC 231'], [31, '14:00', 'car', 'FIC 232'],
    [9, '12:45', 'car', 'FIC 241'], [9, '13:10', 'car', 'FIC 241'], [9, '18:40', 'car', 'FIC 242'],
    [8, '19:15', 'motorcycle', 'FIC 243'], [4, '19:50', 'car', 'FIC 251'],
  ] as const
).map(([ago, time, vehicle, plate]) => {
  const [h, m] = time.split(':').map(Number)
  return { ago, time, vehicle, plate, hour: h + m / 60, at: Date.UTC(2026, 10, 29 - ago, h + 5, m) } // Bogotá is UTC-5
})
// each action is on the same day as the last report it follows, some hours later and in daylight, to 20:00 (owner, 2026-12-02), Bogotá time; the 52-days-ago reports end at 20:10, so the fine is the next morning
export const ACTIONS = [
  { ago: 74, time: '15:10', name: 'Warning', outcome: 'No effect' },
  { ago: 51, time: '08:20', name: 'Fine', outcome: 'Partial' },
  { ago: 31, time: '15:45', name: 'Tow', outcome: 'Cleared' },
].map((a) => ({ ...a, at: Date.UTC(2026, 10, 29 - a.ago, Number(a.time.slice(0, 2)) + 5, Number(a.time.slice(3))) }))
const PLATES = [...new Set(REPORTS.map((r) => r.plate))]

export const DEMO_DETAIL: ProblemDetailData = {
  occurrences: PLATES.map((plate) => {
    const own = REPORTS.filter((r) => r.plate === plate)
    return { occurrence_id: plate, subject_key: plate.replace(' ', '-'), ended_at: null, ended_reason: null, reports_n: own.length, first_report_at: new Date(own[0].at).toISOString(), last_report_at: new Date(own[own.length - 1].at).toISOString(), boundary_uncertain: false }
  }),
  links: REPORTS.map((r, i) => ({ incident_id: `i${i}`, occurrence_id: r.plate, state: 'confirmed', score: 1 })),
  incidents: REPORTS.map((r, i) => ({ id: `i${i}`, reference: `PRK-${901 + i}`, occurred_at: new Date(r.at).toISOString(), vehicle_type: r.vehicle }) as never),
  sources: {},
  interventions: ACTIONS.map((a) => ({ id: a.name, action_type: a.name.toLowerCase(), agency: 'Secretaría Distrital de Movilidad', performed_at: new Date(a.at).toISOString(), description: a.name, outcome: a.outcome.toLowerCase().replace(' ', '_') })),
  events: [],
}
