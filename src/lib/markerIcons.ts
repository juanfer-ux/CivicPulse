import { createElement } from 'react'
import { Car, Trash } from '@phosphor-icons/react'
import { GROUPS, PROBLEM_STATUS, markerInk, type Group } from '@/lib/statusColors'
import { BADGE_STEPS, PLAIN_PX, PROBLEM_CIRCLE_PX, PROBLEM_FAR, RING_EXTRA, carHeight, problemSizes, triangleOffset } from '@/lib/markerSizes'
import { KEEP, mix, token } from '@/lib/tokens'
import { wrapWords } from '@/lib/places'

export { BADGE_STEPS, PLAIN_PX, PROBLEM_CIRCLE_BY_ZOOM, PROBLEM_CIRCLE_PX, PROBLEM_SIZE, PROBLEM_SWITCH_ZOOMS, RING_EXTRA, problemSizes } from '@/lib/markerSizes'

/** Street-level markers (Waze style): a big colored square (owner, 2026-10-30; it was a circle pin) with the category's icon inside, anchored at its center. One image per category and status. */
export const ICONS = { parking: Car, illegal_dumping: Trash }
export const iconCategory = (category: string) => (category in ICONS ? category : 'parking')
export const badgeId = (category: string, group: string, dim = false, step = 0) => `badge-${iconCategory(category)}${dim ? '-dim' : ''}-${group}-${step}`

/** Every marker image is drawn at twice its size on screen and added with pixelRatio 2 (one image pixel is half a screen pixel), and every size has its own image, so the map never shrinks an image by a fraction: that is what made the outlines look crackled. */
const PR = 2
type AddImage = (id: string, data: ImageData, options?: { pixelRatio: number }) => void
const put = (map: { addImage: AddImage }, id: string, data: ImageData) => map.addImage(id, data, { pixelRatio: PR })

/** Outline outside a square marker, as a share of its size (7.5 %, Figma Map Pin 2026-10-26: 2.4 px around 32 px). */
const OUTLINE = 4.2 / 64

/** The far-zoom marker: a plain circle (it was a square until 2026-11-01) in the status color with an outline (a 1/8 border), one image per size (PLAIN_PX), status and a toned-down version. */
export const dotId = (group: string, dim = false, step = 0) => `dot${dim ? '-dim' : ''}-${group}-${step}`
export function addDots(map: { addImage: AddImage }) {
  const outline = token('--map-dot-outline')
  const land = token('--map-background')
  PLAIN_PX.forEach((size, step) => {
    const side = size * PR
    const b = (size / 8) * PR
    for (const group of Object.keys(GROUPS) as Group[]) {
      for (const dim of [false, true]) {
        const c = document.createElement('canvas')
        c.width = c.height = side
        const g = c.getContext('2d')!
        g.fillStyle = outline
        g.beginPath()
        g.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = dim ? mix(token(GROUPS[group].token), land, KEEP) : token(GROUPS[group].token)
        g.beginPath()
        g.arc(side / 2, side / 2, side / 2 - b, 0, Math.PI * 2)
        g.fill()
        put(map, dotId(group, dim, step), g.getImageData(0, 0, side, side))
      }
    }
  })
}

/** The ring around the selected incident (owner, 2026-10-30): an empty circle outline (a square until 2026-11-01), 2 px on screen, 10 px bigger than the marker; one image per marker size. */
export const selectedRingId = (step: number) => `selected-ring-${step}`
export function addSelectedRing(map: { addImage: AddImage }) {
  BADGE_STEPS.forEach((st, step) => {
    const side = (st.square + RING_EXTRA) * PR
    const lw = 2 * PR
    const c = document.createElement('canvas')
    c.width = c.height = side
    const g = c.getContext('2d')!
    g.lineWidth = lw
    g.strokeStyle = token('--map-selected-ring')
    g.beginPath()
    g.arc(side / 2, side / 2, (side - lw) / 2, 0, Math.PI * 2)
    g.stroke()
    put(map, selectedRingId(step), g.getImageData(0, 0, side, side))
  })
}

