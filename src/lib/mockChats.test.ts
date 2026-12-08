import { expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
const { plan } = await import('@/lib/agent')
const { mockChats } = await import('@/lib/mockChats')
const { drawsOnMap } = await import('@/lib/chats')

const CHART = { recurring: 'dots', time: 'time', compare: 'period', candidates: 'rows', ranking: 'donut' } as Record<string, string>

it('every mock question is one the agent answers, with the same kind of chart', () => {
  const incs = Array.from({ length: 12 }, (_, i) => ({ id: `i${i}`, title: `Spot ${i}`, group: ['pending', 'reviewing', 'approved', 'rejected'][i % 4] }))
  const turns = mockChats([], incs).flatMap((c) => c.turns)
  expect(turns.length).toBeGreaterThan(5)
  for (const t of turns) expect(CHART[plan(t.question, [])?.kind ?? ''], t.question).toBe(t.result.chart)
})

it('only "where" answers draw on the map', () => {
  expect([{ chart: 'time' }, { chart: 'period' }, { chart: 'dots' }, {}].map(drawsOnMap)).toEqual([false, false, true, true])
})
