/** The numbers behind the two default modules. Pure, so tests can import it. */
import { dayOf, type Series } from '@/lib/overviewChart'

/** How long each action held, newest first: the days until the first report that followed it. With no report: until the next action, or until today. */
export function heldAfter({ reports, actions }: Series, today: string) {
  const sorted = [...actions].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  return sorted.map((a, i) => {
    const next = sorted[i + 1]?.at
    const back = reports.filter((r) => Date.parse(r) > Date.parse(a.at) && (!next || Date.parse(r) <= Date.parse(next))).sort()[0]
    return { ...a, back: !!back, days: dayOf(back ?? next ?? today) - dayOf(a.at) }
  }).reverse()
}

type Point = { lat: number; lng: number }
/** Metres between two points, flat-earth: good to a metre or so across a city. */
export const metres = (a: Point, b: Point) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * 111_320
/** The other recurrences closest to a spot. */
export const nearest = <T extends Point & { id: string }>(here: Point & { id: string }, all: T[], n = 4) => all.filter((p) => p.id !== here.id).map((p) => ({ ...p, away: metres(here, p) })).sort((a, b) => a.away - b.away).slice(0, n)
