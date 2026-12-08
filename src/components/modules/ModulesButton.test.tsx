import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ModulesButton } from '@/components/modules/ModulesButton'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'

function Add() {
  const { save } = useModules()
  return <button onClick={() => save('timeline-calendar')}>add</button>
}
const Screen = ({ conversation = 1, shown = true }: { conversation?: number; shown?: boolean }) => (
  <ModulesProvider conversation={conversation}>
    <Add />
    {shown && <ModulesButton />}
  </ModulesProvider>
)

describe('AI modules button', () => {
  afterEach(cleanup)
  const sparks = () => document.querySelectorAll('.ai-spark').length
  it('sparkles when a module is added, not before, and again in another conversation', () => {
    const view = render(<Screen />)
    expect(sparks()).toBe(0)
    fireEvent.click(screen.getByText('add'))
    expect(sparks()).toBeGreaterThan(1)
    view.rerender(<Screen conversation={2} />)
    expect(sparks()).toBe(0)
    fireEvent.click(screen.getByText('add'))
    expect(sparks()).toBeGreaterThan(1)
  })
  it('says what happened in a callout, with many sparks and the star still', () => {
    render(<Screen />)
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByText('add'))
    expect(screen.getByRole('status').textContent).toContain('Added to your AI modules')
    expect(sparks()).toBeGreaterThan(40)
    expect(document.querySelector('.ai-star, .ai-ring')).toBeNull()
  })
  it('grows the focused card into a thumbnail of the module, without a click', () => {
    function Open() { const { setOpen } = useModules(); return <button onClick={() => setOpen({ id: 'p', kind: 'recurrence' })}>open</button> }
    render(<ModulesProvider conversation={1}><Open /><ModulesButton preview={(type) => <p>thumbnail {type}</p>} /></ModulesProvider>)
    fireEvent.click(screen.getByText('open'))
    expect(screen.queryByText(/thumbnail/)).toBeNull()
    fireEvent.focus(screen.getByLabelText('Add Nearby recurrences to the map'))
    expect(screen.getByText('thumbnail nearby')).toBeTruthy()
  })
  it('does not sparkle again just because it reappears', () => {
    const view = render(<Screen />)
    fireEvent.click(screen.getByText('add'))
    view.rerender(<Screen shown={false} />)
    view.rerender(<Screen />)
    expect(sparks()).toBe(0)
  })
})
