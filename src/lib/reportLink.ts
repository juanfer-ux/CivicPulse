/** The calendar in a conversation and the map speak through here (owner, 2026-12-01): the Dashboard says which reports of the open recurrence can be opened and which one is, and takes picks; the calendar says which reports are pointed at. */
import { useSyncExternalStore } from 'react'

export interface ReportLink {
  /** The open recurrence's reports (none when no recurrence is open): only these answer to the calendar. */
  ids: string[]
  open: string | null
  /** Reports to light on the map, the recurrence's others dimmed. */
  preview: string[]
}

const NONE: string[] = []
let state: ReportLink = { ids: NONE, open: null, preview: NONE }
let pick: (id: string) => void = () => {}
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const setReportLink = (patch: Partial<ReportLink>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
export const previewReports = (ids: string[]) => {
  if (ids.length || state.preview.length) setReportLink({ preview: ids.length ? ids : NONE })
}
/** Opens a report as a click on its dot does; picking the open one closes it. */
export const pickReport = (id: string) => pick(id)
export const onPickReport = (handler: (id: string) => void) => { pick = handler }
export const useReportLink = () => useSyncExternalStore(subscribe, () => state)
