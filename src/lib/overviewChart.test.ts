import { describe, expect, it } from 'vitest'
import { afterEach, dayOf, dayText, headline, seriesOf } from '@/lib/overviewChart'
import type { ProblemDetailData } from '@/lib/problems'

const series = {
  reports: ['2026-09-16T17:00:00Z', '2026-09-17T17:00:00Z', '2026-10-06T00:30:00Z'], // the last is 5 Oct, 19:30 in Bogotá
  actions: [{ at: '2026-09-22T15:00:00Z', name: 'Warning' }],
}

describe('overview chart', () => {
  it('draws only confirmed reports of an occurrence, and names the actions', () => {
    const detail = {
      links: [{ incident_id: 'a', occurrence_id: 'o', state: 'confirmed' }, { incident_id: 'b', occurrence_id: 'o', state: 'proposed' }, { incident_id: 'c', occurrence_id: null, state: 'confirmed' }],
      incidents: ['a', 'b', 'c'].map((id) => ({ id, occurred_at: `2026-09-16T00:00:0${id === 'a' ? 1 : 2}Z` })),
      interventions: [{ performed_at: '2026-09-20T00:00:00Z', action_type: 'tow' }],
    } as unknown as ProblemDetailData
    expect(seriesOf(detail, (c) => c.toUpperCase())).toEqual({ reports: ['2026-09-16T00:00:01Z'], actions: [{ at: '2026-09-20T00:00:00Z', name: 'TOW' }] })
  })
  it('reads days in Bogotá', () => expect(dayText(dayOf(series.reports[2]))).toBe('5 Oct'))
  it('counts the reports that followed each action, until the next', () => {
    const two = { ...series, actions: [{ at: '2026-10-07T00:00:00Z', name: 'Tow' }, ...series.actions] } // out of order on purpose
    expect(afterEach(two).map((a) => [a.name, a.reports])).toEqual([['Warning', 1], ['Tow', 0]])
  })
  it('says what happened since the last action and how long it has been quiet', () => {
    expect(headline(series, '2026-10-20T12:00:00Z')).toEqual({ main: '1 report since the last action', quiet: 'Quiet for 2 weeks' })
    expect(headline({ ...series, actions: [{ at: '2026-10-07T00:00:00Z', name: 'Tow' }] }, '2026-10-08T12:00:00Z')).toEqual({ main: 'No reports since the last action', quiet: null })
    expect(headline({ ...series, actions: [] }, '2026-10-08T12:00:00Z').main).toBe('3 reports, no action yet')
    expect(headline({ reports: [], actions: [] }, '2026-10-08T12:00:00Z').main).toBe('No reports yet')
  })
})
