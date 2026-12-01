/** Experiment (owner, 2026-11-20, `?places=1`): the places OpenStreetMap lists around an open recurrence, drawn as marks and listed in a card, nearest first. The places are looked up once by scripts/places-seed.ts (Overpass) and stored in Supabase (`recurrence_places`); `placesDb.ts` reads them. */
export type PlaceKind = 'shop' | 'food' | 'education' | 'bus' | 'other'
export type Place = { id: string; lat: number; lng: number; kind: PlaceKind; name: string; label: string; dist: number }
export const RADIUS_M = 100 // how far we keep places (owner, 2026-11-20: 60 m was too thin, 150 m put places outside the ring); the SQL seed uses the same 100
export const RING_M = 60 // the recurrence ring's real radius: only the places inside it are drawn on the map (owner, 2026-11-20: boxes outside the circle looked wrong); the card still lists up to RADIUS_M
export const NEAR_M = 20 // everything inside this is listed first; the rest sits behind "View more"

export const kindOf = (tags: Record<string, string>): PlaceKind | null => {
  if (tags.highway === 'bus_stop') return 'bus'
  if (['school', 'kindergarten', 'college', 'university'].includes(tags.amenity)) return 'education'
  if (['restaurant', 'cafe', 'fast_food', 'bar', 'pub'].includes(tags.amenity)) return 'food'
  if (tags.shop) return 'shop'
  return tags.amenity || tags.office || tags.tourism || tags.leisure || tags.healthcare ? 'other' : null
}
/** What a place is, in words: its OSM value ("pharmacy", "bus_stop") with the underscores out. */
export const labelOf = (tags: Record<string, string>) => (tags.highway === 'bus_stop' ? 'bus stop' : (tags.amenity || tags.shop || tags.office || tags.tourism || tags.leisure || tags.healthcare || '').replace(/_/g, ' '))

/** OSM's own words for the things we show, in plain words (owner, 2026-11-20: "track" meant a running track and nobody could tell). Anything not listed shows its OSM value with a capital. */
const NICE: Record<string, string> = {
  track: 'Running or racing track', pitch: 'Sports pitch', parking: 'Car park', 'parking space': 'Parking space', doctors: 'Doctor’s office', clinic: 'Clinic', hospital: 'Hospital',
  pharmacy: 'Pharmacy', bank: 'Bank', atm: 'ATM', fuel: 'Fuel station', 'place of worship': 'Place of worship', school: 'School', kindergarten: 'Kindergarten', college: 'College',
  university: 'University', restaurant: 'Restaurant', cafe: 'Café', 'fast food': 'Fast food', bar: 'Bar', pub: 'Pub', 'bus stop': 'Bus stop', 'waste basket': 'Waste bin',
  'waste disposal': 'Waste disposal', 'recycling': 'Recycling point', police: 'Police', 'fire station': 'Fire station', 'travel agency': 'Travel agency', 'fitness station': 'Outdoor gym',
}
/** Words packed into lines that `fits` accepts; a word too long for a line gets its own. */
export const wrapWords = (text: string, fits: (line: string) => boolean) =>
  text.split(' ').reduce<string[]>((lines, word) => {
    const joined = `${lines.at(-1)} ${word}`
    return lines.length && fits(joined) ? [...lines.slice(0, -1), joined] : [...lines, word]
  }, [])

export const niceLabel = (label: string) => NICE[label] ?? (label ? label[0].toUpperCase() + label.slice(1) : 'Place')

/** Places that rarely matter to an operator (sports grounds, parks, benches): they go after everything else (owner, 2026-11-20), still nearest first among themselves. */
const LOW = new Set(['track', 'pitch', 'park', 'playground', 'garden', 'fitness station', 'picnic table', 'bench', 'dog park', 'swimming pool', 'common'])
export const orderPlaces = (list: Place[]) => [...list].sort((a, b) => Number(LOW.has(a.label)) - Number(LOW.has(b.label)) || a.dist - b.dist)

/** How many of the ordered list show at once: everything within NEAR_M that is not low-value, whatever it is; when nothing is that close, the nearest FALLBACK_N (owner, 2026-11-20). */
const FALLBACK_N = 5
export const shownCount = (ordered: Place[]) => ordered.filter((p) => p.dist <= NEAR_M && !LOW.has(p.label)).length || Math.min(FALLBACK_N, ordered.length)

