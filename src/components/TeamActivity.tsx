import { Binoculars, MapPinArea, ShieldStar } from '@phosphor-icons/react'
import { Avatar } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { AppRole } from '@/lib/auth'
import { ROLE_LABELS } from '@/lib/roles'

const ROLE_ICON = { super_admin: ShieldStar, locality_admin: MapPinArea, specialist_operator: Binoculars } satisfies Record<AppRole, unknown> // the Figma Role Badge's icons

// ponytail: made-up people and numbers; there is no activity query yet. Replace with real rows once the owner says what the two numbers count.
const TEAM: { name: string; role: AppRole; locality: string; count: number; cleared: number }[] = [
  { name: 'Jose Ramírez', role: 'specialist_operator', locality: 'La Candelaria', count: 24, cleared: 9 },
  { name: 'Laura Gómez', role: 'locality_admin', locality: 'Chapinero', count: 18, cleared: 7 },
]

/** Team Activity (owner's Figma, 2026-12-07; shown from 1,100 px of viewport height, at any width): who is working where, two people. The role badge is an icon; pointing at it, or focusing it, names the role. */
export function TeamActivity() {
  return (
    <TooltipProvider>
      <ul className="flex flex-col gap-3 rounded-[6px] bg-(--sb-card) p-3">
        {TEAM.map((p) => {
          const Icon = ROLE_ICON[p.role]
          return (
            <li key={p.name} className="relative flex gap-5 px-1 py-3"> {/* owner's Figma, 2026-12-07: a round role badge on the avatar, the dots and "n of m Cleared" at the right */}
              <Avatar name={p.name} className="size-11 border-0 bg-(--neutral-600)" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-3">
                  <span className="truncate text-[16px] leading-6 font-medium text-(--fg-secondary)">{p.name}</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" aria-label={ROLE_LABELS[p.role]} className="absolute top-[7px] left-[30px] rounded-full border-[0.5px] border-(--neutral-600) bg-(--black) p-1 text-(--neutral-200)">
                        <Icon weight="fill" className="size-4" aria-hidden />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top">{ROLE_LABELS[p.role]}</TooltipContent>
                  </Tooltip>
                </div>
                <span className="truncate text-caption-medium text-(--fg-tertiary)">{p.locality}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="flex h-5 items-center -space-x-px px-0.5" aria-hidden>
                  {['--yellow-400', '--red-400', '--blue-600'].map((c) => <span key={c} className="size-2 rounded-full ring-1 ring-(--neutral-700)" style={{ background: `var(${c})` }} />)}
                </span>
                <span className="text-caption text-(--fg-tertiary)">{p.cleared} of {p.count} Cleared</span>
              </div>
            </li>
          )
        })}
      </ul>
    </TooltipProvider>
  )
}
