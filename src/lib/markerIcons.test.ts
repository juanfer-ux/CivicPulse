import { markerInk, type Group } from '@/lib/statusColors'
import { describe, expect, it, vi } from 'vitest'
import { BADGE_STEPS, PLAIN_PX, PROBLEM_CIRCLE_BY_ZOOM, PROBLEM_CIRCLE_PX, PROBLEM_SIZE, PROBLEM_SWITCH_ZOOMS, RING_EXTRA, carHeight, triangleOffset, bodyCore, bodyRadius, hitsProblemMarker, problemSizes, zoomForCircle } from '@/lib/markerSizes'

// The owner's sizes for the incident squares (2026-10-30), by map zoom: 11 and below plain 8 px, 12 plain 10 px,
// 13 square 24 px with a 12 px icon, 14 and above square 30 px with a 16 px icon. The selected ring is 10 px bigger.
describe('incident square sizes', () => {
  it('plain squares', () => expect(PLAIN_PX).toEqual([8, 10]))
  it('squares with an icon', () => expect(BADGE_STEPS).toEqual([{ square: 24, icon: 12 }, { square: 30, icon: 16 }]))
  it('selected ring', () => expect(BADGE_STEPS.map((s) => s.square + RING_EXTRA)).toEqual([34, 40]))
})

// Problem circles (owner, 2026-10-30): 28 px at zoom 12 and below, 32 at 13, 42 from 14, scaled smoothly from one image (no jump).
describe('problem marker sizes', () => {
  it('anchors', () => expect(PROBLEM_CIRCLE_BY_ZOOM).toEqual([[12, 28], [13, 32], [14, 42]]))
  it('the image is the biggest size', () => expect(PROBLEM_SIZE.circle).toBe(Math.max(...PROBLEM_CIRCLE_BY_ZOOM.map(([, px]) => px))))
})

// Each problem circle size is its own crisp image (an image shrunk by a fraction looks crackled): the images are half a base pixel apart and take over halfway.
describe('problem marker images', () => {
  it('sizes run from the smallest to the biggest circle', () => {
    expect(PROBLEM_CIRCLE_PX[0]).toBe(PROBLEM_CIRCLE_BY_ZOOM[0][1])
    expect(PROBLEM_CIRCLE_PX.at(-1)).toBe(PROBLEM_SIZE.circle)
  })
  it('switch zooms rise, one fewer than the images, inside zoom 12 to 14', () => {
    expect(PROBLEM_SWITCH_ZOOMS).toHaveLength(PROBLEM_CIRCLE_PX.length - 1)
    expect([...PROBLEM_SWITCH_ZOOMS].sort((a, b) => a - b)).toEqual(PROBLEM_SWITCH_ZOOMS)
    expect(PROBLEM_SWITCH_ZOOMS[0]).toBeGreaterThan(12)
    expect(PROBLEM_SWITCH_ZOOMS.at(-1)).toBeLessThan(14)
  })
  it('the curve gives 28, 32 and 42 at zoom 12, 13 and 14', () => {
    expect([zoomForCircle(28), zoomForCircle(32), zoomForCircle(42)]).toEqual([12, 13, 14])
  })
})

// The owner's option F (2026-11-01): the sizes are set in px at the farthest zoom and every closer step scales them in proportion.
describe('problem marker sizes (option F)', () => {
  const far = problemSizes(PROBLEM_CIRCLE_PX[0])
  const full = problemSizes(PROBLEM_SIZE.circle)
  it('farthest zoom', () => expect([far.circle, far.iconPx, far.badgeD]).toEqual([38, 18, 26]))
  it('full size is 1.5 times: circle 57, icon 27, triangle 39, triangle outline 4', () => expect([full.circle, full.iconPx, full.badgeD, full.alertOutline]).toEqual([57, 27, 39, 4]))
  it('the circle grows by at most 1 px from one image to the next', () => {
    const circles = PROBLEM_CIRCLE_PX.map((px) => problemSizes(px).circle)
    circles.slice(1).forEach((c, i) => expect(c - circles[i]).toBeLessThanOrEqual(1))
  })
})

