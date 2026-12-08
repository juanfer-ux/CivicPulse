import type { PointerEvent as ReactPointerEvent } from 'react'
import { EyeSlash, List } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

type Props = {
  title: string
  onHide?: () => void /* shows a button that puts the window away */
  fold?: { open: boolean; toggle: () => void } /* a section that opens and closes from its title */
  plain?: boolean /* no grip: the Overview card neither moves nor is a window to move (owner, 2026-12-04) */
  grip?: boolean /* the Figma draws the grip on Overview and History (owner, 2026-12-08); it only marks the row */
  move?: { start: (e: ReactPointerEvent) => void; step: (by: -1 | 1) => void } /* a section that moves: drag the row, or the arrows on its grip */
}

/** The title row, Figma **Tools Window Header** (named by the owner, 2026-11-29): on the History and AI modules columns of the right sidebar (no icon, owner's Figma 2026-12-01: 40 px high (56 before), title in `fg-secondary`; 8 px, `neutral-900`, no line) and, without icon, on top of the incident Overview card (the recurrence's has none since 2026-11-28; 0.5 px line). 56 px on the sidebar columns (owner's Figma, 2026-11-30; 68 before), 68 on the Overview card; 16 px at the sides. In the History column's sections the title opens and closes the section, with no chevron (owner, 2026-11-30), and a grip sits at the right. */
export function ToolsWindowHeader({ title, onHide, fold, move, plain, grip }: Props) {
  return (
    <div data-drag-header onPointerDown={move?.start} className={`flex h-10 shrink-0 items-center gap-2 bg-(--neutral-900) pl-4 pr-3 ${move ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''}`}>
      <h3 className="flex-1 text-label text-(--fg-secondary)">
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
      {!move && plain && grip && <span className="grid size-6 shrink-0 place-items-center text-(--neutral-300)" aria-hidden><List weight="regular" className="size-4" /></span>}
      {!move && !plain && <span className="grid size-6 shrink-0 place-items-center text-(--neutral-300)" aria-hidden><List weight="regular" className="size-4" /></span>} {/* Figma: the grip is part of every header (2026-12-03); where nothing moves it only marks the row */}
    </div>
  )
}
