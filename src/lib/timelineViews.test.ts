import { describe, expect, it } from 'vitest'
import { calendar, timeSummary, timelineData, timelineSummary, timelineTalk } from '@/lib/timelineViews'
import type { ProblemDetailData } from '@/lib/problems'

// Bogotá is UTC-5: 17:35Z is 12:35 there.
const at = ['2026-09-16T17:35:00Z', '2026-09-16T18:20:00Z', '2026-10-09T00:05:00Z'] // the third is 8 Oct, 19:05
const detail: ProblemDetailData = {
  occurrences: [{ occurrence_id: 'o1', subject_key: 'FIC-211', ended_at: null, ended_reason: null, reports_n: 3, first_report_at: at[0], last_report_at: at[2], boundary_uncertain: false }],
  links: at.map((_, i) => ({ incident_id: `i${i}`, occurrence_id: 'o1', state: 'confirmed', score: 1 })),
  incidents: at.map((occurred_at, i) => ({ id: `i${i}`, reference: `PRK-${i}`, occurred_at }) as never),
  sources: {},
  interventions: [{ id: 'v', action_type: 'warning', agency: 'x', performed_at: '2026-09-20T15:00:00Z', description: 'x', outcome: null }],
  events: [],
}
const { reports, actions } = timelineData(detail, (c) => c)

describe('timeline views', () => {
  it('reads days and hours in Bogotá, with the plate as History shows it', () => {
    expect(reports.map((r) => [r.day, r.clock, r.plate])).toEqual([['2026-09-16', '12:35', 'FIC 211'], ['2026-09-16', '13:20', 'FIC 211'], ['2026-10-08', '19:05', 'FIC 211']])
  })
  it('says whether the reports cluster at lunch and evening', () => {
    expect(timeSummary(reports).text).toBe('3 of 3 reports are around lunch (12–3 PM) or early evening (6–9 PM).')
    expect(timeSummary(reports.map((r, i) => ({ ...r, hour: 3 + i * 4 }))).peaked).toBe(false)
  })
  it('talks like a person and still counts everything, starting "This recurrence"', () => {
    const data = timelineData(detail, (c) => c)
    expect(timelineTalk('vehicles', data)).toBe('This recurrence involves a single vehicle on record, FIC 211, reported on 2 days.')
    const plates = (...p: [string, string][]) => ({ ...data, tl: { ...data.tl, vehicles: p.map(([plate, days]) => ({ ...data.tl.vehicles[0], plate, days: Number(days) })) } })
    expect(timelineTalk('vehicles', plates(['A', '2'], ['B', '2'], ['C', '1']))).toBe('This recurrence often involves the same vehicles: 2 of 3 were reported on more than one day.') // a tie names nobody
    expect(timelineTalk('time', data)).toContain('3 of 3 reports fall between')
    expect(timelineTalk('calendar', data)).toBe('This recurrence has been reported 3 times, on 2 different days over 4 weeks. Of those days, 1 came after the first action, so it has not gone quiet.')
  })
  it('lays out whole weeks from a Monday and counts the days after the first action', () => {
    const c = calendar(reports, actions)
    expect(c.weeks).toBe(4)
    expect(c.cells[0].date).toBe('14 Sept') // the Monday before 16 Sept
    expect(c.cells[2].reports).toBe(2)
    expect(c.cells[6].actions).toHaveLength(1)
    expect(c.text).toBe('Reports on 2 days in 4 weeks, 1 of them after the first action.')
    expect(c.starts).toEqual(['14 Sept', '', '', '5 Oct']) // the first Monday, then where a month begins
  })
  it('gives the first answer in four short paragraphs, from its own numbers (owner, 2026-12-04)', () => {
    const text = timelineSummary(timelineData(detail, (c) => c))
    const [how, when, who, done] = text.split('\n\n')
    expect(how).toBe('This recurrence has been reported 3 times, on 2 different days over 4 weeks, from 16 Sept to 8 Oct. The busiest day had 2 reports.')
    expect(when).toBe('3 of 3 reports are around lunch (12–3 PM) or early evening (6–9 PM).')
    expect(who).toBe('One plate is on record, reported on 2 days.')
    expect(done).toBe('1 action on record: warning on 20 Sept. Reports came on 1 day after the first one, so it has not gone quiet.')
  })
})
