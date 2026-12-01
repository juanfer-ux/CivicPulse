import type { PointerEvent as ReactPointerEvent } from 'react'
import { EyeSlash, List } from '@phosphor-icons/react'
import { PanelIcon } from '@/components/modules/PanelIcon'
import { Button } from '@/components/ui/button'
import type { HeaderIcon } from '@/lib/modules'

type Props = {
  title: string
  icon?: HeaderIcon /* a sidebar column's icon, before its title */
  onHide?: () => void /* shows a button that puts the window away */
  fold?: { open: boolean; toggle: () => void } /* a section that opens and closes from its title */
  move?: { start: (e: ReactPointerEvent) => void; step: (by: -1 | 1) => void } /* a section that moves: drag the row, or the arrows on its grip */
}

/** The title row, Figma **Tools Window Header** (named by the owner, 2026-11-29): on the History and AI modules columns of the right sidebar (icon, 8 px, title in `fg-primary`, `neutral-900`, no line) and, without icon, on top of the incident Overview card (the recurrence's has none since 2026-11-28; 0.5 px line). 56 px on the sidebar columns (owner's Figma, 2026-11-30; 68 before), 68 on the Overview card; 16 px at the sides. In the History column's sections the title opens and closes the section, with no chevron (owner, 2026-11-30), and a grip sits at the right. */
export function ToolsWindowHeader({ title, icon, onHide, fold, move }: Props) {
  return (
    <div data-drag-header onPointerDown={move?.start} className={`flex shrink-0 items-center border-(--neutral-600) px-4 ${icon ? 'h-14 gap-2 bg-(--neutral-900)' : 'h-17 gap-2.5 border-b-[0.5px]'} ${move ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''}`}>
      {icon && <PanelIcon id={icon} />}
      <h3 className={`flex-1 text-label ${icon ? 'text-(--fg-primary)' : 'text-(--fg-secondary)'}`}>
        {fold ? (
          <button type="button" aria-expanded={fold.open} onClick={fold.toggle} className="w-full cursor-pointer rounded-sm text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {title}
          </button>
        ) : title}
      </h3>
      {onHide && (
        <Button data-nodrag size="icon" variant="ghost" aria-label={`Hide ${title}`} title={`Hide ${title}`} onClick={onHide} className="size-8">
          <EyeSlash weight="regular" className="size-5" aria-hidden />
        </Button>
      )}
      {move && (
        <button type="button" data-grip aria-label={`Move ${title}: up or down arrow`} title="Drag to reorder" className="grid size-6 cursor-grab place-items-center rounded-sm text-(--neutral-300) outline-none focus-visible:ring-3 focus-visible:ring-ring/50" onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move.step(e.key === 'ArrowUp' ? -1 : 1) } }}>
          <List weight="regular" className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}
