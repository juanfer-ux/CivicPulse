import { useCallback, useState } from 'react'
import { stripColumns } from '@/lib/modules'
/** The rows both default modules draw, styled as the landing sidebar's "Top recurring spots": a name, a value, a 4 px bar against the biggest and a line under it. In the bottom strip they take as many columns as `stripColumns` gives for the width. */
export function ModuleRows({ label, rows, shape }: { label: string; shape: string; rows: { key: string; name: string; value: string; share: number; note: string }[] }) {
  const strip = shape === '4:2'
  const [width, setWidth] = useState(0)
  const watch = useCallback((el: HTMLUListElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  return (
    <ul ref={watch} aria-label={label} className="grid max-h-full content-start gap-x-6 gap-y-3 overflow-y-auto" style={{ gridTemplateColumns: `repeat(${strip ? stripColumns(width, rows.length, 240) : 1}, minmax(0, 1fr))` }}>
      {rows.map((r) => (
        <li key={r.key} className="flex min-w-0 flex-col gap-1.5">
          <span className="flex items-baseline gap-2 text-body-sm">
            <span className="min-w-0 flex-1 truncate text-(--fg-secondary)">{r.name}</span>
            <span className="text-body-sm-medium tabular-nums text-(--fg-primary)">{r.value}</span>
          </span>
          <span className="block h-1 w-full rounded-[1.5px] bg-(--neutral-800)" aria-hidden><span className="block h-full rounded-[1px] bg-(--neutral-300)" style={{ width: `${r.share * 100}%` }} /></span>
          <span className="truncate text-caption text-(--fg-tertiary)">{r.note}</span>
        </li>
      ))}
    </ul>
  )
}
