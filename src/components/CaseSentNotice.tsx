import { useEffect, useState } from 'react'
import { CheckCircle, X } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

export const NOTICE_MS = 8000

/** The snackbar after a case is sent (owner, 2026-11-30): at the bottom of the map for 8 s, waiting while it is pointed at or focused. `onShowHistory` is offered while History is put away. */
export function CaseSentNotice({ to, onShowHistory }: { to?: string; onShowHistory?: () => void }) {
  const [open, setOpen] = useState(true)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (held) return
    const timer = window.setTimeout(() => setOpen(false), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [held])
  if (!open) return null
  return (
    <div className="sx-pop pointer-events-auto flex items-center gap-3 rounded-lg border border-(--neutral-500) bg-(--neutral-900) py-2 pr-2 pl-4 text-body-sm text-(--neutral-200) shadow-lg" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <CheckCircle weight="fill" className="size-5 shrink-0 text-(--green-400)" aria-hidden />
      <p><span className="text-body-sm-strong text-(--neutral-100)">Case sent</span> to {to} (simulated)</p>
      {onShowHistory && <Button size="sm" variant="outline" onClick={() => (onShowHistory(), setOpen(false))}>View in History</Button>}
      <Button size="icon" variant="ghost" className="size-8" aria-label="Dismiss" onClick={() => setOpen(false)}><X weight="regular" className="size-4" /></Button>
    </div>
  )
}
