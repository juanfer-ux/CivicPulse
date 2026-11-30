import { EyeSlash } from '@phosphor-icons/react'
import { PanelIcon } from '@/components/modules/PanelIcon'
import { Button } from '@/components/ui/button'
import type { PanelId } from '@/lib/modules'

/** The title row, Figma **Tools Window Header** (named by the owner, 2026-11-29): on the History and AI modules columns of the right sidebar (icon, 8 px, title in `fg-primary`, `neutral-900`, no line) and, without icon, on top of the incident Overview card (the recurrence's has none since 2026-11-28; 0.5 px line). 68 px, 16 px at the sides. The drag grip left with the stacked windows (owner, 2026-11-28: the two sit side by side). */
export function ToolsWindowHeader({ title, icon, onHide }: { title: string; icon?: PanelId /* a sidebar column's icon, before its title */; onHide?: () => void /* shows a button that puts the window away */ }) {
  return (
    <div className={`flex h-17 shrink-0 items-center border-(--neutral-600) px-4 ${icon ? 'gap-2 bg-(--neutral-900)' : 'gap-2.5 border-b-[0.5px]'}`}>
      {icon && <PanelIcon id={icon} />}
      <h3 className={`flex-1 text-label ${icon ? 'text-(--fg-primary)' : 'text-(--fg-secondary)'}`}>{title}</h3>
      {onHide && (
        <Button size="icon" variant="ghost" aria-label={`Hide ${title}`} title={`Hide ${title}`} onClick={onHide} className="size-8">
          <EyeSlash weight="regular" className="size-5" aria-hidden />
        </Button>
      )}
    </div>
  )
}