async function badge(Icon: (typeof ICONS)[keyof typeof ICONS], fill: string, ink: string, outline: string, square: number, iconPx: number) {
  const icon = await drawIcon(Icon, ink, iconPx * PR)
  const side = square * PR
  const b = square * OUTLINE * PR
  const c = document.createElement('canvas')
  c.width = c.height = side
  const g = c.getContext('2d')!
  g.beginPath() // the circle (it was a square until 2026-11-01); the outline sits outside it, so the whole marker fits in the image
  g.arc(side / 2, side / 2, side / 2 - b, 0, Math.PI * 2)
  // Outside outline: stroke twice as wide, then paint the fill over its inner half.
  g.lineWidth = b * 2
  g.strokeStyle = outline
  g.stroke()
  g.fillStyle = fill
  g.fill()
  g.drawImage(icon, (side - iconPx * PR) / 2, (side - iconPx * PR) / 2, iconPx * PR, iconPx * PR)
  return g.getImageData(0, 0, side, side)
}

/** One incident marker (the pin with the category's icon) as a canvas, for the 3D layer's floating pins (owner, 2026-11-15): 30 px at screen size, drawn at 2x. */
export async function pinCanvas(category: string, group: Group) {
  const Icon = ICONS[iconCategory(category) as keyof typeof ICONS]
  const ink = token(markerInk(iconCategory(category), group))
  const data = await badge(Icon, token(GROUPS[group].token), ink, token('--map-dot-outline'), 30, 16)
  const c = document.createElement('canvas')
  c.width = data.width
  c.height = data.height
  c.getContext('2d')!.putImageData(data, 0, 0)
  return c
}

/** A place's marker above its stem (owner, 2026-11-20): a 30 px square with 2 px rounded corners (owner, 2026-11-20) in one dark neutral with a light icon inside (owner, 2026-11-20: inverted from a light square with a dark icon); no outline ring and no glow, unlike an incident's pin. Drawn at 2x. */
export async function placePinCanvas(Icon: typeof Car, fill: string, ink: string, name = '') {
  const side = 30 * PR
  const icon = await drawIcon(Icon, ink, 16 * PR)
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  // The name sits above the square (owner, 2026-11-28; under the point it hid behind the block), halo in the square's color.
  const font = `500 ${11 * PR}px ${getComputedStyle(document.body).fontFamily}`
  g.font = font
  const lines = name ? wrapWords(name, (line) => g.measureText(line).width <= 96 * PR) : []
  const top = lines.length ? (lines.length * 14 + 4) * PR : 0
  c.width = Math.ceil(Math.max(side, ...lines.map((l) => g.measureText(l).width + 4 * PR))) // resizing clears the context's settings
  c.height = side + top
  Object.assign(g, { font, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: 3 * PR, strokeStyle: fill, fillStyle: ink })
  lines.forEach((line, i) => {
    const y = (i * 14 + 7) * PR
    g.strokeText(line, c.width / 2, y)
    g.fillText(line, c.width / 2, y)
  })
  g.fillStyle = fill
  g.beginPath()
  g.roundRect((c.width - side) / 2, top, side, side, 2 * PR)
  g.fill()
  g.drawImage(icon, (c.width - 16 * PR) / 2, top + (side - 16 * PR) / 2, 16 * PR, 16 * PR)
  c.dataset.w = String(c.width / PR)
  c.dataset.h = String(c.height / PR)
  return c
}

/** A connector's distance ("7 m") as a picture, for the 3D layer: caption-medium in `ink` on a `fill` box with 4 px corners (the DOM label it replaced, owner 2026-11-30). */
export function distanceCanvas(text: string, fill: string, ink: string) {
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!
  const font = `500 ${12 * PR}px ${getComputedStyle(document.body).fontFamily}`
  g.font = font
  c.width = Math.ceil(g.measureText(text).width + 12 * PR) // resizing clears the context's settings
  c.height = 21 * PR
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(0, 0, c.width, c.height, 4 * PR)
  g.fill()
  Object.assign(g, { font, textAlign: 'center', textBaseline: 'middle', fillStyle: ink })
  g.fillText(text, c.width / 2, c.height / 2)
  c.dataset.w = String(c.width / PR)
  c.dataset.h = String(c.height / PR)
  return c
}

