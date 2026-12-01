import { describe, expect, it } from 'vitest'
import { editChat, investigationsOf, moveLastTurn, type Chat } from '@/lib/chats'

const ask = (t: string[]) => [...t, 'question']
const empty: Chat<string> = { id: 1, turns: [] }

describe('conversations', () => {
  it('does not list a conversation started on a recurrence or an incident, even after the case is closed', () => {
    const onCase = editChat(empty, ask, true)
    expect(investigationsOf([onCase])).toEqual([])
    expect(investigationsOf([editChat(onCase, ask, false)])).toEqual([])
  })
  it('keeps a conversation started on no case as an investigation, even if a case is opened later', () => {
    const free = editChat(empty, ask, false)
    expect(investigationsOf([editChat(free, ask, true), empty])).toHaveLength(1)
  })
})

describe('moveLastTurn', () => {
  it('moves the last turn to a new investigation and drops a case conversation left empty', () => {
    const cases: Chat<string>[] = [{ id: 1, turns: ['about it', 'city-wide'], onCase: true }]
    const moved = moveLastTurn(cases, 1, 9)
    expect(moved).toEqual([{ id: 1, turns: ['about it'], onCase: true }, { id: 9, turns: ['city-wide'] }])
    expect(investigationsOf(moved).map((c) => c.id)).toEqual([9])
    expect(moveLastTurn([{ id: 1, turns: ['city-wide'], onCase: true }], 1, 9)).toEqual([{ id: 9, turns: ['city-wide'] }])
  })
})

