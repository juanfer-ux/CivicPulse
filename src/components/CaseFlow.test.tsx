import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SolutionsTurn } from '@/components/CaseFlow'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'
import { DEMO_FACTS } from '@/lib/solutions'

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ can: () => true }) }))
const record = { locality_code: 17, category: 'parking', address: 'Cl 12B #3-30', reference: 'PR-00097', occurrences: 10, returns: 9, from: '2026-09-16T17:00:00Z', to: '2026-11-25T17:00:00Z', incidentIds: [] }

function Added() {
  const { saved, save } = useModules()
  return <button onClick={() => save('timeline')}>{saved.join() || 'none'}</button>
}

describe('prototype reset (owner, 2026-11-30)', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })
  it('forgets the added AI module in another conversation', () => {
    const view = render(<ModulesProvider conversation={1}><Added /></ModulesProvider>)
    fireEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button').textContent).toBe('timeline')
    view.rerender(<ModulesProvider conversation={2}><Added /></ModulesProvider>)
    expect(screen.getByRole('button').textContent).toBe('none')
  })
  it('tells History about a sent case and takes it back when the conversation is left', async () => {
    vi.useFakeTimers()
    Element.prototype.scrollIntoView = () => {}
    const heard: unknown[] = []
    const listen = (e: Event) => heard.push((e as CustomEvent).detail)
    window.addEventListener('civic:case', listen)
    const view = render(<SolutionsTurn text="Three options" solutions={{ problemId: 'p1', facts: DEMO_FACTS, record }} picked={1} onPick={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Create case' }))
    await act(() => vi.advanceTimersByTimeAsync(3000))
    fireEvent.click(screen.getByRole('button', { name: 'Approve and send' }))
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(heard).toEqual([]) // not before it is sent
    await act(() => vi.advanceTimersByTimeAsync(3000))
    expect(heard).toEqual([expect.objectContaining({ problemId: 'p1', kind: 'case_sent', to: 'Secretaría Distrital de Movilidad' })])
    view.unmount()
    expect(heard.at(-1)).toBeNull()
    window.removeEventListener('civic:case', listen)
  })
})
