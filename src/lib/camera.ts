/** Camera math for the map's framing rules (docs/design.md, Map camera). Pure, so it can be tested. */
export type Offset = { east: number; north: number } // metres from the point at the center of the view
export type Area = { width: number; height: number; canvasHeight: number } // the free area in px, and the whole map canvas
const MARGIN = { x: 56, top: 140, bottom: 44 } // px a place needs around its spot on the ground: its marker stands above it, its name hangs under it
const FOV = 0.6435011087932844 // MapLibre's vertical field of view
const metresPerPx = (zoom: number, lat: number) => (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom)

/** Where a point lands on screen, in px from the center (x right, up upward), seen with this zoom, bearing and pitch (degrees). */
export function project(o: Offset, view: { zoom: number; bearing: number; pitch: number; lat: number }, canvasHeight: number) {
  const b = (view.bearing * Math.PI) / 180
  const p = (view.pitch * Math.PI) / 180
  const px = 1 / metresPerPx(view.zoom, view.lat)
  const right = (o.east * Math.cos(b) - o.north * Math.sin(b)) * px
  const forward = (o.east * Math.sin(b) + o.north * Math.cos(b)) * px
  const camera = canvasHeight / 2 / Math.tan(FOV / 2)
  const depth = camera + forward * Math.sin(p)
  return depth <= 0 ? null : { x: (right * camera) / depth, up: (forward * Math.cos(p) * camera) / depth }
}
export function fits(offsets: Offset[], view: Parameters<typeof project>[1], area: Area) {
  return offsets.every((o) => {
    const s = project(o, view, area.canvasHeight)
    return !!s && Math.abs(s.x) <= area.width / 2 - MARGIN.x && s.up <= area.height / 2 - MARGIN.top && -s.up <= area.height / 2 - MARGIN.bottom
  })
}

export const MIN_FRAME_ZOOM = 16
export const MAX_FRAME_ZOOM = 20.8 // closer than this the car fills the view
const ROTATE_GAIN = 0.2 // zoom levels a rotation must win to be worth turning the map
const turn = (from: number, to: number) => Math.abs(((to - from + 540) % 360) - 180)

/** The closest view, with the center kept where it is, in which every offset is inside the free area: the map is rotated only when that lets it come noticeably closer. */
export function frameAround(offsets: Offset[], view: { bearing: number; pitch: number; lat: number }, area: Area) {
  const closest = (bearing: number) => {
    let low = MIN_FRAME_ZOOM
    let high = MAX_FRAME_ZOOM
    if (fits(offsets, { ...view, bearing, zoom: high }, area)) return high
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2
      if (fits(offsets, { ...view, bearing, zoom: mid }, area)) low = mid
      else high = mid
    }
    return low
  }
  const stay = { bearing: view.bearing, zoom: closest(view.bearing) }
  const turned = Array.from({ length: 23 }, (_, k) => view.bearing + (k + 1) * 15).map((bearing) => ({ bearing, zoom: closest(bearing) }))
  const best = Math.max(...turned.map((c) => c.zoom))
  if (best - stay.zoom < ROTATE_GAIN) return stay
  return turned.filter((c) => c.zoom >= best - 0.05).sort((a, b) => turn(view.bearing, a.bearing) - turn(view.bearing, b.bearing))[0]
}

/** Like `frameAround`, but the view is centered on everything: the spot at the origin and every offset, boxes and names included (owner, 2026-12-02: nothing may sit nearer a corner than the rest). Returns where the camera looks (metres from the spot), the bearing and the zoom. */
export function frameCentered(offsets: Offset[], view: { bearing: number; pitch: number; lat: number }, area: Area) {
  const all = [{ east: 0, north: 0 }, ...offsets]
  const mid = (k: 'east' | 'north') => (Math.min(...all.map((o) => o[k])) + Math.max(...all.map((o) => o[k]))) / 2
  let c = { east: mid('east'), north: mid('north') }
  const rel = (c: Offset) => all.map((o) => ({ east: o.east - c.east, north: o.north - c.north }))
  const f = frameAround(rel(c), view, area)
  // one correction on screen: the extents with their margins (markers above, names under) are centered, which the ground's middle only approximates
  const s = rel(c).map((o) => project(o, { ...view, ...f }, area.canvasHeight)).filter((q) => !!q)
  if (s.length === all.length) {
    const xs = s.map((q) => q.x)
    const ups = s.map((q) => q.up)
    const m = metresPerPx(f.zoom, view.lat)
    const b = (f.bearing * Math.PI) / 180
    const right = ((Math.min(...xs) + Math.max(...xs)) / 2) * m
    const forward = (((Math.min(...ups) + Math.max(...ups)) / 2 + (MARGIN.top - MARGIN.bottom) / 2) * m) / Math.cos((view.pitch * Math.PI) / 180)
    c = { east: c.east + right * Math.cos(b) + forward * Math.sin(b), north: c.north - right * Math.sin(b) + forward * Math.cos(b) }
  }
  return { ...c, ...f }
}

export const CLEAR_PX = 50 // how far under the car a report has to land to be seen whole
/** The view of one report of a recurrence, centered on the report: turned so it is on the viewer's side of the car, and closer when it is so near that the car would still cover it. `car` is where the recurrence is, seen from the report. Null when they share the spot: no turn can part them. */
export function frontOf(car: Offset, view: { zoom: number; pitch: number; lat: number }, canvasHeight: number, maxZoom: number) {
  if (Math.hypot(car.east, car.north) < 0.3) return null
  const bearing = (Math.atan2(car.east, car.north) * 180) / Math.PI // looking from the report toward the car: the report is at the near side
  let zoom = view.zoom
  while (zoom < maxZoom && (project(car, { ...view, bearing, zoom }, canvasHeight)?.up ?? CLEAR_PX) < CLEAR_PX) zoom = Math.min(maxZoom, zoom + 0.1)
  return { bearing, zoom }
}
