import type { Place } from '@/lib/places'

/** The lines from the open recurrence to the places an answer shows (owner's pick in the /#connectors gallery, 2026-11-28): dotted (C), flowing outward in a loop (motion 2), soft neutral, with a glow and the distance on each. */
const DOT = 1 // in line widths
const GAP = 2
const STEPS = 12
export const DASH_FRAME_MS = 75 // twelve frames, one dot spacing every 0.9 s
/** `line-dasharray` for each step of the flow: the same dot pattern, moved a little farther from the start each time. A dot cut by the end of the pattern is split in two (the last frames). */
export const DASH_FRAMES: number[][] = Array.from({ length: STEPS }, (_, k) => {
  const shift = (k * (DOT + GAP)) / STEPS
  return shift <= GAP ? [0, shift, DOT, GAP - shift] : [shift - GAP, GAP, DOT - (shift - GAP), 0]
})
type Point = { lng: number; lat: number }
/** One line per place, from the recurrence to it, with where its distance is written. */
export const connectorLines = (spot: Point, places: Place[]) =>
  places.map((p) => ({
    line: [[spot.lng, spot.lat], [p.lng, p.lat]],
    mid: [(spot.lng + p.lng) / 2, (spot.lat + p.lat) / 2] as [number, number],
    label: `${p.dist} m`,
  }))
