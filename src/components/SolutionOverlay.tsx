import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import { Barricade, LetterCircleP, PoliceCar, Prohibit } from '@phosphor-icons/react'
import { DASH_FRAMES, DASH_FRAME_MS } from '@/lib/connectors'
import { between, disc, drawing, lengthM, type Pin, type Pt, type SolutionId } from '@/lib/solutions'
import { token } from '@/lib/tokens'

const ICONS = { 'no-parking': Prohibit, posts: Barricade, patrol: PoliceCar, 'car-park': LetterCircleP }
// eslint-disable-next-line react-refresh/only-export-components
export const LOOKS = {
  neutral: { name: 'Soft neutral', kerb: '--neutral-200', post: '--neutral-200', link: '--neutral-200', fill: '--neutral-900', ink: '--neutral-100' },
  cobalt: { name: 'Cobalt = proposed', kerb: '--cobalt-200', post: '--cobalt-200', link: '--cobalt-200', fill: '--cobalt-400', ink: '--neutral-100' },
  street: { name: 'Street colors', kerb: '--yellow-300', post: '--neutral-100', link: '--cobalt-200', fill: '--neutral-900', ink: '--neutral-100' },
}
export type Look = keyof typeof LOOKS
export type Motion = 'order' | 'flow' | 'still'
const DRAW_MS = 1400
const SOURCES = ['sx-lane', 'sx-kerbs', 'sx-links', 'sx-posts']
const LAYERS = ['sx-lane', 'sx-links-glow', 'sx-links', 'sx-kerbs-glow', 'sx-kerbs', 'sx-posts']

const lines = (paths: Pt[][]) => ({ type: 'FeatureCollection' as const, features: paths.map((coordinates) => ({ type: 'Feature' as const, geometry: { type: 'LineString' as const, coordinates }, properties: {} })) })
const polygons = (rings: Pt[][]) => ({ type: 'FeatureCollection' as const, features: rings.map((r) => ({ type: 'Feature' as const, geometry: { type: 'Polygon' as const, coordinates: [r] }, properties: {} })) })

/** Adds the drawing's own layers, under every text and under the markers drawn above the text. */
function addLayers(map: maplibregl.Map) {
  for (const source of SOURCES) map.addSource(source, { type: 'geojson', data: lines([]) })
  const under = map.getStyle().layers.find((l) => l.type === 'symbol')?.id
  const add = (layer: maplibregl.LayerSpecification) => map.addLayer(layer, under)
  add({ id: 'sx-lane', type: 'line', source: 'sx-lane', paint: { 'line-color': token('--neutral-300'), 'line-width': 2, 'line-dasharray': DASH_FRAMES[0] } })
  add({ id: 'sx-links-glow', type: 'line', source: 'sx-links', paint: { 'line-width': 9, 'line-blur': 7, 'line-opacity': 0.22 } })
  add({ id: 'sx-links', type: 'line', source: 'sx-links', paint: { 'line-width': 3, 'line-dasharray': DASH_FRAMES[0] } })
  add({ id: 'sx-kerbs-glow', type: 'line', source: 'sx-kerbs', paint: { 'line-width': 12, 'line-blur': 9, 'line-opacity': 0.25 } })
  add({ id: 'sx-kerbs', type: 'line', source: 'sx-kerbs', paint: { 'line-width': 4 } })
  add({ id: 'sx-posts', type: 'fill-extrusion', source: 'sx-posts', paint: { 'fill-extrusion-height': 2, 'fill-extrusion-opacity': 1 } })
}

/** One option drawn on a loaded map (owner, 2026-11-29: soft neutral, appears then flows): lines and posts as map layers, markers as pins. Unmounting takes it all off. Used by the app's map and the /#solutions galleries. */
export function SolutionOverlay({ map, id, look = 'neutral', motion = 'flow', labels = true, both = false, run = 0 }: { map: maplibregl.Map; id: SolutionId; look?: Look; motion?: Motion; labels?: boolean; both?: boolean; run?: number }) {
  const [pins, setPins] = useState<{ el: HTMLElement; pin: Pin }[]>([])
  useEffect(() => {
    addLayers(map)
    const d = drawing(id, both)
    const c = LOOKS[look]
    for (const [layer, color] of [['sx-kerbs', c.kerb], ['sx-kerbs-glow', c.kerb], ['sx-links', c.link], ['sx-links-glow', c.link]]) map.setPaintProperty(layer, 'line-color', token(color))
    map.setPaintProperty('sx-posts', 'fill-extrusion-color', token(c.post))
    const set = (source: string, data: Parameters<maplibregl.GeoJSONSource['setData']>[0]) => (map.getSource(source) as maplibregl.GeoJSONSource).setData(data)
    const draw = (t: number) => {
      const grow = (p: Pt[]) => between(p, 0, lengthM(p) * t)
      set('sx-lane', lines([d.lane]))
      set('sx-kerbs', lines(t ? d.kerbs.map(grow) : []))
      set('sx-links', lines(t ? d.links.map(grow) : []))
      set('sx-posts', polygons(d.posts.slice(0, Math.round(d.posts.length * t)).map((p) => disc(p, 0.5))))
    }
    const still = motion === 'still' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let timer = 0
    if (still) draw(1)
    else {
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - start) / DRAW_MS))
        draw(t)
        if (t < 1) raf = requestAnimationFrame(step)
      }
      step(start)
      let frame = 0
      if (motion === 'flow')
        timer = window.setInterval(() => {
          frame = (frame + 1) % DASH_FRAMES.length
          for (const layer of ['sx-lane', 'sx-links']) map.setPaintProperty(layer, 'line-dasharray', DASH_FRAMES[frame])
        }, DASH_FRAME_MS)
    }
    const made = d.pins.map((pin) => {
      const el = document.createElement('div')
      return { el, pin, marker: new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(pin.at).addTo(map) }
    })
    setPins(made)
    return () => {
      cancelAnimationFrame(raf)
      window.clearInterval(timer)
      made.forEach((m) => m.marker.remove())
      if (!map.style) return // the whole map is already gone
      for (const layer of LAYERS) if (map.getLayer(layer)) map.removeLayer(layer)
      for (const source of SOURCES) if (map.getSource(source)) map.removeSource(source)
    }
  }, [map, id, look, motion, both, run])

  const c = LOOKS[look]
  return pins.map(({ el, pin }, i) => {
    const Icon = ICONS[pin.icon]
    return createPortal(
      <div key={`${id}-${run}-${motion}`} className={`pointer-events-none flex flex-col items-center ${motion === 'still' ? '' : 'sx-pop'}`} style={{ animationDelay: `${0.4 + i * 0.25}s` }}>
        {labels && pin.label && <span className="mb-1 rounded-sm bg-(--black) px-1.5 py-0.5 text-caption-medium whitespace-nowrap text-(--neutral-100)">{pin.label}</span>}
        <span className="grid size-[30px] place-items-center rounded-[2px]" style={{ background: `var(${pin.icon === 'car-park' ? '--blue-700' : c.fill})` }}> {/* a car park's square is `blue-700` in every look (owner, 2026-11-30) */}<Icon weight="fill" size={16} color={`var(${c.ink})`} /></span>
        <span className={`w-px bg-(--neutral-200) opacity-60 ${pin.icon === 'patrol' ? 'h-14' : 'h-4'}`} />
      </div>,
      el,
      `${i}`,
    )
  })
}
