import { ModuleRows } from '@/components/modules/ModuleRows'
import { label } from '@/lib/incidents'
import { nearest } from '@/lib/moduleData'
import type { Shape } from '@/lib/modules'
import type { ProblemRow } from '@/lib/problems'

/** "Nearby recurrences": the four closest to the open case, to tell one bad spot from a bad stretch and to plan one visit for several. */
export default function NearbyModule({ here, problems, shape }: { here: { id: string; lat: number; lng: number }; problems: ProblemRow[]; shape: Shape }) {
  const rows = nearest(here, problems)
  if (!rows.length) return <p className="text-meta text-muted-foreground">No other recurrence to compare with.</p>
  const max = Math.max(1, ...rows.map((p) => p.recurrences_n))
  return <ModuleRows label="Closest recurrences" shape={shape} rows={rows.map((p) => ({ key: p.id, name: p.location_description || p.title, value: p.away < 1000 ? `${Math.round(p.away / 10) * 10} m` : `${(p.away / 1000).toFixed(1)} km`, share: p.recurrences_n / max, note: `${p.recurrences_n} ${p.recurrences_n === 1 ? 'return' : 'returns'} · ${label(p.status)}` }))} />
}