/** Adds every badge to the map. The icon's color goes by category and status (`markerInk`). */
export async function addBadges(map: { addImage: AddImage }) {
  const outline = token('--map-dot-outline')
  await Promise.all(
    Object.entries(ICONS).flatMap(([category, Icon]) =>
      (Object.keys(GROUPS) as Group[]).flatMap((group) => {
        const ink = token(markerInk(category, group))
        const fill = token(GROUPS[group].token)
        const land = token('--map-background')
        // The same marker toned down toward the land color: it keeps its hue, so the status is still readable.
        return BADGE_STEPS.flatMap((st, step) =>
          [false, true].map(async (dim) => put(map, badgeId(category, group, dim, step), await badge(Icon, dim ? mix(fill, land, KEEP) : fill, dim ? mix(ink, land, KEEP) : ink, outline, st.square, st.icon))),
        )
      }),
    ),
  )
}

/** Recurrence marker (decision 0030; the owner's option F, 2026-11-01): a neutral-900 circle (neutral-700 until 2026-11-07) with a 1 px outline in the problem's status color (softened by 2 px of blur), the category icon in neutral-100 inside, and on its upper right a warning triangle in the status color with a 4 px neutral-900 outline. The sizes are in PROBLEM_FAR (markerSizes.ts), set at the farthest zoom and scaled in proportion for each image size (PROBLEM_CIRCLE_PX). The occurrence count is not drawn here: it shows in the card you get by hovering the problem. One image per category, status and size, each centered on the circle so the layer needs no offset. */
/** The Active parking marker with its circle (owner's test, 2026-11-13): shown while the pointer is over it and while its recurrence is open. */
export const problemCircledId = (px: number) => `problem-parking-active-circle-${px}`
/** A parking recurrence is two images on two layers (owner's try, 2026-11-15): the car, which lies on the map and turns and tilts with it, and the warning triangle, which stays upright beside it (the car image has no triangle, the badge image has only the triangle; both share one canvas size so they line up). Dumping keeps one image. */
export const problemBadgeId = (status: string, px: number, dim = false) => `problem-badge-parking${dim ? '-dim' : ''}-${status}-${px}`
export const problemMarkerId = (category: string, status: string, px: number, dim = false) => `problem-${iconCategory(category)}${dim ? '-dim' : ''}-${status}-${px}`

