import { List } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { PanelIcon } from '@/components/modules/PanelIcon'
import type { PanelId } from '@/lib/modules'

/** The title row, Figma **Tools Window Header** (named by the owner, 2026-11-29): on the History and AI modules windows of the right sidebar (icon, 8 px, title in `fg-primary`, 8 px, drag grip, `neutral-900`, no line) and, without icon or grip, on top of the incident Overview card (the recurrence's has none since 2026-11-28; 0.5 px line). 68 px (48 for part of 2026-11-28), 16 px at the sides. */
export function ToolsWindowHeader({ title, panel, icon }: { title: string; icon?: PanelId /* a sidebar window's icon, before its title */; panel?: PanelId /* a window of the right sidebar: drag this row, or use the arrow keys on its grip, to swap the two */ }) {
  const { on, startPanelDrag, movePanel } = useModules()
  const movable = on ? panel : undefined
  return (
    <div className={`flex h-17 shrink-0 items-center border-(--neutral-600) px-4 ${icon ? 'gap-2 bg-(--neutral-900)' : 'gap-2.5 border-b-[0.5px]'} ${movable ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''}`} onPointerDown={movable ? startPanelDrag(movable) : undefined} data-drag-header>
      {icon && <PanelIcon id={icon} />}
      <h3 className={`flex-1 text-label ${icon ? 'text-(--fg-primary)' : 'text-(--fg-secondary)'}`}>{title}</h3>
      {movable && ( /* the drag grip, at the right (owner, 2026-11-29) */
        <button type="button" data-grip aria-label={`Move ${title}: up or down arrow`} title="Drag to reorder" className="grid size-6 cursor-grab place-items-center rounded-sm text-(--neutral-300) outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); movePanel(movable, e.key === 'ArrowUp' ? 'top' : 'bottom') } }}>
          <List weight="regular" className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
