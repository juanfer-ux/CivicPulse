import { Avatar as BaseAvatar } from '@base-ui/react/avatar'
import { cn, initials } from '@/lib/utils'

// Initials are semi-bold; sm has no extra spacing, default and lg have 2.2% / 1.4% (Figma: Avatar). A `neutral-900` fill and a 1 px `neutral-600` line INSIDE the circle at every size (owner's Figma, 2026-12-02; it was a ring outside, 1 / 2 / 3 px). The sizes are 24, 32 and 38 px with the line included; the `lg` initials are 13 px.
const SIZE = { sm: 'size-6 text-[10px]/[13px] tracking-normal', default: 'size-8 text-[12px]/[21px] tracking-[0.022em]', lg: 'size-[38px] text-[13px]/[22.8px] tracking-[0.014em]' } as const

/** Round photo with initials while there is no photo (Figma: Avatar; Base UI Avatar from shadcn). */
export function Avatar({ src, name, size = 'default', className, title }: { src?: string | null; name: string; size?: keyof typeof SIZE; className?: string; title?: string }) {
  return (
    <BaseAvatar.Root data-slot="avatar" title={title} className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--neutral-900) border border-(--neutral-600) font-semibold text-(--fg-primary) select-none', SIZE[size], className)}>
      {src && <BaseAvatar.Image src={src} alt={name} className="size-full object-cover" />}
      <BaseAvatar.Fallback aria-label={name}>{initials(name)}</BaseAvatar.Fallback>
    </BaseAvatar.Root>
  )
}
