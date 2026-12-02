import { describe, expect, it } from 'vitest'
import { matchOf } from '@/lib/categoryMatch'

describe('matchOf', () => {
  it('puts the confidence in three words', () => {
    expect(matchOf(0.94)).toBe('likely')
    expect(matchOf(0.8)).toBe('likely')
    expect(matchOf(0.65)).toBe('possibly')
    expect(matchOf(0.5)).toBe('possibly')
    expect(matchOf(0.3)).toBe('unsure')
    expect(matchOf(null)).toBeNull()
  })
})
