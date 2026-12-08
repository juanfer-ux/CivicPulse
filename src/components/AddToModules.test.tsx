import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'
import { AddToModules } from '@/components/AddToModules'
import { ModulesButton } from '@/components/modules/ModulesButton'
import { MODULES } from '@/lib/modules'

const Saved = () => <output data-testid="saved">{useModules().saved.join()}</output>

describe('Add to my AI modules', () => {
  afterEach(cleanup)
  it('confirms in place, then a cue opens the shelf of the AI modules button, which holds the new module', () => {
    const Case = () => { const { setOpen } = useModules(); return <button onClick={() => setOpen({ id: 'p1', kind: 'recurrence' })}>open</button> }
    render(<ModulesProvider conversation={1} by="Laura Gómez"><Case /><AddToModules /><ModulesButton /></ModulesProvider>)
    fireEvent.click(screen.getByText('open'))
    expect(screen.queryByText('See it in AI modules')).toBeNull()
    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'Add to my AI modules' }))
    expect(screen.queryByRole('button', { name: 'Added to my AI modules' })).toBeNull() // sequential: the line and the map's celebration go first
    act(() => { vi.advanceTimersByTime(3300) })
    vi.useRealTimers()
    fireEvent.click(screen.getByRole('button', { name: 'See it in AI modules' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'My AI modules' }))
    const [newest] = screen.getAllByRole('button', { name: / to the map$/ })
    expect(newest.getAttribute('aria-label')).toBe(`Add ${MODULES['timeline-calendar'].title} to the map`)
    expect(screen.getByText('Laura')).toBeTruthy() // who added it, and when
    expect(screen.getAllByText('Built in')).toHaveLength(2) // the defaults
    fireEvent.click(newest)
    expect(screen.getByRole('button', { name: 'Added to my AI modules' })).toBeTruthy()
    expect(screen.queryByText('See it in AI modules')).toBeNull()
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
