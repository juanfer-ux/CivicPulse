import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHECKS, DEMO_FACTS, caseDraft, caseFromRow, caseRow, OPTIONS, SPOT, between, canDraft, distM, drawing, drawingPoints, every, factsOf, fit, lengthM, offsetPath, pointAt, type Pt } from './solutions'

// A straight street running east, about 111 m long.
const east: Pt[] = [[-74.071, 4.598], [-74.07, 4.598]]

describe('solution drawings', () => {
  it('measures, cuts and spaces a path', () => {
    const len = lengthM(east)
    expect(Math.round(len)).toBe(111)
    expect(distM(east[0], pointAt(east, 20))).toBeCloseTo(20, 1)
    expect(lengthM(between(east, 10, 30))).toBeCloseTo(20, 1)
    expect(every(east, 10)).toHaveLength(11)
  })

  it('moves a path to its left (north, when it runs east) or right', () => {
    expect(offsetPath(east, 3)[0][1]).toBeGreaterThan(east[0][1])
    expect(offsetPath(east, -3)[0][1]).toBeLessThan(east[0][1])
    expect(distM(east[0], offsetPath(east, 3)[0])).toBeCloseTo(3, 1)
  })

  it('estimates each option from the stated checks, out of 100', () => {
    expect(CHECKS.reduce((sum, c) => sum + c.points, 0)).toBe(100)
    for (const o of Object.values(OPTIONS)) expect(o.meets).toHaveLength(CHECKS.length)
    expect([fit(1), fit(2), fit(3)]).toEqual([50, 80, 30])
  })

  it('draws each solution with its own pieces', () => {
    expect(drawing(1).kerbs).toHaveLength(2)
    expect(drawing(2, true).posts.length).toBeGreaterThan(drawing(2).posts.length)
    expect(drawing(3).links).toHaveLength(3)
    expect(drawing(3).pins.slice(1).map((p) => p.label)).toEqual(['Car park · 47 m', 'Car park · 58 m', 'Car park · 69 m'])
    expect(distM(SPOT, drawing(3).pins[0].at)).toBe(0)
  })
})

describe('what the options are explained with', () => {
  const seed = readFileSync('supabase/seed/narrow_street_demo.sql', 'utf8')
  // The seed's reports (days ago, Bogotá time, words), its three actions and its car parks.
  const at = (daysAgo: number, time = '12:00') => new Date(Date.UTC(2026, 10, 29 - daysAgo, Number(time.slice(0, 2)) + 5, Number(time.slice(3)))).toISOString()
  const reports = [...seed.matchAll(/^ {2}\( ?\d+, +(\d+), time '(\d\d:\d\d)'.*, '([^']+)'\),?$/gm)].map((m) => ({ description: m[3], occurred_at: at(Number(m[1]), m[2]) }))
  const actions = [...seed.matchAll(/\(\d, (\d+), '(\w+)', '[^']+', '\w+'\)/g)].map((m) => ({ action_type: m[2], performed_at: at(Number(m[1])) }))
  const places = [...seed.matchAll(/'(\w+)', (4\.\d+), (-74\.\d+)\)/g)].map((m) => ({ label: m[1], dist: distM(SPOT, [Number(m[3]), Number(m[2])]) }))

  it('counts the demo case from its seed, matching the galleries', () => {
    expect(factsOf(reports, actions, places)).toEqual(DEMO_FACTS)
  })
  it('gives each option one sentence on why, from the same counts', () => {
    expect([1, 2, 3].map((id) => OPTIONS[id as 1 | 2 | 3].why(DEMO_FACTS))).toEqual([
      '3 reports say there is no sign, or none was seen.',
      'Reports came back after a warning, a fine and a tow; posts work with nobody there.',
      '14 of 14 reports are around lunch or early evening, with 3 car parks within 70 m.',
    ])
    const none = factsOf([{ description: 'A car is parked.', occurred_at: at(1, '08:00') }], [], [])
    expect(OPTIONS[1].why(none)).not.toMatch(/\d/)
    expect(OPTIONS[2].why(none)).toBe('Posts work with nobody there.')
  })
  it('drafts a case for the picked option with the same counts', () => {
    const c = caseDraft(2, DEMO_FACTS, { address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: at(74), to: at(4) })
    expect(c.efficacy).toBe(80)
    expect(c.subject).toBe('Recurring problem: Posts so cars cannot park · Cl 12B #3-30 (PR-00097)')
    expect(c.recurrence).toBe('This problem keeps coming back: it has returned 9 times (10 occurrences, 14 reports between 16 Sept and 25 Nov). It was reported again after the last action, a tow.')
    expect(c.problem).toContain('14 reports; 14 around lunch or early evening; 3 say there is no sign')
    expect(c.evidence[1]).toBe('On record: a warning, a fine and a tow; reports came back afterwards')
  })
  it('stores a case and reads it back unchanged', () => {
    const c = caseDraft(2, DEMO_FACTS, { address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: at(74), to: at(4) })
    const row = caseRow('p1', 2, DEMO_FACTS, { locality_code: 17, category: 'parking', address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: at(74), to: at(4), incidentIds: ['i1'] }, { ...c, to: 'Someone else' })
    expect(row.evidence.problem_id).toBe('p1')
    expect(caseFromRow(row)).toEqual({ ...c, to: 'Someone else' })
  })
  it('says what is missing instead of inventing it', () => {
    const none = factsOf([{ description: 'A car is parked.', occurred_at: at(1, '08:00') }], [], [])
    expect(CHECKS.map((c) => c.because(none))).toEqual(['No action is recorded yet.', '0 of 1 report is around lunch or early evening.', 'No report mentions a sign.', 'No car park is mapped within 70 m.', 'No action is recorded yet.'])
  })
  it('drafts options only for a narrow-street report on the demo street', () => {
    const here = { obstruction_subtype: 'narrow_street', lng: SPOT[0], lat: SPOT[1] }
    expect(canDraft([here])).toBe(true)
    expect(canDraft([{ ...here, obstruction_subtype: 'blocked_ramp' }])).toBe(false)
    expect(canDraft([{ ...here, lat: 4.7 }])).toBe(false)
    expect(drawingPoints(3).length).toBeGreaterThan(3)
  })
})
