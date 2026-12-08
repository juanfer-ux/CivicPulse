import { describe, expect, it } from 'vitest'
import { heldAfter, nearest } from '@/lib/moduleData'

const day = (d: number) => `2026-10-${String(d).padStart(2, '0')}T17:00:00Z`

describe('default modules', () => {
  it('counts the days to the first return after each action, newest first', () => {
    const rows = heldAfter({ reports: [day(5), day(9)], actions: [{ at: day(2), name: 'Tow' }, { at: day(10), name: 'Sign' }] }, day(20))
    expect(rows.map((r) => [r.name, r.back, r.days])).toEqual([['Sign', false, 10], ['Tow', true, 3]])
  })
  it('lists the closest other recurrences', () => {
    const at = (id: string, lat: number) => ({ id, lat, lng: -74 })
    const near = nearest(at('a', 4.6), [at('a', 4.6), at('far', 4.62), at('close', 4.601)])
    expect(near.map((p) => p.id)).toEqual(['close', 'far'])
    expect(Math.round(near[0].away)).toBe(111)
  })
})
