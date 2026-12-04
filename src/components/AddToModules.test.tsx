import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'
import { AddToModules } from '@/components/AddToModules'

const Open = () => <output>{String(useModules().sidebarOpen)}</output>
const Saved = () => <output data-testid="saved">{useModules().saved.join()}</output>

describe('Add to my AI modules', () => {
  afterEach(cleanup)
  it('confirms in place, then a cue opens the AI modules and goes away', () => {
    render(<ModulesProvider conversation={1}><AddToModules /><Open /></ModulesProvider>)
    expect(screen.queryByText('See it in AI modules')).toBeNull()
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Add to my AI modules' }))
    expect(screen.queryByRole('button', { name: 'Added to my AI modules' })).toBeNull() // sequential: the line and the map's celebration go first
    act(() => { vi.advanceTimersByTime(3300) })
    vi.useRealTimers()
    expect(screen.getByRole('button', { name: 'Added to my AI modules' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'See it in AI modules' }))
    expect(screen.getByText('true')).toBeTruthy()
    expect(screen.queryByText('See it in AI modules')).toBeNull()
  })
  it('hides the AI modules when the open case is left', () => {
    const Case = () => { const m = useModules(); return <><button onClick={() => m.setOpen({ id: 'p1', kind: 'recurrence' })}>open</button><button onClick={() => m.setOpen({ id: null, kind: null })}>leave</button><button onClick={m.toggleSidebar}>modules</button></> }
    render(<ModulesProvider conversation={1}><Case /><Open /></ModulesProvider>)
    fireEvent.click(screen.getByText('open'))
    fireEvent.click(screen.getByText('modules'))
    expect(screen.getByText('true')).toBeTruthy()
    fireEvent.click(screen.getByText('leave'))
    expect(screen.getByText('false')).toBeTruthy()
  })
  it('adds every chart as its own module, whatever was added before', () => {
    render(<ModulesProvider conversation={1}><AddToModules view="time" /><AddToModules view="vehicles" /><Saved /></ModulesProvider>)
    const [time, vehicles] = screen.getAllByRole('button', { name: 'Add to my AI modules' })
    fireEvent.click(time)
    expect(screen.getByTestId('saved').textContent).toBe('timeline-time')
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to my AI modules' }).find((b) => b !== time && b.getAttribute('aria-disabled') !== 'true') ?? vehicles)
    expect(screen.getByTestId('saved').textContent).toBe('timeline-time,timeline-vehicles')
  })
})
