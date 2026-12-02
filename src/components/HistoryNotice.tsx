import type { ReactNode } from 'react'
import { ArrowsClockwise, Check, CircleHalf, Clock, PaperPlaneTilt, Prohibit, Question, UserCheck, type Icon } from '@phosphor-icons/react'
import { Avatar } from '@/components/ui/avatar'

export const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) // 24 h, no AM or PM (owner, 2026-11-07)

/** The date over the time, right aligned (Figma **Date**): the time is `caption` on a report row and in a notice. Figma: the column is 52 px; it grows for a longer date such as "20 Sept", which stays on one line. `time` `text-body-sm` is the older look. */
export function Stamp({ iso, time = 'text-caption' }: { iso: string; time?: string }) {
  return (
    <span className={`flex min-w-[52px] shrink-0 flex-col items-end whitespace-nowrap ${time === 'text-caption' ? 'px-1.5' : ''}`}>
      <span className="text-body text-(--fg-primary)">{day(iso)}</span>
      <span className={`${time} tabular-nums text-(--fg-secondary)`}>{clock(iso)}</span>
    </span>
  )
}

/** Figma **History Notification** (2026-11-28): one variant per intervention outcome and per status event. Green is only for a cleared road, so it never claims a success that did not happen. */
export const NOTICE: Record<string, { title: string; Icon: Icon; icon: string; text: string; line: string }> = {
  cleared: { title: 'Road Cleared', Icon: Check, icon: 'text-(--green-300)', text: 'text-(--green-500)', line: 'border-(--green-700)' },
  partial: { title: 'Partially Cleared', Icon: CircleHalf, icon: 'text-(--yellow-300)', text: 'text-(--yellow-500)', line: 'border-(--yellow-700)' },
  no_effect: { title: 'No Effect', Icon: Prohibit, icon: 'text-(--red-300)', text: 'text-(--red-500)', line: 'border-(--red-700)' },
  unknown: { title: 'Outcome Unknown', Icon: Question, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)', line: 'border-(--neutral-500)' },
  not_recorded: { title: 'Outcome Not Recorded', Icon: Clock, icon: 'text-(--neutral-200)', text: 'text-(--neutral-200)', line: 'border-(--neutral-500)' },
  resolved: { title: 'Resolved by operator', Icon: UserCheck, icon: 'text-(--blue-300)', text: 'text-(--blue-300)', line: 'border-(--blue-700)' }, // blue-500 is 3:1 on black, too faint
  reopened: { title: 'Reopened', Icon: ArrowsClockwise, icon: 'text-(--orange-300)', text: 'text-(--orange-500)', line: 'border-(--orange-700)' },
  case_sent: { title: 'Case Sent', Icon: PaperPlaneTilt, icon: 'text-(--blue-300)', text: 'text-(--blue-300)', line: 'border-(--blue-700)' }, // sent to the authority (simulated); nothing was done on the street yet
}

/**
 * The History Notification (owner's Figma, 2026-12-02): one row, 12 / 16 / 12 / 12 px, 16 px between the content and the date, `neutral-900`, a 1 px line in the status color (700 step) under it; no box. Content: the icon (2 px around, at the top), then the title over the description (no gap). `who` is an operator: an avatar and a name instead of a description. `date` is the Date block at the right; `children` come after it (the snackbar's buttons).
 */
export function HistoryNotice({ kind, note, who, date, step, className = '', children }: { kind: string; note?: string; who?: string; date: ReactNode; step?: string; className?: string; children?: ReactNode }) {
  const v = NOTICE[kind] ?? NOTICE.unknown
  return (
    <div data-step={step} className={`flex items-start gap-4 border-b bg-(--neutral-900) py-3 pr-4 pl-3 ${v.line} ${className}`}>
      <div className="flex min-w-0 flex-1 items-center gap-2"> {/* Notification Content */}
        <span className="flex items-start self-stretch p-0.5"><v.Icon className={`size-4 shrink-0 ${v.icon}`} aria-hidden /></span> {/* Icon */}
        <div className="flex min-w-0 flex-1 flex-col gap-1"> {/* Text Content: 4 px between the title and the description (Figma, 2026-12-02, newest) */}
          <p className={`text-body-sm-medium ${v.text}`}>{v.title}</p>
          {note && <p className="text-caption text-(--fg-secondary)">{note}</p>}
          {who && <p className="flex items-center gap-2 text-caption text-(--fg-secondary)"><Avatar name={who} />{who}</p>} {/* "Resolved by operator": the title says who */}
        </div>
      </div>
      {date}
      {children}
    </div>
  )
}
