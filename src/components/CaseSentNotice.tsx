import { useEffect, useState } from 'react'
import { X } from '@phosphor-icons/react'
import { HistoryNotice, Stamp } from '@/components/HistoryNotice'
import { Button } from '@/components/ui/button'

export const NOTICE_MS = 8000

/** The snackbar after a case is sent (owner, 2026-11-30): at the bottom of the map for 8 s, waiting while it is pointed at or focused. `onShowHistory` is offered while History is put away. */
export function CaseSentNotice({ to, by, onShowHistory }: { to?: string; by?: string; onShowHistory?: () => void }) {
  const [open, setOpen] = useState(true)
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (held) return
    const timer = window.setTimeout(() => setOpen(false), NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [held])
  const [sentAt] = useState(() => new Date().toISOString())
  if (!open) return null
  return (
    <div role="status" className="sx-pop pointer-events-auto flex w-[420px] max-w-full overflow-hidden rounded-lg border border-(--neutral-500) shadow-lg" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      {/* A test (owner, 2026-12-02): the snackbar is a History Notification, the same row and style: "Case Sent", who it went to, the date, and the two buttons at its end */}
      <HistoryNotice kind="case_sent" note={`To ${to} (simulated)`} who={by} date={<Stamp iso={sentAt} pad="px-1.5" />} className="flex-1">
        {onShowHistory && <Button size="sm" variant="outline" onClick={() => (onShowHistory(), setOpen(false))}>View in History</Button>}
        <Button size="icon" variant="ghost" className="-mt-1 -mr-2 size-8" aria-label="Dismiss" onClick={() => setOpen(false)}><X weight="regular" className="size-4" /></Button>
      </HistoryNotice>
    </div>
  )
}
