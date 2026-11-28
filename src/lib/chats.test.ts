import { describe, expect, it } from 'vitest'
import { editChat, investigationsOf, type Chat } from '@/lib/chats'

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
