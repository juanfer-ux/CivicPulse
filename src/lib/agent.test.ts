import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Locality } from '@/lib/incidents'
import { causeGroups, causePlaces, causeTiming, type PlaceKind } from '@/lib/places'

// The agent talks to Postgres only through supabase.rpc (controlled tools) and one references lookup.
const rpc = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpc(...args),
    from: () => ({ select: () => ({ in: async () => ({ data: [{ reference: 'CP-00001' }] }) }) }),
  },
}))

const { SUGGESTIONS, WORTH_INVESTIGATING, answer, plan, rankForAttention, solutionsText } = await import('@/lib/agent')
const { DEMO_SCRIPT, nextDemoQuestion } = await import('@/lib/demoScript')
const { TIMELINE_CHOICES } = await import('@/lib/timelineViews')

const localities: Locality[] = [
  { code: 1, name: 'Usaquén' },
  { code: 2, name: 'Chapinero' },
  { code: 3, name: 'Santa Fe' },
  { code: 15, name: 'Antonio Nariño' },
]
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

describe('plan (mock planner)', () => {
  it('routes the suggested questions to the right investigation', () => {
    expect(SUGGESTIONS.map((q) => plan(q, localities)?.kind)).toEqual([
      'attention',
      'ranking',
      'time',
      'recurring',
      'candidates',
    ])
  })

  it('sends a question about recurrences that need attention to the ranking of recurrences, and a timeline request to the timeline', () => {
    expect(plan('Which parking obstruction recurrences need the most attention?', localities)).toEqual({ kind: 'attention', category: 'parking' })
    expect(plan('I would like to see the occurrences in a different way', localities)?.kind).toBe('timeline')
    expect(plan('Show me a timeline of this recurrence', localities)?.kind).toBe('timeline')
    expect(plan('Which locations have repeated parking obstruction reports?', localities)?.kind).toBe('recurring') // unchanged
  })

  it('routes the parking and dumping cards to their investigations and says no to the accessibility one', () => {
    expect(WORTH_INVESTIGATING).toHaveLength(3)
    expect(WORTH_INVESTIGATING.map((c) => plan(c.question, localities))).toMatchObject([{ kind: 'time', category: 'parking' }, { kind: 'recurring', category: 'illegal_dumping' }, null])
  })

  it('finds a locality regardless of accents and case', () => {
    expect(plan('when do incidents happen in USAQUEN', localities)).toMatchObject({ kind: 'time', locality: { code: 1 } })
    expect(plan('has antonio narino changed in the last 7 days', localities)).toMatchObject({
      kind: 'compare',
      locality: { code: 15 },
      days: 7,
    })
  })

  it('defaults a comparison to 30 days and clamps absurd periods', () => {
    expect(plan('did it increase in Chapinero', localities)).toMatchObject({ kind: 'compare', days: 30 })
    expect(plan('did it increase over the last 9999 days', localities)).toMatchObject({ days: 365 })
  })

  it('sends "tomorrow evening" to recommendations, not the time-of-day tool', () => {
    expect(plan('what should we look at tomorrow evening?', localities)?.kind).toBe('candidates')
  })

  it('reads the category from the question, or uses all categories when none is named', () => {
    expect(plan('Which localities have the most illegal dumping incidents?', localities)).toMatchObject({
      kind: 'ranking',
      category: 'illegal_dumping',
    })
    expect(plan('most parking obstruction incidents?', localities)).toMatchObject({ category: 'parking' })
    expect(plan('Which localities have the most incidents?', localities)).toMatchObject({ category: null })
    expect(plan('most parking and dumping reports', localities)).toMatchObject({ category: null })
  })

  it('returns null for questions it cannot answer instead of guessing', () => {
    expect(plan('Should we send a tow truck?', localities)).toBeNull()
    expect(plan('hello', localities)).toBeNull()
  })
})

