import { CardHeader, CardTitle } from '@/components/ui/card'
import type { SidebarIncident, SidebarRecurrence } from '@/components/Sidebar'

/** The phone's panel title; desktop has the app header (`AppHeader.tsx`, owner 2026-12-04). */
export function PanelHeader({ recurrence, incident }: { recurrence: SidebarRecurrence | null; incident: SidebarIncident | null }) {
  const open = recurrence ?? incident
  return (
    <div className="flex items-center md:hidden">
      <CardHeader className="mx-auto flex w-full min-w-0 max-w-[664px] flex-row items-center gap-2.5">
        <CardTitle asChild className={`min-w-0 flex-1 text-label text-(--fg-secondary)`}>
          <h2 className="truncate" title={open?.address}>{open?.address ?? 'New Investigation'}</h2>
        </CardTitle>
      </CardHeader>
    </div>
  )
}
