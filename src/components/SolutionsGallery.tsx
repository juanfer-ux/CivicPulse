import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Info, Sparkle } from '@phosphor-icons/react'
import { Pick } from '@/components/ConnectorGallery'
import { SolutionCard, type Tone } from '@/components/SolutionCard'
import { Alert } from '@/components/ui/alert'
import { addProblemMarkers, problemCircledId } from '@/lib/markerIcons'
import { LOOKS, SolutionOverlay, type Look, type Motion } from '@/components/SolutionOverlay'
import { AI_NOTE, IDS, REPORTS, SPOT, type SolutionId } from '@/lib/solutions'
import { token } from '@/lib/tokens'

/** Dev-only gallery at /#solutions (owner, 2026-11-29): how each of the three draft solutions is drawn on Calle 12B. A real map with made-up reports; nothing here changes the app. */
maplibregl.setWorkerUrl(workerUrl)
const STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
const NAMES = ['Efficacy', 'Potential efficacy', 'Potential impact', 'Viability', 'Evidence match', 'Solution strength', 'Estimated fit']
const zoomOf = (id: SolutionId | 0) => (id === 3 ? 18.1 : 18.7) // the third needs the car parks in view

// ponytail: the app's basemap recolor (IncidentMap), shortened; move it to lib/ if the app needs this map too.
function recolor(map: maplibregl.Map) {
  for (const id of ['background', 'landcover', 'landuse', 'landuse_residential', 'park_national_park', 'park_nature_reserve']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none')
  const roads: Record<string, string> = { 'rgba(65, 71, 88, 1)': token('--map-roads'), 'rgba(83, 86, 102, 1)': token('--map-main-roads') }
  for (const l of map.getStyle().layers) {
    const c = l.type === 'line' ? map.getPaintProperty(l.id, 'line-color') : null
    if (typeof c === 'string' && roads[c]) map.setPaintProperty(l.id, 'line-color', roads[c])
  }
}

/** The street with one option drawn on it (`id` 0: only today's problem). */
// eslint-disable-next-line react-refresh/only-export-components
export function SolutionMap({ id, look, motion, labels, both, problem = true, run, closer = 0, className }: { id: SolutionId | 0; look?: Look; motion?: Motion; labels?: boolean; both?: boolean; problem?: boolean; run?: number; closer?: number; className: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)

  useEffect(() => {
    const made = new maplibregl.Map({ container: box.current!, style: STYLE, center: SPOT, zoom: zoomOf(0), pitch: 50, bearing: 20, attributionControl: { compact: true } })
    made.on('load', async () => {
      await addProblemMarkers(made)
      recolor(made)
      made.addSource('reports', { type: 'geojson', data: { type: 'MultiPoint', coordinates: REPORTS } })
      made.addSource('spot', { type: 'geojson', data: { type: 'Point', coordinates: SPOT } })
      made.addLayer({ id: 'reports', type: 'circle', source: 'reports', paint: { 'circle-radius': 3, 'circle-color': token('--neutral-300'), 'circle-pitch-alignment': 'map' } })
      made.addLayer({ id: 'spot', type: 'symbol', source: 'spot', layout: { 'icon-image': problemCircledId(28), 'icon-allow-overlap': true } })
      setMap(made)
    })
    return () => {
      made.remove()
      setMap(null)
    }
  }, [])

  // Back to the street's center at the zoom this drawing needs (`closer` for a bigger map).
  useEffect(() => {
    map?.easeTo({ center: SPOT, zoom: zoomOf(id) + closer, duration: 600 })
  }, [map, id, closer])

  useEffect(() => {
    for (const layer of ['reports', 'spot']) map?.setLayoutProperty(layer, 'visibility', problem ? 'visible' : 'none')
  }, [map, problem])

  return (
    // The map's own element keeps one class: React rewriting it would drop the classes MapLibre adds.
    <div className={`overflow-hidden bg-(--map-background) ${className}`}>
      <div ref={box} className="size-full" />
      {map && id !== 0 && <SolutionOverlay map={map} id={id} look={look} motion={motion} labels={labels} both={both} run={run} />}
    </div>
  )
}

export function SolutionsGallery() {
  const [view, setView] = useState<0 | SolutionId>(0)
  const [look, setLook] = useState<Look>('neutral')
  const [motion, setMotion] = useState<Motion>('flow')
  const [labels, setLabels] = useState(true)
  const [both, setBoth] = useState(false)
  const [problem, setProblem] = useState(true)
  const [run, setRun] = useState(0)
  const [tone, setTone] = useState<Tone>('bands')
  const [name, setName] = useState('Efficacy')
  const [note, setNote] = useState<'alert' | 'line'>('alert')
  return (
    <main className="h-screen overflow-auto bg-(--neutral-900) p-8 text-(--neutral-100)">
      <h1 className="text-heading">Three solutions on Calle 12B</h1>
      <p className="mt-2 max-w-3xl text-body-sm text-(--neutral-200)">Your picks are on: soft neutral, appears then flows, three color bands, “Efficacy” and the alert note. The street is real, the reports are made up, and the solutions are a draft. Nothing here changes the app.</p>
      <div className="mt-6 flex flex-wrap gap-6">
        <Pick label="View" options={[[0, 'All three'], [1, 'Solution 1'], [2, 'Solution 2'], [3, 'Solution 3']]} value={view} onChange={setView} />
        <Pick label="Color" options={Object.entries(LOOKS).map(([k, v]) => [k as Look, v.name])} value={look} onChange={setLook} />
        <Pick label="Motion" options={[['order', 'Appears in order'], ['flow', 'Appears, then flows'], ['still', 'Still']]} value={motion} onChange={(v) => (setMotion(v), setRun((n) => n + 1))} />
        <Pick label="Labels" options={[[1, 'Show'], [0, 'Hide']]} value={labels ? 1 : 0} onChange={(v) => setLabels(!!v)} />
        <Pick label="Posts" options={[[0, 'One side'], [1, 'Both sides']]} value={both ? 1 : 0} onChange={(v) => setBoth(!!v)} />
        <Pick label="Today’s problem" options={[[1, 'Show'], [0, 'Hide']]} value={problem ? 1 : 0} onChange={(v) => setProblem(!!v)} />
        <Pick label="Segment colors" options={[['gradual', 'Gradual'], ['bands', 'Three bands'], ['score', 'One color by score']]} value={tone} onChange={setTone} />
        <Pick label="Name" options={NAMES.map((n) => [n, n])} value={name} onChange={setName} />
        <Pick label="AI note" options={[['alert', 'Alert'], ['line', 'Info line']]} value={note} onChange={setNote} />
        <button type="button" onClick={() => setRun((n) => n + 1)} className="cursor-pointer self-end rounded-md border border-(--neutral-500) px-3 py-1.5 text-body-sm outline-none hover:bg-(--neutral-800) focus-visible:ring-2 focus-visible:ring-ring">Replay</button>
      </div>
      {/* One note for the three options, read before their numbers (owner, 2026-11-29). */}
      <div className="mt-6 max-w-(--agent-content-w)">
        {note === 'alert' ? (
          <Alert className="border-0 bg-(--neutral-800)/60 [--alert-icon:var(--cobalt-200)]" icon={<Sparkle weight="fill" className="size-5" aria-hidden />} title="AI estimates, not confirmed">{AI_NOTE}</Alert>
        ) : (
          <p className="flex items-start gap-2 text-body-sm text-(--neutral-300)"><Info weight="fill" className="mt-0.5 size-4 shrink-0" aria-hidden />AI estimates, not confirmed. {AI_NOTE}</p>
        )}
      </div>
      <div className={`mt-6 grid gap-6 ${view ? 'grid-cols-1' : 'lg:grid-cols-3'}`}>
        {IDS.filter((id) => !view || id === view).map((id) => (
          <div key={id} className="flex min-w-0 flex-col gap-3">
            <SolutionMap id={id} look={look} motion={motion} labels={labels} both={both} problem={problem} run={run} closer={view ? 0.7 : 0} className={`w-full rounded-lg ${view ? 'h-[760px]' : 'h-[440px]'}`} />
            <SolutionCard id={id} tone={tone} name={name} />
          </div>
        ))}
      </div>
    </main>
  )
}
