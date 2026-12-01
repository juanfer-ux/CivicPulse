import { ChartLineUp, Scroll, Sparkle } from '@phosphor-icons/react'
import type { HeaderIcon } from '@/lib/modules'

/** The icon at the left of a sidebar window's title (owner, 2026-11-29): solid, a name tag for the window; the grip at the right is the part you act on (decision 0050). `neutral-200` (owner's Figma, 2026-11-30; 300 before, 400 for part of 2026-11-28). */
export function PanelIcon({ id }: { id: HeaderIcon }) {
  const Icon = { history: Scroll, modules: Sparkle, chart: ChartLineUp }[id]
  return <Icon weight="fill" className="size-5 shrink-0 text-(--neutral-200)" aria-hidden />
}