async function drawIcon(Icon: typeof Car, color: string, size: number) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderToStaticMarkup(createElement(Icon, { color, width: size, height: size, weight: 'fill' })))}`
  await img.decode()
  return img
}

/** The car seen from the front, the icon of an Active parking recurrence (owner's Figma, 2026-11-13: Recurrence Marker, category=parking, status=active; a 25 x 44 vector in `brand-primary` with a 2.375 px `neutral-900` outline and NO circle behind it (Figma 2026-11-13, all three sizes), 44 px tall at the 57 px size and 28 px at the 38 px one, so 0.75 of the circle size; the warning triangle stays where it was). The other statuses and the dumping markers keep the Phosphor icons. */
const CAR_FRONT = new Path2D('M9.6795 0.00997353L4.17277 1.69218L2.70666 4.51004L2.68073 13.3453C0.793731 13.7522 -0.289397 13.9065 0.0676559 15.219L2.68073 14.6458L2.59097 40.9335L4.38953 43.637C9.19545 44.121 15.1118 44.121 19.9051 43.637L21.7036 40.9335L21.6265 14.6458L24.189 15.219C24.5461 13.9184 23.4743 13.7522 21.6265 13.3573L21.6006 4.51004L20.1344 1.69218L14.6277 0.00997353C14.4741 -0.00332451 9.8331 -0.00332451 9.6795 0.00997353ZM18.0819 39.226L17.7501 33.4892C13.0718 33.4892 11.2746 33.4892 6.55712 33.4892L6.22533 39.226C11.389 39.226 12.9182 39.226 18.0819 39.226ZM18.8465 19.5156L20.2488 15.1937C17.7634 14.1232 16.3232 13.2429 13.5054 13.3958C10.4834 13.3958 13.8245 13.3958 10.8019 13.3958C7.98466 13.2429 6.53118 14.1232 4.05708 15.1937L5.45936 19.5156C8.0352 18.3041 16.2594 18.2922 18.8465 19.5156ZM20.4157 17.6672L19.3439 20.4212L19.064 32.1115L19.931 31.8562L20.4403 30.0463L20.4157 17.6672ZM3.89218 17.6672L4.95071 20.4212L5.23063 32.1115L4.37623 31.8562L3.86691 30.0463L3.89218 17.6672Z')

/** Phosphor's Warning (fill) in two parts: the triangle and the exclamation mark (cut out of it). */
const TRI_BODY = new Path2D('M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09Z')
const TRI_MARK = new Path2D('M120,104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,88a12,12,0,1,1,12-12A12,12,0,0,1,128,192Z')

/** `dim` is the toned-down image (owner, 2026-11-09), drawn while another recurrence is open: every color mixed toward the land color at KEEP, opaque, like the incidents' dim images (opacity would let the map show through). */
async function problemMarker(Icon: (typeof ICONS)[keyof typeof ICONS], category: string, status: string, size: number, dim = false, circled = false, part: 'all' | 'body' | 'badge' = 'all') {
  const land = token('--map-background')
  const tone = (color: string) => (dim ? mix(color, land, KEEP) : color)
  const carFront = category === 'parking' // every status (owner's Figma, 2026-11-15; it was Active only)
  const { circle, iconPx, badgeD, alertOutline } = problemSizes(size, carFront)
  const statusColor = tone(token(PROBLEM_STATUS[status as keyof typeof PROBLEM_STATUS].token))
  const outlineColor = tone(token(PROBLEM_STATUS[status as keyof typeof PROBLEM_STATUS].outline)) // the 600 step (owner, 2026-11-07); the triangle keeps the 300 step
  const tri = triangleOffset(size, carFront) // the triangle's center from the circle's center (an Active parking recurrence has it at the right, owner's Figma 2026-11-13)
  const ringD = circled ? Math.floor(circle * 1.125) : circle // the hover circle is 1.5 times the car: 42, 56 and 64 px for the 28, 38 and 44 px cars (owner's Figma, 2026-11-13); the triangle stays where it is
  const half = Math.ceil(Math.max(ringD / 2 + PROBLEM_FAR.outline + PROBLEM_FAR.outlineBlur, Math.max(Math.abs(tri.x), Math.abs(tri.y)) + badgeD / 2 + alertOutline)) + 1 // screen px from the circle's center to the image edge, on every side
  const side = half * 2 * PR
  const icon = carFront ? null : await drawIcon(Icon, tone(token('--neutral-100')), iconPx * PR)
  const c = document.createElement('canvas')
  c.width = c.height = side
  const g = c.getContext('2d')!
  const mid = side / 2
  if (part !== 'badge' && (!carFront || circled)) {
    g.beginPath() // the circle, with its outline outside it: stroke twice as wide (with a soft edge), then paint the fill over the inner half
    g.arc(mid, mid, (ringD / 2) * PR, 0, Math.PI * 2)
    g.lineWidth = PROBLEM_FAR.outline * PR * 2
    g.strokeStyle = outlineColor
    g.shadowColor = outlineColor
    g.shadowBlur = PROBLEM_FAR.outlineBlur * PR
    g.stroke()
    g.shadowBlur = 0
    g.fillStyle = tone(token('--neutral-900')) // the disc (owner, 2026-11-07; it was neutral-700)
    g.fill()
  }
  if (part === 'badge') {
    // the triangle only: the car is on the other layer
  } else if (icon) g.drawImage(icon, mid - (iconPx * PR) / 2, mid - (iconPx * PR) / 2, iconPx * PR, iconPx * PR)
  else {
    const h = carHeight(size) * PR // the car's height (28 to 44 px by zoom), upright (owner's Figma, 2026-11-15; it was turned 35 degrees)
    g.save()
    g.translate(mid, mid)
    g.translate(-(h * 24.26) / 44 / 2, -h / 2)
    g.scale(h / 44, h / 44)
    g.lineJoin = 'miter' // Figma: Miter joins
    g.lineWidth = (2 * 2 * PR * 44) / h // a 2 px neutral-900 outline outside the car: stroke twice as wide, then the fill covers the inner half
    g.strokeStyle = tone(token('--neutral-900'))
    g.stroke(CAR_FRONT)
    g.fillStyle = tone(token('--brand-primary'))
    g.fill(CAR_FRONT, 'evenodd')
    g.restore()
  }
  if (part !== 'body') {
    // the warning triangle: ...and a little higher, so it overlaps the circle less vertically
    g.save()
    g.translate(mid + tri.x * PR - (badgeD * PR) / 2, mid + tri.y * PR - (badgeD * PR) / 2)
    g.scale((badgeD * PR) / 256, (badgeD * PR) / 256)
    g.lineJoin = 'round'
    g.lineWidth = (2 * alertOutline * 256) / badgeD
    g.strokeStyle = tone(token('--neutral-900'))
    g.stroke(TRI_BODY) // outline outside: stroke twice as wide, then the fill covers the inner half
    g.fillStyle = statusColor
    g.fill(TRI_BODY)
    g.fillStyle = tone(token('--neutral-900'))
    g.fill(TRI_MARK)
    g.restore()
  }
  return g.getImageData(0, 0, side, side)
}

/** The warning triangle alone, centered on a square canvas (owner's 3D try, 2026-11-15: it floats above the 3D car as a sprite): the triangle fills 0.744 of the width (95 of 128 px) and its neutral-900 outline 8 px around it. `dim` is the toned-down version. */
export const BADGE_FILL = 0.744
export function badgeCanvas(status: string, dim = false, px = 128) {
  const land = token('--map-background')
  const tone = (color: string) => (dim ? mix(color, land, KEEP) : color)
  const c = document.createElement('canvas')
  c.width = c.height = px
  const g = c.getContext('2d')!
  const k = (0.875 * px) / 256
  g.translate(px / 2 - 128 * k, px / 2 - 128 * k)
  g.scale(k, k)
  g.lineJoin = 'round'
  g.lineWidth = (2 * 8 * (px / 128)) / k
  g.strokeStyle = tone(token('--neutral-900'))
  g.stroke(TRI_BODY)
  g.fillStyle = tone(token(PROBLEM_STATUS[status as keyof typeof PROBLEM_STATUS].token))
  g.fill(TRI_BODY)
  g.fillStyle = tone(token('--neutral-900'))
  g.fill(TRI_MARK)
  return c
}

export async function addProblemMarkers(map: { addImage: AddImage }) {
  await Promise.all(PROBLEM_CIRCLE_PX.map(async (px) => put(map, problemCircledId(px), await problemMarker(ICONS.parking, 'parking', 'active', px, false, true, 'body'))))
  await Promise.all(
    Object.entries(ICONS).flatMap(([category, Icon]) =>
      Object.keys(PROBLEM_STATUS).flatMap((status) =>
        PROBLEM_CIRCLE_PX.flatMap((px) =>
          [false, true].flatMap((dim) => {
            const parking = category === 'parking'
            const body = async () => put(map, problemMarkerId(category, status, px, dim), await problemMarker(Icon, category, status, px, dim, false, parking ? 'body' : 'all'))
            const badge = async () => put(map, problemBadgeId(status, px, dim), await problemMarker(Icon, category, status, px, dim, false, 'badge'))
            return parking ? [body(), badge()] : [body()]
          }),
        ),
      ),
    ),
  )
}
