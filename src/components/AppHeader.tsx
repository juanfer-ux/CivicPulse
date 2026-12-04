import { CaretDown } from '@phosphor-icons/react'
import { IncidentStatusPill } from '@/components/IncidentStatusPill'
import { ProblemStatusPill } from '@/components/ProblemStatusPill'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'
import { setRailSlot } from '@/lib/railSlot'

/**
 * The desktop header across the agent panel, the map and the right sidebar (Figma **Header**, owner 2026-11-30; back since 2026-12-04). With a recurrence or an incident open: its street, the reference and locality, and at the right the category and status. With nothing open it shows only while the menu is collapsed (the logo box opens the menu). No Back: the map's X leaves the case.
 */
export function AppHeader({ recurrence, incident }: { recurrence: SidebarRecurrence | null; incident: SidebarIncident | null }) {
  const open = recurrence ?? incident
  return (
    <header className={`hidden h-(--agent-header-h) shrink-0 border-b-[0.5px] bg-(--neutral-800) ${open ? 'desk:flex border-(--neutral-700)' : 'border-(--neutral-600) [:root[data-sidebar-collapsed]_&]:desk:flex'}`}>
      <div ref={setRailSlot} className="hidden h-full shrink-0 [:root[data-sidebar-collapsed]_&]:desk:block" /> {/* the collapsed menu's logo box (56 x 56, `black`); empty while the menu is open */}
      <div className="flex min-w-0 flex-1 items-center gap-6 px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <h2 className="truncate text-label text-(--fg-emphasis)" title={open?.address}>{open?.address ?? 'New Investigation'}</h2>
          {open && (
            <>
              <span className="h-3.5 w-px shrink-0 bg-(--neutral-500)" aria-hidden />
              <p className="truncate text-body-medium text-(--fg-secondary)">{open.reference}{open.locality ? ` · ${open.locality}` : ''}</p>
            </>
          )}
        </div>
        {open ? (
          <div className="flex shrink-0 items-center gap-6">
            <p className="text-body-medium text-(--fg-primary)">{open.category ?? open.title}</p>
            {recurrence ? <ProblemStatusPill status={recurrence.status} /> : incident && <IncidentStatusPill group={incident.group} />}
          </div>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 text-body-sm text-(--fg-secondary)"> {/* no menu yet */}
            All localities
            <CaretDown weight="regular" className="size-4 text-(--neutral-200)" aria-hidden />
          </span>
        )}
      </div>
    </header>
  )
}