describe('answers', () => {
  beforeEach(() => rpc.mockReset())

  it('says it cannot answer unsupported questions and calls no tool', async () => {
    const a = await answer('Should we fine the owner of the car?', localities)
    expect(a.text).toMatch(/cannot answer/i)
    expect(a.evidence).toEqual([])
    expect(rpc).not.toHaveBeenCalled()
  })

  it('sends the category to the SQL tool and states it in the answer', async () => {
    rpc.mockResolvedValue({ data: [], error: null })
    const a = await answer('Which localities have the most illegal dumping incidents?', localities)
    expect(rpc).toHaveBeenCalledWith('tool_incidents_by_locality', expect.objectContaining({ p_category: 'illegal_dumping' }))
    expect(a.text).toMatch(/illegal dumping/i)
    rpc.mockResolvedValue({ data: [{ locality_code: 2, locality_name: 'Chapinero', incident_count: 3, first_at: ago(5), last_at: ago(1), incident_ids: ['a'] }], error: null })
    const all = await answer('Which localities have the most incidents?', localities)
    expect(rpc).toHaveBeenLastCalledWith('tool_incidents_by_locality', expect.objectContaining({ p_category: null }))
    expect(all.text).toMatch(/Category: all categories you can see/)
  })

  it('reports ties in a ranking instead of inventing a winner', async () => {
    const row = (code: number, name: string, n: number) => ({
      locality_code: code, locality_name: name, incident_count: n, first_at: ago(40), last_at: ago(1), incident_ids: ['a', 'b'],
    })
    rpc.mockResolvedValue({ data: [row(2, 'Chapinero', 10), row(1, 'Usaquén', 10), row(3, 'Santa Fe', 4)], error: null })
    const a = await answer('Which localities have the most incidents?', localities)
    expect(a.text).toContain('Chapinero and Usaquén are tied')
    expect(a.bars.map((b) => b.value)).toEqual([10, 10, 4])
  })

  describe('period comparison', () => {
    const periods = (cur: number, prev: number) => ({
      data: [
        { period: 'current', incident_count: cur, incident_ids: ['a'] },
        { period: 'previous', incident_count: prev, incident_ids: ['b'] },
      ],
      error: null,
    })
    const coverage = (firstDaysAgo: number) => ({
      data: [{ locality_code: 2, locality_name: 'Chapinero', incident_count: 1, first_at: ago(firstDaysAgo), last_at: ago(1), incident_ids: [] }],
      error: null,
    })
    const run = (cur: number, prev: number, firstDaysAgo = 200) => {
      rpc.mockImplementation(async (fn: string) =>
        fn === 'tool_period_comparison' ? periods(cur, prev) : coverage(firstDaysAgo),
      )
      return answer('Have incidents increased in Chapinero over the last 30 days?', localities)
    }

    it('computes the percentage change from SQL counts', async () => {
      const a = await run(30, 20)
      expect(a.text).toContain('increase of 50% (+10)')
    })

    it('refuses a percentage when the previous period is empty', async () => {
      const a = await run(5, 0)
      expect(a.text).toContain('percentage change cannot be calculated')
      expect(a.text).not.toMatch(/%/)
    })

    it('flags a small base and an incomplete previous period', async () => {
      const a = await run(8, 4, 40)
      expect(a.limitations.join(' ')).toMatch(/Small base/)
      expect(a.limitations.join(' ')).toMatch(/may be incomplete/)
    })

    it('does not flag a healthy sample with full coverage', async () => {
      const a = await run(40, 30, 200)
      expect(a.limitations.join(' ')).not.toMatch(/Small base|incomplete/)
    })
  })

  it('builds a human-review proposal from SQL numbers only, with no dispatch', async () => {
    rpc.mockResolvedValue({
      data: [{
        label: 'Synthetic hotspot 8-1, Kennedy', locality_code: 8, locality_name: 'Kennedy', category: 'parking', total_count: 10,
        evening_count: 8, weekday_evening_count: 1, recent_count: 4, lat: 4.6, lng: -74.1, last_at: ago(1), incident_ids: ['x', 'y'],
      }],
      error: null,
    })
    const a = await answer('Which area might deserve further investigation tomorrow evening?', localities)
    expect(a.proposal).toMatchObject({ locality_code: 8, category: 'parking', evidence: { incident_ids: ['x', 'y'] } })
    expect(a.proposal?.evidence).toMatchObject({ candidate: { evening_count: 8, total_count: 10 } })
    expect(a.proposal?.proposed_intervention).toMatch(/no dispatch/i)
    expect(a.text).toMatch(/candidate for human review/)
    expect(a.limitations.join(' ')).toMatch(/No legal violation is asserted/)
  })

  it('declines to recommend when the data is empty', async () => {
    rpc.mockResolvedValue({ data: [], error: null })
    const a = await answer('Which area deserves attention tomorrow evening?', localities)
    expect(a.proposal).toBeUndefined()
    expect(a.text).toMatch(/cannot support a recommendation/)
  })

  it('surfaces tool errors rather than swallowing them', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'permission denied' } })
    await expect(answer('Which localities have the most incidents?', localities)).rejects.toThrow('permission denied')
  })
})

describe('titleCase', () => {
  it('capitalizes the lowercase part after the comma and keeps short Spanish words and addresses', async () => {
    const { titleCase } = await import('@/lib/agent')
    expect(titleCase('Cra 13 #62-40, entrada del edificio Aurora')).toBe('Cra 13 #62-40, Entrada del Edificio Aurora')
    expect(titleCase('Cra 72 con Cl 80, cruce peatonal')).toBe('Cra 72 con Cl 80, Cruce Peatonal')
  })
})

