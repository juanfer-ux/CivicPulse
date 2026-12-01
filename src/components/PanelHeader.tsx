import type { CSSProperties } from 'react'
import { CaretDown } from '@phosphor-icons/react'
import { CardHeader, CardTitle } from '@/components/ui/card'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'
import { setRailSlot } from '@/lib/railSlot'

/**
 * The agent panel's title row (Figma **Header** inside the Agent Panel cases, owner 2026-11-30, latest; for part of that day it spanned the whole app). With a recurrence or an incident open it shows only that case's street, over a `neutral-700` line; with nothing open, New Investigation and the place. The collapsed menu's logo box is its first cell. Phones keep the title alone.
 */
export function PanelHeader({ recurrence, incident }: { recurrence: SidebarRecurrence | null; incident: SidebarIncident | null }) {
  const open = recurrence ?? incident
  return (
    <div style={open ? ({ '--agent-line': 'var(--neutral-700)' } as CSSProperties) : undefined} className="flex items-center md:max-desk:hidden desk:h-(--agent-header-h) desk:shrink-0 desk:border-b-[0.5px] desk:border-(--agent-line,var(--neutral-600)) desk:bg-(--neutral-900)">
      <div ref={setRailSlot} className="hidden h-full shrink-0 [:root[data-sidebar-collapsed]_&]:desk:block" /> {/* the collapsed menu's logo box (56 x 56, `black`); empty while the menu is open */}
      <CardHeader className="flex w-full min-w-0 flex-row items-center gap-2.5 max-desk:mx-auto max-desk:max-w-[664px] desk:gap-6 desk:px-6">
        <CardTitle asChild className={`min-w-0 flex-1 text-label ${open ? 'text-(--fg-emphasis)' : 'text-(--fg-secondary) desk:text-(--fg-emphasis)'}`}>
          <h2 className="truncate" title={open?.address}>{open?.address ?? 'New Investigation'}</h2>
        </CardTitle>
        {!open && (
          <span className="hidden shrink-0 items-center gap-1.5 text-body-sm text-(--fg-secondary) desk:flex"> {/* no menu yet */}
            All localities
            <CaretDown weight="regular" className="size-[18px] text-(--neutral-200)" aria-hidden />
          </span>
        )}
      </CardHeader>
    </div>
  )
}
