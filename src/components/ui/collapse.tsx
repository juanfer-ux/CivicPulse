import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { gsap } from 'gsap'

/** Content that opens and closes by height with GSAP, so everything under it is pushed down or pulled up: the History reports (owner, 2026-11-27) and the solution cards (owner, 2026-11-30): 0.32 s, power2.out, the sidebar's curve; instant with reduced motion. They stay mounted until the closing ends, and `onOpened` runs once they have their full height. `still`: what is open from the start just shows, without opening (the sidebar's sections). */
export function Collapse({ open, onOpened, children, still = false }: { open: boolean; onOpened: (el: HTMLElement) => void; children: () => ReactNode; still?: boolean }) {
  const settled = useRef(still && open)
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)
  const box = useRef<HTMLDivElement>(null)
  const done = useRef(onOpened)
  useLayoutEffect(() => void (done.current = onOpened))
  useLayoutEffect(() => {
    const el = box.current
    if (!el || (settled.current && open)) return
    settled.current = false
    const duration = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 0.32
    const tween = open
      ? gsap.fromTo(el, { height: el.style.height ? el.offsetHeight : 0, opacity: el.style.opacity || 0 }, { height: () => el.scrollHeight, opacity: 1, duration, ease: 'power2.out', clearProps: 'height,opacity', onComplete: () => done.current(el) }) // a half-closed one reopens from where it is
      : gsap.to(el, { height: 0, opacity: 0, duration, ease: 'power2.out', onComplete: () => setMounted(false) })
    return () => void tween.kill()
  }, [open, mounted])
  return mounted ? (
    <div ref={box} className="overflow-hidden" inert={!open}>
      {children()}
    </div>
  ) : null
}
