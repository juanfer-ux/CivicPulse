import { List } from '@phosphor-icons/react'
import { PanelIcon } from '@/components/modules/PanelIcon'
import type { Ghost } from '@/lib/dragGhost'

export function DragGhost({ ghost, className = 'h-17' }: { ghost: Ghost; className?: string /* its height: that of the row picked up */ }) {
  return (
    <div aria-hidden className={`pointer-events-none fixed z-50 flex items-center gap-2 rounded-lg border border-(--neutral-500) bg-(--neutral-900) px-4 opacity-90 shadow-lg ${className}`} style={{ left: ghost.x - ghost.dx, top: ghost.y - Math.min(ghost.dy, 48), width: ghost.width }}>
      {ghost.icon && <PanelIcon id={ghost.icon} />}
      <span className="flex-1 truncate text-label text-(--fg-primary)">{ghost.title}</span>
      <List weight="regular" className="size-4 shrink-0 text-(--neutral-200)" />
    </div>
  )
}
