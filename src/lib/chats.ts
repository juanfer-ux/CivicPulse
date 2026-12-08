/** A conversation with the agent. `onCase`: it was started while a recurrence or an incident was open, so it belongs to that case and is not listed under Investigations. */
export type Chat<T> = { id: number; turns: T[]; onCase?: boolean }

/** Edits a conversation's turns. Only its first question decides where it belongs: an investigation asked about a case later stays an investigation (owner, 2026-11-28). */
export const editChat = <T>(c: Chat<T>, edit: (turns: T[]) => T[], caseOpen: boolean): Chat<T> => ({ ...c, onCase: c.onCase || (caseOpen && !c.turns.length), turns: edit(c.turns) })

/** The sidebar's Investigations: conversations that started on no case, with at least one question. */
export const investigationsOf = <T>(chats: Chat<T>[]) => chats.filter((c) => c.turns.length && !c.onCase)

/** An answer that draws incidents on the map closes the open case, whose conversation goes with it: its last turn starts a new investigation (conversation `id`) instead of being lost (owner, 2026-12-01). */
export const moveLastTurn = <T>(chats: Chat<T>[], from: number, id: number): Chat<T>[] => {
  const turn = chats.find((c) => c.id === from)?.turns.at(-1)
  if (!turn) return chats
  const left = chats.map((c) => (c.id === from ? { ...c, turns: c.turns.slice(0, -1) } : c))
  return [...left.filter((c) => c.id !== from || c.turns.length), { id, turns: [turn] }]
}

/** The map is for "where" (owner, 2026-12-08): an answer about when, or a comparison of periods, draws nothing until its "Show on map" button is pressed. */
export const drawsOnMap = (a: { chart?: string }) => a.chart !== 'time' && a.chart !== 'period'
