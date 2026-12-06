import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

/** Slides an element in from / out to the right edge with GSAP (owner, 2026-12-05: the Chart Sidebar and the Filters panel take turns). `delay` waits for the other panel to leave first. No animation on the first render. */
export function useSlide<T extends HTMLElement>(shown: boolean, delay = 0) {
  const ref = useRef<T>(null)
  const first = useRef(true)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const xPercent = shown ? 0 : 100
    if (first.current) { first.current = false; gsap.set(el, { xPercent }); return }
    gsap.to(el, { xPercent, duration: 0.3, delay, ease: 'power2.out', overwrite: true })
  }, [shown, delay])
  return ref
}
