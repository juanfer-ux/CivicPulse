import { describe, expect, it } from 'vitest'
import { DASH_FRAMES, connectorLines } from '@/lib/connectors'

describe('connectors', () => {
  it('draws a line from the recurrence out to each place, labelled with its distance', () => {
    const [l] = connectorLines({ lng: 0, lat: 0 }, [{ id: 'a', lat: 2, lng: 4, kind: 'food', name: '', label: 'pub', dist: 39 }])
    expect(l).toEqual({ line: [[0, 0], [4, 2]], mid: [2, 1], label: '39 m' })
  })
  it('keeps the same dot spacing in every frame of the flow, so the loop has no jump', () => {
    for (const frame of DASH_FRAMES) {
      expect(frame.every((n) => n >= 0)).toBe(true)
      expect(frame.reduce((a, b) => a + b, 0)).toBeCloseTo(3)
      expect(frame[0] === 0 ? frame[2] : frame[0] + frame[2]).toBeCloseTo(1) // always one whole dot
    }
  })
})