describe('text casing', () => {
  it('title-cases codes and sentence-cases free text, also after a colon', async () => {
    const { titleCase, sentenceCase } = await import('@/lib/titleCase')
    expect(titleCase('human rejected')).toBe('Human Rejected')
    expect(titleCase('Access Ramp blocked by a parked vehicle')).toBe('Access Ramp Blocked by a Parked Vehicle')
    expect(sentenceCase('synthetic report: car blocking access ramp. second one')).toBe('Synthetic report: Car blocking access ramp. Second one')
  })
})

describe('recurrences that need attention', () => {
  const row = (id: string, status: string, recurrences_n: number, last_seen: string, category = 'parking') =>
    ({ id, status, recurrences_n, last_seen, category, reference: id, title: id, occurrences_n: recurrences_n + 1, reports_n: 5, interventions_n: 0 }) as never
  it('ranks Active before Monitoring, then by returns, then by the latest report, and skips the rest', () => {
    const rows = [row('m-many', 'monitoring', 9, '2026-10-30'), row('a-few', 'active', 1, '2026-10-01'), row('a-many-old', 'active', 4, '2026-08-01'), row('a-many-new', 'active', 4, '2026-10-20'), row('resolved', 'resolved', 20, '2026-10-31'), row('dump', 'active', 30, '2026-10-31', 'illegal_dumping')]
    expect(rankForAttention(rows, 'parking', 10).map((r) => r.id)).toEqual(['a-many-new', 'a-many-old', 'a-few', 'm-many'])
    expect(rankForAttention(rows, 'parking')).toHaveLength(3) // the top three by default
    expect(rankForAttention(rows, null, 1)[0].id).toBe('dump') // no category: every category
  })

  it('sends "what is around this recurrence" to the places answer, and leaves the other questions alone', () => {
    expect(plan('What is around this recurrence?', localities)?.kind).toBe('nearby')
    expect(plan('What nearby could explain why it keeps coming back?', localities)?.kind).toBe('causes')
    expect(plan('Why does this keep happening here?', localities)?.kind).toBe('causes')
    expect(plan('Which shops are near here?', localities)?.kind).toBe('nearby')
    expect(plan('Show me nearby places', localities)?.kind).toBe('nearby')
    for (const q of [...SUGGESTIONS, ...WORTH_INVESTIGATING.map((w) => (typeof w === 'string' ? w : (w as { question: string }).question))]) expect(plan(q, localities)?.kind).not.toBe('nearby')
  })

  it('asks for a recurrence first when the places question comes with none open', async () => {
    const a = await answer('What is around this recurrence?', localities)
    expect(a.places).toBeUndefined()
    expect(a.text).toMatch(/Pick a recurrence first/)
  })

  it('asks for a recurrence first when none is open', async () => {
    const a = await answer('I would like to see a timeline', localities)
    expect(a.choices).toBeUndefined()
    expect(a.text).toMatch(/Pick a recurrence first/)
  })
})

describe('what the person is trying to find out', () => {
  it('goes to its own view of the history; a general question names none (the calendar is drawn)', () => {
    expect(plan(DEMO_SCRIPT[0], localities)).toMatchObject({ kind: 'summary' }) // the summary comes first, with no chart (owner, 2026-12-04)
    expect(plan(DEMO_SCRIPT[1], localities)).toMatchObject({ kind: 'timeline', view: null }) // the chart comes with the next question
    for (const { view, question } of TIMELINE_CHOICES) expect(plan(question, localities)).toMatchObject({ kind: 'timeline', view })
    expect(plan('Show me a timeline of this recurrence', localities)).toMatchObject({ kind: 'timeline', view: null })
  })
  it('leaves the area questions alone', () => {
    expect(plan('When do parking obstruction incidents occur most frequently in La Candelaria?', localities)?.kind).toBe('time')
    expect(plan('Which parking obstruction recurrences need the most attention?', localities)?.kind).toBe('attention')
    expect(plan('Which locations have repeated parking obstruction reports?', localities)?.kind).toBe('recurring')
  })
})

describe('the solutions question', () => {
  it('is recognized in a few wordings, and not when something is only "resolved"', () => {
    for (const q of ['Do you have any recommendations for solving this for good?', 'Give me 3 solutions to solve this for good', 'What solutions are there?', 'How can we fix this?']) expect(plan(q, localities)?.kind).toBe('solutions')
    expect(plan('Has any of them been resolved?', localities)?.kind).not.toBe('solutions')
    expect(plan('What do you recommend for tomorrow evening?', localities)?.kind).toBe('candidates')
  })
  it('asks for a recurrence first when none is open', async () => {
    const a = await answer('Do you have any recommendations for solving this for good?', localities)
    expect(a.solutions).toBeUndefined()
    expect(a.text).toMatch(/Pick a recurrence first/)
  })
})

