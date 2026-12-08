import { ArrowLeft, CaretDown, SidebarSimple } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { Button } from '@/components/ui/button'
import { IncidentStatusPill } from '@/components/IncidentStatusPill'
import { ProblemStatusPill } from '@/components/ProblemStatusPill'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'
import { setRailSlot } from '@/lib/railSlot'

/**
 * The desktop header across the agent panel, the map and the right sidebar (Figma **Header**, owner 2026-11-30; back since 2026-12-04). With a recurrence or an incident open: its street, the reference and locality, and at the right the category and status. With nothing open it shows only while the menu is collapsed (the logo box opens the menu). Back (arrow left, only with a case open) goes to the New investigation landing; the button at the far right collapses or expands the right sidebar (owner's Figma, 2026-12-05).
 */
export function AppHeader({ recurrence, incident, onBack }: { recurrence: SidebarRecurrence | null; incident: SidebarIncident | null; onBack: () => void }) {
  const open = recurrence ?? incident
  const { rightHidden, setRightHidden } = useModules()
  const side = rightHidden ? 'Expand side panel' : 'Collapse side panel'
  const sideButton = ( // the right-sidebar button at the far right of the header, 20 px icon (owner's Figma, 2026-12-05; on the landing it hides the Chart Sidebar)
    <Button size="icon" variant="ghost" aria-label={side} title={side} aria-pressed={!rightHidden} onClick={() => setRightHidden((v) => !v)} className="-mx-1.5">
      <SidebarSimple weight="regular" className="size-5 -scale-x-100 text-(--neutral-200)" />
    </Button>
  )
  return (
    <header className={`hidden h-(--agent-header-h) shrink-0 bg-(--black) border-b-[0.5px] border-(--neutral-600) ${open ? 'desk:flex' : '[:root[data-sidebar-collapsed]_&]:desk:flex'}`}>
      <div ref={setRailSlot} className="hidden h-full shrink-0 [:root[data-sidebar-collapsed]_&]:desk:block" /> {/* the collapsed menu's logo box (209 x 56 with the wordmark, no fill of its own, owner's Figma 2026-12-07); empty while the menu is open */}
      <div className="flex min-w-0 flex-1 items-center gap-6 px-6">
        {open && (
          <Button size="icon" variant="ghost" aria-label="Back to New investigation" title="Back to New investigation" onClick={onBack} className="-mx-2 shrink-0">
            <ArrowLeft weight="regular" className="size-4 text-(--neutral-200)" />
          </Button>
        )}
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {open && (
            <>
              <h2 className="truncate text-label text-(--fg-emphasis)" title={open.address}>{open.address}</h2>
              <span className="h-3.5 w-px shrink-0 bg-(--neutral-500)" aria-hidden />
              <p className="truncate text-body-medium text-(--fg-secondary)">{open.reference}{open.locality ? ` · ${open.locality}` : ''}</p>
            </>
          )}
        </div>
        {open ? (
          <div className="flex shrink-0 items-center gap-6">
            <div className="flex items-center gap-3"> {/* Figma Investigation details (owner's Figma, 2026-12-07): the category and the status 12 px apart; 24 px to the side button */}
              <p className="text-body-sm-medium text-(--fg-tertiary)">{open.category ?? open.title}</p>
              {recurrence ? <ProblemStatusPill status={recurrence.status} /> : incident && <IncidentStatusPill group={incident.group} />}
            </div>
            {sideButton}
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-6">
            <span className="flex items-center gap-1.5 text-body-sm text-(--fg-secondary)"> {/* no menu yet */}
              All localities
              <CaretDown weight="regular" className="size-5 text-(--neutral-200)" aria-hidden /> {/* Figma Dropdown icon is 20 px (2026-12-07; 16 before) */}
            </span>
            {sideButton}
          </div>
        )}
      </div>
    </header>
  )
}
