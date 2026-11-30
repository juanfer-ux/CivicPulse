import { describe, expect, it } from 'vitest'
import { statColumns } from '@/lib/breakpoints'

describe('statColumns', () => {
  it('follows the map column width', () => {
    expect([795, 796, 1599, 1600].map(statColumns)).toEqual([2, 4, 4, 6])
  })
})
