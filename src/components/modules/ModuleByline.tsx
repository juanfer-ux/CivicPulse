import { Sparkle } from '@phosphor-icons/react'
import { Avatar } from '@/components/ui/avatar'
import { CountBadge } from '@/components/ui/chip'

const BUILT_IN_ON = '8 Dec' // the day the default modules shipped

/** Who made a module of the shelf, who added it and when (owner, 2026-12-08, /#module-authors): the sparkle says the AI built it, the face says who added it, the date is always at the bottom right. A default module has no person: "Built in". */
export function ModuleByline({ by, on }: { by?: string; on?: string /* "8 Dec" */ }) {
  return (
    <>
      <span className="flex -space-x-1.5">
        <span role="img" aria-label="Created by AI" className="grid size-6 shrink-0 place-items-center rounded-full border border-(--neutral-600) bg-(--neutral-900) text-(--cobalt-200)"><Sparkle weight="fill" className="fill-stroke size-4" aria-hidden /></span>
        {on && <Avatar size="sm" name={by || 'You'} className="border-(--cobalt-500) bg-(--cobalt-900)" />}
      </span>
      <span className="truncate text-[11px]/[15px] tracking-[0.05em] text-(--fg-tertiary)">{on ? by?.split(' ')[0] || 'You' : 'Built in'}</span>
      <CountBadge className="ml-auto">{on ?? BUILT_IN_ON}</CountBadge>
    </>
  )
}
