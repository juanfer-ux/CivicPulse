/** The rows both default modules draw, styled as the landing sidebar's "Top recurring spots": a name, a value, a 4 px bar against the biggest and a line under it. In the bottom strip they sit in two columns. */
export function ModuleRows({ label, rows, shape }: { label: string; shape: string; rows: { key: string; name: string; value: string; share: number; note: string }[] }) {
  return (
    <ul aria-label={label} className={`grid content-start gap-x-6 gap-y-3 ${shape === '4:2' ? 'grid-cols-2' : 'grid-cols-1'}`}>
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
