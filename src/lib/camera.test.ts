import { describe, expect, it } from 'vitest'
import { MAX_FRAME_ZOOM, fits, frameAround, frameCentered, frontOf, project, CLEAR_PX } from '@/lib/camera'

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

describe('frontOf', () => {
  const view = { zoom: 21.3, pitch: 60, lat: 4.7 }
  it('turns so the report is straight under the car, on the viewer side', () => {
    for (const car of [{ east: 0, north: 3 }, { east: -2, north: -2 }, { east: 4, north: 0 }]) {
      const front = frontOf(car, view, 1000, 23)!
      const seen = project(car, { ...view, ...front }, 1000)!
      expect(Math.abs(seen.x)).toBeLessThan(1)
      expect(seen.up).toBeGreaterThanOrEqual(CLEAR_PX)
    }
  })
  it('comes closer only for a report near the car, and does nothing when they share the spot', () => {
    expect(frontOf({ east: 0, north: 8 }, view, 1000, 23)!.zoom).toBe(21.3)
    expect(frontOf({ east: 0, north: 1 }, view, 1000, 23)!.zoom).toBeGreaterThan(21.3)
    expect(frontOf({ east: 0.1, north: 0 }, view, 1000, 23)).toBeNull()
  })
})

describe('frameCentered', () => {
  it('centers the spot and the places together, so nothing is nearer a corner', () => {
    const view = { bearing: 0, pitch: 60, lat: 4.65 }
    const area = { width: 900, height: 600, canvasHeight: 800 }
    const places = [{ east: 60, north: 10 }, { east: 90, north: 30 }, { east: 70, north: -20 }]
    const c = frameCentered(places, view, area)
    const s = [{ east: 0, north: 0 }, ...places].map((o) => project({ east: o.east - c.east, north: o.north - c.north }, { ...view, ...c }, 800)!)
    const xs = s.map((q) => q.x)
    expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2)).toBeLessThan(40) // the sides leave the same room
    expect(c.east).toBeGreaterThan(20) // the camera looks at the middle of the group, not at the spot
  })
})
