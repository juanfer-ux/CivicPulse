import { describe, expect, it } from 'vitest'
import { MAX_FRAME_ZOOM, fits, frameAround } from '@/lib/camera'

const view = { bearing: 0, pitch: 55, lat: 4.7 }
const wide = { width: 1400, height: 800, canvasHeight: 900 }

describe('frameAround', () => {
  it('keeps every place inside the free area, from small to large screens', () => {
    const places = [{ east: -40, north: -10 }, { east: 30, north: 45 }, { east: -5, north: -60 }]
    for (const area of [wide, { width: 600, height: 700, canvasHeight: 800 }, { width: 2200, height: 1100, canvasHeight: 1272 }]) {
      const v = frameAround(places, view, area)
      expect(fits(places, { ...view, ...v }, area)).toBe(true)
    }
  })
  it('turns the map when places spread up and down a wide area, to come closer', () => {
    const column = [{ east: 0, north: 90 }, { east: 0, north: -90 }]
    const v = frameAround(column, view, wide)
    expect(v.bearing % 180).not.toBe(0)
    expect(fits(column, { ...view, bearing: 0, zoom: v.zoom }, wide)).toBe(false)
  })
  it('does not turn the map when nothing is gained, and never zooms past the limit', () => {
    expect(frameAround([{ east: 2, north: 1 }], view, wide)).toEqual({ bearing: 0, zoom: MAX_FRAME_ZOOM })
  })
})
