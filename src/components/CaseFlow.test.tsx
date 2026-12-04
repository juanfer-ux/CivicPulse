import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SEND_MS } from '@/components/CaseCard'
import { SolutionsTurn } from '@/components/CaseFlow'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'
import { DEMO_FACTS } from '@/lib/solutions'

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ can: () => true }) }))
const record = { locality_code: 17, category: 'parking', address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: '2026-09-16T17:00:00Z', to: '2026-11-25T17:00:00Z', incidentIds: [] }

function Added() {
  const { saved, save } = useModules()
  return <button onClick={() => save('timeline-calendar')}>{saved.join() || 'none'}</button>
}

describe('prototype reset (owner, 2026-11-30)', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })
  it('forgets the added AI module in another conversation', () => {
    const view = render(<ModulesProvider conversation={1}><Added /></ModulesProvider>)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button').textContent).toBe('timeline-calendar')
    view.rerender(<ModulesProvider conversation={2}><Added /></ModulesProvider>)
    expect(screen.getByRole('button').textContent).toBe('none')
  })
  it('tells History about a sent case and keeps it when the conversation is left', async () => {
    vi.useFakeTimers()
    Element.prototype.scrollIntoView = () => {}
    const heard: unknown[] = []
    const listen = (e: Event) => heard.push((e as CustomEvent).detail)
    window.addEventListener('civic:case', listen)
    const view = render(<SolutionsTurn text="Three options" solutions={{ problemId: 'p1', facts: DEMO_FACTS, record }} picked={1} onPick={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create case' }))
    await act(() => vi.advanceTimersByTimeAsync(3000))
    fireEvent.click(screen.getByRole('button', { name: 'Approve and send' }))
    expect(heard).toEqual([]) // not before it is sent
    await act(() => vi.advanceTimersByTimeAsync(SEND_MS + 500))
    expect(heard).toEqual([expect.objectContaining({ problemId: 'p1', kind: 'case_sent', to: 'Secretaría Distrital de Movilidad' })])
    expect(screen.getByText(/case is now with Secretaría Distrital de Movilidad/)).toBeTruthy() // the agent answers once it is sent
    view.unmount()
    expect(heard.at(-1)).not.toBeNull() // the sent case outlives the conversation (owner, 2026-12-02)
    window.removeEventListener('civic:case', listen)
  })
  it('asks for the wide panel while a case is made and gives it back when it is sent', async () => {
    vi.useFakeTimers()
    Element.prototype.scrollIntoView = () => {}
    const wide: boolean[] = []
    const listen = (e: Event) => wide.push((e as CustomEvent<boolean>).detail)
    window.addEventListener('case-wide', listen)
    render(<SolutionsTurn text="Three options" solutions={{ problemId: 'p1', facts: DEMO_FACTS, record }} picked={1} onPick={() => {}} />)
    expect(wide.at(-1)).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Create case' }))
    expect(wide.at(-1)).toBe(true)
    await act(() => vi.advanceTimersByTimeAsync(3000))
    fireEvent.click(screen.getByRole('button', { name: 'Approve and send' }))
    await act(() => vi.advanceTimersByTimeAsync(SEND_MS + 500))
    expect(wide.at(-1)).toBe(false)
    window.removeEventListener('case-wide', listen)
  })
  it('takes a send back while it waits', async () => {
    vi.useFakeTimers()
    Element.prototype.scrollIntoView = () => {}
    const heard: unknown[] = []
    const listen = (e: Event) => heard.push((e as CustomEvent).detail)
    window.addEventListener('civic:case', listen)
    render(<SolutionsTurn text="Three options" solutions={{ problemId: 'p1', facts: DEMO_FACTS, record }} picked={1} onPick={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create case' }))
    await act(() => vi.advanceTimersByTimeAsync(3000))
    fireEvent.click(screen.getByRole('button', { name: 'Approve and send' }))
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await act(() => vi.advanceTimersByTimeAsync(SEND_MS * 2))
    expect(heard).toEqual([]) // nothing went out
    expect(screen.getByRole('button', { name: 'Approve and send' })).toBeTruthy() // back to the draft
    window.removeEventListener('civic:case', listen)
  })
})
