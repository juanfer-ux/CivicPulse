import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/**
 * The agent's message box (owner, 2026-11-16): its own component (Figma `Composer`). On desktop (owner's Figma, 2026-11-26): a `neutral-900` box with 12 px corners, 4 px around a 48 px field with 8 px corners (`neutral-800`, a 0.5 px `neutral-400` line); while the field has focus the field is `neutral-700` with a `neutral-500` to `neutral-300` line (0.5 px) and the box goes `neutral-800` to `neutral-600`; at rest there is no line (Figma 2026-12-05). The send button sits inside the field at its right. Phones keep the plain row.
 */
/** "About report PRK-0910: " at the start of the message (set by "Ask about this"): the reference shows as a tag, like a Role Badge (owner, 2026-12-03). The sent text stays the plain string. */
export const ABOUT = /^(About report )([A-Za-z]+-\d+): ?/

/** The reference as a small outline tag, like a Role Badge: in the message box and in the question's bubble. */
export const ReferenceTag = ({ children }: { children: string }) => (
  <span data-slot="reference-tag" className="inline-flex items-center justify-center rounded-xs border border-input bg-sidebar px-2 py-1 align-middle text-[11px]/[12.5px] font-medium whitespace-nowrap text-foreground">{children}</span>
)

export function Composer({ value, onChange, busy, placeholder = 'What would you like to investigate?' }: { value: string; onChange: (v: string) => void; busy: boolean; placeholder?: string }) {
  const m = ABOUT.exec(value)
  const rest = m ? value.slice(m[0].length) : value
  const tagRef = useRef<HTMLSpanElement>(null)
  const [tagW, setTagW] = useState(0)
  useLayoutEffect(() => setTagW(m && tagRef.current ? tagRef.current.offsetWidth : 0), [m?.[2]]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 desk:rounded-lg desk:bg-[linear-gradient(to_bottom,var(--neutral-900),var(--neutral-600))] desk:p-0.5 desk:transition-colors desk:focus-within:bg-[linear-gradient(to_bottom,var(--neutral-800),var(--neutral-600))]"> {/* Composer, again (owner's Figma, 2026-11-17, latest): the field is 48 px again (pill 60), the send button 32 px, and the active pill is `black` (#050505), not `neutral-800`. Before that:  the pill has 6 px around the field (it was 8) and the field is 42 px high (it was 48), so the composer is 54 px (it was 64); while the field has focus (`style=active`) the pill turns `neutral-800` and nothing else changes. */} {/* The glow and the 0.5 px `cobalt-500` line of the active state are both removed (owner, 2026-11-17, in Figma and here): focus changes nothing on the pill. Figma `style=active` (owner, 2026-11-17, latest): while the field has focus the pill keeps its `neutral-900` fill and gets a 0.5 px `cobalt-500` line (Figma draws it centered on the edge; here it is 0.5 px outside, a box-shadow) and a 17.7 px glow, `cobalt-200` at 16 % (owner's Figma 2026-11-17, latest: it was 39 %). The line was switched off for a while. The field is `neutral-700`, also while active (owner's Figma, 2026-11-17: it was `neutral-600` for a moment) */}
      <div className="relative min-w-0 flex-1"> {/* the send button sits inside the field, at its right end (owner, 2026-11-17): a 28 px round button (arrow 16 px since 2026-11-28; 15.75 before) 12 px from the edge, in a 48 px field with 20 px on the left (Figma, owner 2026-11-17, latest: the button was 32 px, before that 24), the text keeps clear of it */}
        {m && (
          <span ref={tagRef} className="pointer-events-none absolute top-1/2 left-[19.5px] z-10 flex -translate-y-1/2 items-center gap-2 text-body-sm text-foreground">
            {m[1].trim()}
            <ReferenceTag>{m[2]}</ReferenceTag>
          </span>
        )}
        <Input name="q" value={rest} onChange={(e) => onChange((m ? m[0] : '') + e.target.value)} onKeyDown={(e) => { if (m && e.key === 'Backspace' && !rest) { e.preventDefault(); onChange('') } }} style={m ? { paddingLeft: tagW + 19.5 + 8 } : undefined} placeholder={placeholder} aria-label="Investigate and Ask" autoComplete="off" className="pr-14 desk:h-12 desk:text-body desk:rounded-[6px] desk:border-[0.5px] desk:border-transparent desk:bg-(--neutral-800) desk:pl-[19.5px] desk:placeholder:text-(--fg-tertiary) desk:placeholder:opacity-70 desk:focus-visible:placeholder:opacity-0 desk:focus-visible:border-transparent desk:focus-visible:bg-(--neutral-700) desk:focus-visible:[background-image:linear-gradient(var(--neutral-700),var(--neutral-700)),linear-gradient(to_bottom,var(--neutral-500),var(--neutral-300)_376%)] desk:focus-visible:[background-origin:border-box] desk:focus-visible:[background-clip:padding-box,border-box] desk:focus-visible:ring-0" /> {/* no line while it rests (the Figma stroke is switched off, owner 2026-12-05; box 52 px with 8 px corners and 2 px around a 48 px field with 6 px corners) (the box behind it is `neutral-900` to `neutral-600`, owner's Figma Composer style=default, 2026-12-05), while it has focus the field is `neutral-700` with the line a 0.5 px `neutral-500` to `neutral-300` gradient stretched to 376 %, and the box gradient goes `neutral-800` to `neutral-600` (owner's Figma style=active, 2026-12-05); placeholder `tertiary` at 70 % opacity, hidden (0) on focus; no focus ring of its own (owner's Figma, 2026-11-26) */}
        <Button type="submit" size="icon" aria-label="Ask" className={`absolute top-1/2 right-3 size-8 -translate-y-1/2 rounded-lg bg-(--brand-primary) text-(--black) hover:bg-(--cobalt-100) hover:text-(--cobalt-900) focus-visible:border-2 focus-visible:border-(--cobalt-500) focus-visible:bg-(--brand-primary) focus-visible:text-(--cobalt-900) focus-visible:ring-(--cobalt-300) active:bg-(--cobalt-100) active:text-(--brand-primary) active:not-aria-[haspopup]:-translate-y-1/2 active:[&_svg]:translate-y-px disabled:bg-(--neutral-400) disabled:text-(--neutral-300) disabled:opacity-100`} disabled={busy || !value.trim()}> {/* Figma Send Button (owner, 2026-11-26): an 8 px square-ish button; grey (`neutral-400`) while the field is empty or the agent answers; light (`brand-primary`) with a black arrow once there is text; `cobalt-100` on hover; light again on focus, with a 2 px `cobalt-500` line and a `cobalt-300` ring; while pressed `cobalt-100` with a light arrow, 1 px down (owner's Figma, 2026-11-27, later). */}
          <ArrowUp weight="bold" className="size-4" aria-hidden />{/* bold is only for this arrow and the stat trend icons (owner, 2026-11-27); see iconWeight.test.ts */}
        </Button>
      </div>
    </div>
  )
}
