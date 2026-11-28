/** A conversation with the agent. `onCase`: it was started while a recurrence or an incident was open, so it belongs to that case and is not listed under Investigations. */
export type Chat<T> = { id: number; turns: T[]; onCase?: boolean }

/** Edits a conversation's turns. Only its first question decides where it belongs: an investigation asked about a case later stays an investigation (owner, 2026-11-28). */
export const editChat = <T>(c: Chat<T>, edit: (turns: T[]) => T[], caseOpen: boolean): Chat<T> => ({ ...c, onCase: c.onCase || (caseOpen && !c.turns.length), turns: edit(c.turns) })

/** The sidebar's Investigations: conversations that started on no case, with at least one question. */
export const investigationsOf = <T>(chats: Chat<T>[]) => chats.filter((c) => c.turns.length && !c.onCase)