// The marker code must load with no Supabase and no .env (CI and marker test pages have none): importing it unmocked throws if a Supabase import creeps back in.
describe('marker code needs no Supabase', () => {
  it('loads markerIcons without a mock', async () => {
    vi.stubGlobal('Path2D', class {}) // jsdom has no Path2D; the module only needs the name to exist when it loads
    const m = await import('@/lib/markerIcons')
    expect(m.problemMarkerId('parking', 'active', 28)).toBe('problem-parking-active-28')
  })
})

// A tap counts as a problem only on its visible shape (so an incident beside it can still be tapped).
describe('problem marker tap area', () => {
  const size = PROBLEM_SIZE.circle // 57 px circle, triangle 39 px
  it('the circle and the triangle count', () => {
    expect(hitsProblemMarker(0, 0, size)).toBe(true)
    expect(hitsProblemMarker(24, -34, size)).toBe(true)
  })
  it('the empty corners of the image do not', () => {
    expect(hitsProblemMarker(-50, -50, size)).toBe(false)
    expect(hitsProblemMarker(50, 50, size)).toBe(false)
  })
})

describe('triangleOffset (the warning triangle beside the marker)', () => {
  it('sits to the right of a parking recurrence\'s car, at the Figma points: (16, -1.9) at 28 px, (26, -3.75) at 44 px (2026-11-15)', () => {
    const far = triangleOffset(PROBLEM_CIRCLE_PX[0], true)
    const near = triangleOffset(PROBLEM_CIRCLE_PX[PROBLEM_CIRCLE_PX.length - 1], true)
    expect(carHeight(PROBLEM_CIRCLE_PX[0])).toBeCloseTo(28, 1)
    expect(carHeight(PROBLEM_CIRCLE_PX[PROBLEM_CIRCLE_PX.length - 1])).toBeCloseTo(44, 1)
    expect([far.x, far.y]).toEqual([16, -1.9])
    expect(near.x).toBeCloseTo(26, 1)
    expect(near.y).toBeCloseTo(-3.75, 1)
  })
  it('has its own triangle size: 18.6 px wide at the small car and 34.1 at the large one', () => {
    const k = 0.85 // Phosphor's Warning is this share of its box wide
    expect(problemSizes(PROBLEM_CIRCLE_PX[0], true).badgeD * k).toBeCloseTo(18.6, 0)
    expect(problemSizes(PROBLEM_CIRCLE_PX[PROBLEM_CIRCLE_PX.length - 1], true).badgeD * k).toBeCloseTo(34.1, 0)
  })
  it('stays on the diagonal above the circle for the others', () => {
    const t = triangleOffset(PROBLEM_CIRCLE_PX[0])
    expect(t.x).toBeGreaterThan(0)
    expect(t.y).toBeLessThan(-t.x)
  })
})

describe('tap room between recurrences and incidents', () => {
  it('a parking recurrence (the car, no circle) takes less room than a circle', () => {
    const size = PROBLEM_CIRCLE_PX[0]
    expect(bodyRadius(size, true)).toBeLessThan(bodyRadius(size))
    expect(bodyCore(size, true)).toBeLessThan(bodyRadius(size, true))
    expect(hitsProblemMarker(0, 0, size, true)).toBe(true)
    expect(hitsProblemMarker(-(bodyRadius(size) - 1), 0, size, true)).toBe(false) // where the circle used to catch the tap
  })
})

// The icon's color on an incident marker (owner's Figma, 2026-11-30).
describe('incident marker ink', () => {
  it('is the status color’s darkest step on parking, neutral on dumping, indigo on Approved for both', () => {
    expect(['pending', 'reviewing', 'approved', 'rejected'].map((g) => markerInk('parking', g as Group))).toEqual(['--yellow-900', '--orange-900', '--indigo-900', '--red-900'])
    expect(['pending', 'approved'].map((g) => markerInk('illegal_dumping', g as Group))).toEqual(['--neutral-900', '--indigo-900'])
  })
})