describe('what the agent says with the three options', () => {
  it('claims a return only when a report is later than the last action', () => {
    const facts = { reports: 14, atPeak: 14, noSign: 3, actions: ['tow'], cameBack: true, carParks: 3 }
    expect(solutionsText(facts)).toMatch(/^This recurrence has come back after everything tried so far/)
    expect(solutionsText({ ...facts, cameBack: false })).toBe('This recurrence could be stopped in three ways. Open any one and I will draw it on the map.')
    expect(solutionsText({ ...facts, actions: [] })).toContain('could be stopped')
  })
})

describe('the cause question', () => {
  it('keeps only the places that could explain a recurrence of that category, nearest first', () => {
    const at = (label: string, kind: PlaceKind, dist: number) => ({ id: label, lat: 0, lng: 0, kind, name: '', label, dist })
    const list = [at('school', 'education', 5), at('supermarket', 'shop', 40), at('restaurant', 'food', 20), at('parking', 'other', 30), at('clothes', 'shop', 10)]
    expect(causePlaces(list, 'parking').map((p) => p.label)).toEqual(['clothes', 'restaurant', 'parking', 'supermarket'])
    expect(causePlaces(list, 'illegal_dumping').map((p) => p.label)).toEqual(['restaurant', 'supermarket'])
  })
  it('groups them into at most three kinds, the commonest first, a pub apart from restaurants', () => {
    const at = (id: string, label: string, kind: PlaceKind, dist: number) => ({ id, lat: 0, lng: 0, kind, name: id, label, dist })
    const list = [at('a', 'restaurant', 'food', 40), at('b', 'restaurant', 'food', 30), at('c', 'pub', 'food', 20), at('d', 'parking', 'other', 10), at('e', 'bakery', 'shop', 50)]
    expect(causeGroups(list, 'parking').map((g) => [g.title, g.places.map((p) => p.id)])).toEqual([['Restaurants and fast food', ['b', 'a']], ['Car parks', ['d']], ['Bars and pubs', ['c']]])
  })
  it('points at a kind only when most report times fall in its busy hours', () => {
    const groups = causeGroups([{ id: 'p', lat: 0, lng: 0, kind: 'food', name: '', label: 'pub', dist: 1 }], 'parking')
    expect(causeTiming([19, 23, 1, 9], groups, 'parking')).toBe('The timing fits bars and pubs best: 3 of 4 reports fall in their usual busy hours (6 PM to 3 AM), so I would start there.')
    expect(causeTiming([8, 9, 10, 19], groups, 'parking')).toContain('do not point to any of them')
    expect(causeTiming([19], groups, 'parking')).toContain('too early')
    const two = causeGroups([{ id: 'p', lat: 0, lng: 0, kind: 'food', name: '', label: 'pub', dist: 1 }, { id: 's', lat: 0, lng: 0, kind: 'shop', name: '', label: 'bakery', dist: 2 }], 'parking')
    expect(causeTiming([19, 19, 19], two, 'parking')).toContain('do not single one out')
    expect(causeTiming([19, 20, 21], groups, 'illegal_dumping')).toContain('not compared the times')
  })
})

it('never opens an answer about the open case by naming it again (docs/ai-agent.md, rule 7)', () => {
  const source = readFileSync('src/lib/agent.ts', 'utf8') + readFileSync('src/lib/timelineViews.ts', 'utf8') // the timeline's words live in the second
  expect(source).not.toMatch(/\$\{(r\.title|r\.location_description|what)\}/)
  expect(source.match(/`This recurrence has/g)?.length).toBeGreaterThanOrEqual(5)
})

describe('the demo script', () => {
  const address = 'Cl 12B #3-30, Calle Angosta'
  it('has only questions the agent answers, each a different kind', () => {
    const kinds = DEMO_SCRIPT.map((q) => plan(q, localities)?.kind)
    expect(kinds).toEqual(['summary', 'timeline', 'nearby', 'causes', 'solutions', 'time', 'attention'])
  })
  it('offers the next step on its recurrence only, counting a step typed in other words', () => {
    expect(nextDemoQuestion(address, [])).toBe(DEMO_SCRIPT[0])
    expect(nextDemoQuestion(address, [DEMO_SCRIPT[0]])).toBe(DEMO_SCRIPT[1])
    expect(nextDemoQuestion(address, [DEMO_SCRIPT[0], 'I would like to see a timeline'])).toBe(DEMO_SCRIPT[2])
    expect(nextDemoQuestion(address, DEMO_SCRIPT)).toBeNull()
    expect(nextDemoQuestion('Cra 13 #62-40', [])).toBeNull()
    expect(nextDemoQuestion(undefined, [])).toBeNull()
  })
})

