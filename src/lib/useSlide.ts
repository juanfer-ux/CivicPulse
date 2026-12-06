import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

/** Slides an element in from / out to the right edge with GSAP (owner, 2026-12-05: the Chart Sidebar and the Filters panel take turns). `delay` waits for the other panel to leave first. An element that appears later (it mounts when the data arrives) is placed at once, without animation. Use the returned function as the element's `ref`. */
export function useSlide<T extends HTMLElement>(shown: boolean, delay = 0) {
  const [el, setEl] = useState<T | null>(null)
  const placed = useRef<T | null>(null)
  const wait = useRef(delay)
  useLayoutEffect(() => { wait.current = delay }) // read when `shown` flips; a later render with another delay must not restart the tween
  useLayoutEffect(() => {
    if (!el) return
    const xPercent = shown ? 0 : 100
    if (placed.current !== el) { placed.current = el; gsap.set(el, { xPercent }); return }
    gsap.to(el, { xPercent, duration: 0.3, delay: wait.current, ease: 'power2.out', overwrite: true })
  }, [el, shown])
  return setEl
}
