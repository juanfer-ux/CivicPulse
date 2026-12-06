import { StatCard } from '@/components/ui/stat-card'
import { ChartSidebar } from '@/components/ChartSidebar'
import type { Incident } from '@/lib/incidents'

/** The Chart Sidebar on its own (owner's Figma, 2026-12-05), with made-up numbers. Dev-only gallery at /#chart-sidebar: resize the window to 1440, 1800 and 2560 px to see the three tiers. */
export const LOCALITIES = ['Chapinero', 'Suba', 'Kennedy', 'Engativá', 'Fontibón', 'Bosa', 'Usaquén'].map((name, i) => ({ code: i + 1, name }))
export const CATEGORIES = [{ code: 'parking', name: 'Obstructive parking' }, { code: 'illegal_dumping', name: 'Illegal dumping' }]
const WEIGHTS = [62, 52, 43, 36, 30, 20, 11]
export const incidents = WEIGHTS.flatMap((n, l) => Array.from({ length: n }, (_, k) => ({ locality_code: l + 1, category: CATEGORIES[k % 3 === 0 ? 1 : 0].code }))) as Incident[]

export function ChartSidebarGallery() {
  const cards = LOCALITIES.slice(0, 6).map((l, i) => <StatCard key={l.code} label={l.name} value={WEIGHTS[i]} trend={(['above', 'about', 'low', 'below'] as const)[i % 4]} series={[3, 5, 4, 8, 6, 9, 12]} />)
  return (
    <div className="map-col relative h-screen bg-(--neutral-800)">
      <ChartSidebar highlights={cards} incidents={incidents} localities={LOCALITIES} categories={CATEGORIES} />
    </div>
  )
}