/** A kind of place that could help explain why a recurrence keeps coming back (docs/ai-agent.md, the cause question). The reason is a fixed sentence, always "may" or "worth checking": nothing is claimed about a particular business. `busy` (hours of the day, from and to) and `when` are general busy hours, used to compare with the report times; the places' own opening hours are not stored. */
export type CauseGroup = { title: string; reason: string; labels?: string[]; kind?: PlaceKind; busy?: [number, number][]; when?: string }
/** Order matters: a place belongs to the first group that takes it (a pub is food too). */
const CAUSES: Record<string, CauseGroup[]> = {
  parking: [
    { title: 'Bars and pubs', labels: ['bar', 'pub'], reason: 'They may add demand for parking in the evening and at night.', busy: [[18, 3]], when: '6 PM to 3 AM' },
    { title: 'Restaurants and fast food', kind: 'food', reason: 'Drivers may stop briefly at the kerb to eat or pick up orders.', busy: [[12, 15], [18, 22]], when: 'noon to 3 PM and 6 to 10 PM' },
    { title: 'Car parks', labels: ['parking', 'parking space'], reason: 'Worth checking if they fill up or are hard to enter, leaving drivers to stop outside.' },
    { title: 'Shops', kind: 'shop', reason: 'Quick shopping stops and deliveries may use the kerb.', busy: [[10, 20]], when: '10 AM to 8 PM' },
    { title: 'Offices', labels: ['office', 'company'], reason: 'Staff and visitors may add demand during working hours.', busy: [[7, 18]], when: '7 AM to 6 PM' },
  ],
  illegal_dumping: [
    { title: 'Markets and food shops', labels: ['marketplace', 'supermarket', 'greengrocer'], reason: 'They may produce packaging and food waste.' },
    { title: 'Restaurants, bars and fast food', kind: 'food', reason: 'They may produce food waste and packaging.' },
    { title: 'Building supplies and construction', labels: ['doityourself', 'hardware', 'construction'], reason: 'Worth checking where their debris and offcuts go.' },
    { title: 'Waste points', labels: ['waste disposal', 'waste basket', 'recycling'], reason: 'Worth checking if they overflow and waste is left around them.' },
  ],
}
const causeOf = (p: Place, category: string) => CAUSES[category]?.find((g) => g.kind === p.kind || g.labels?.includes(p.label))
/** The places that could help explain it, nearest first. */
export const causePlaces = (list: Place[], category: string) => list.filter((p) => causeOf(p, category)).sort((a, b) => a.dist - b.dist)
const CAUSE_GROUPS_MAX = 3
/** The three kinds with the most places around (the nearer one first on a tie), each with its places nearest first. */
export const causeGroups = (list: Place[], category: string) => {
  const places = causePlaces(list, category)
  return (CAUSES[category] ?? [])
    .map((g) => ({ ...g, places: places.filter((p) => causeOf(p, category) === g) }))
    .filter((g) => g.places.length)
    .sort((a, b) => b.places.length - a.places.length || a.places[0].dist - b.places[0].dist)
    .slice(0, CAUSE_GROUPS_MAX)
}

const within = (hour: number, [from, to]: [number, number]) => (from < to ? hour >= from && hour < to : hour >= from || hour < to) // 18 to 3 runs past midnight
const MIN_REPORTS = 3
/** One sentence on whether the report times (hours of the day) fall in the shown kinds' usual busy hours. Dumping is not compared: a report says when the waste was noticed, not when it was left. */
// ponytail: counts hits only, so a wide window (shops) fits more by chance; weigh by window width if that misleads
export function causeTiming(hours: number[], groups: CauseGroup[], category: string): string {
  if (category !== 'parking') return 'I have not compared the times: a report shows when the waste was noticed, not when it was left.'
  const total = hours.length
  if (total < MIN_REPORTS) return `With only ${total} ${total === 1 ? 'report' : 'reports'}, it is too early to compare the times with busy hours.`
  const fits = groups.filter((g) => g.busy).map((g) => ({ name: g.title.toLowerCase(), when: g.when, n: hours.filter((h) => g.busy!.some((w) => within(h, w))).length })).sort((a, b) => b.n - a.n)
  if (!fits.length) return 'These kinds of places have no usual busy hours, so the report times cannot tell them apart.'
  const [best, ...rest] = fits
  if (best.n * 2 <= total) return `The times do not point to any of them: most of the ${total} reports fall outside their usual busy hours (the nearest match is ${best.name}, with ${best.n}).`
  if (rest[0]?.n === best.n) return `The times do not single one out: ${best.n} of ${total} reports fall in the usual busy hours of ${best.name}, and just as many in those of ${rest[0].name}.`
  const others = rest.map((f) => `${f.name} match ${f.n} of ${total}`).join(' and ')
  return `The timing fits ${best.name} best: ${best.n} of ${total} reports fall in their usual busy hours (${best.when}), so I would start there.${others ? ` By comparison, ${others}.` : ''}`
}

/** Metres between two points (flat approximation, fine under a few hundred metres). */
export const metres = (aLat: number, aLng: number, bLat: number, bLng: number) => Math.hypot((bLat - aLat) * 111320, (bLng - aLng) * 111320 * Math.cos((aLat * Math.PI) / 180))
