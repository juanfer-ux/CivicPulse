import { useEffect } from 'react'
import { CaretDown, SidebarSimple } from '@phosphor-icons/react'
import { XLARGE } from '@/lib/breakpoints'
import { useModules } from '@/components/modules/ModulesProvider'
import { Button } from '@/components/ui/button'
import { IncidentStatusPill } from '@/components/IncidentStatusPill'
import { ProblemStatusPill } from '@/components/ProblemStatusPill'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'
import { setRailSlot } from '@/lib/railSlot'

type Case = { recurrence: SidebarRecurrence | null; incident: SidebarIncident | null }

/** The open case's street, then reference and locality. */
function CaseTitle({ open }: { open: SidebarRecurrence | SidebarIncident }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-4">
      <h2 className="min-w-0 truncate text-body-sm-strong text-(--fg-emphasis)" title={open.address}>{open.address}</h2>
      <span className="h-3.5 w-px shrink-0 bg-(--neutral-500)" aria-hidden />
      <p className="min-w-0 shrink-[4] truncate text-body-sm text-(--fg-secondary)">{open.reference}{open.locality ? ` · ${open.locality}` : ''}</p>
    </div>
  )
}

/** Figma Investigation details: the category and the status, 12 px apart. */
function CaseDetails({ recurrence, incident }: Case) {
  const open = recurrence ?? incident
  return (
    <div className="flex shrink-0 items-center gap-3 [&>span]:h-6">
      <p className="text-body-sm-medium whitespace-nowrap text-(--fg-tertiary)">{open?.category ?? open?.title}</p>
      {recurrence ? <ProblemStatusPill status={recurrence.status} /> : incident && <IncidentStatusPill group={incident.group} />}
    </div>
  )
}

/** At every size (owner's Figma **Recurrence Detail Header**, 2026-12-08): the case's title row tops the agent panel, as wide as it, 45 px; not in the app header and not on the map. */
export function CaseTitleRow({ recurrence, incident }: Case) {
  const open = recurrence ?? incident
  if (!open) return null
  return (
    <div data-case-title className="absolute top-0 left-0 z-40 flex h-[45px] w-(--agent-w) items-center justify-between gap-6 border-r border-r-(--neutral-500) border-b border-b-(--neutral-600) bg-(--neutral-800) px-[26px]">
      <CaseTitle open={open} />
      <CaseDetails recurrence={recurrence} incident={incident} />
    </div>
  )
}

/**
 * The desktop header across the agent panel, the map and the right sidebar (Figma **Header**): the collapsed menu's logo box, "All localities" (landing only) and the right-sidebar button. An open case is named by `CaseTitleRow` on top of the agent panel (owner, 2026-12-08).
 */
export function AppHeader({ recurrence, incident }: Case) {
  const open = recurrence ?? incident
  const { rightHidden, setRightHidden } = useModules()
  const side = rightHidden ? 'Expand side panel' : 'Collapse side panel'
  const sideButton = ( // the right-sidebar button at the far right of the header, 20 px icon (owner's Figma, 2026-12-05; on the landing it hides the Chart Sidebar)
    <Button size="icon" variant="ghost" aria-label={side} title={side} aria-pressed={!rightHidden} onClick={() => setRightHidden((v) => !v)} className="-mx-1.5">
      <SidebarSimple weight="regular" className="size-5 -scale-x-100 text-(--neutral-200)" />
    </Button>
  )
  const id = recurrence?.id
  useEffect(() => {
    if (id && window.innerWidth >= XLARGE) setRightHidden(false) // no button to bring History back there
  }, [id, setRightHidden])
  return (
    <header className={`hidden h-(--agent-header-h) shrink-0 bg-(--black) border-b-[0.5px] border-(--neutral-600) ${open ? 'desk:flex' : '[:root[data-sidebar-collapsed]_&]:desk:flex'}`}>
      <div ref={setRailSlot} className="hidden h-full shrink-0 [:root[data-sidebar-collapsed]_&]:desk:block" /> {/* the collapsed menu's logo box (209 x 56 with the wordmark, no fill of its own, owner's Figma 2026-12-07); empty while the menu is open */}
      <div className="flex min-w-0 flex-1 items-center gap-6 px-6">
        <div className="flex-1" />
        <div className={`flex shrink-0 items-center gap-6 ${recurrence ? 'xlarge:hidden' : ''}`}> {/* with a case open only the side button stays, and on Extra large with a recurrence not even that (owner's Figma, 2026-12-08) */}
          {!open && (
            <span className="flex items-center gap-1.5 text-body-sm text-(--fg-secondary)"> {/* no menu yet */}
              All localities
              <CaretDown weight="regular" className="size-5 text-(--neutral-200)" aria-hidden /> {/* Figma Dropdown icon is 20 px (2026-12-07; 16 before) */}
            </span>
          )}
          {sideButton}
        </div>
      </div>
    </header>
  )
}
