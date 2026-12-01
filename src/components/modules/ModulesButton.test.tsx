import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ModulesButton } from '@/components/modules/ModulesButton'
import { ModulesProvider, useModules } from '@/components/modules/ModulesProvider'

function Add() {
  const { save } = useModules()
  return <button onClick={() => save('timeline')}>add</button>
}
const Screen = ({ conversation = 1, shown = true }: { conversation?: number; shown?: boolean }) => (
  <ModulesProvider conversation={conversation}>
    <Add />
    {shown && <ModulesButton />}
  </ModulesProvider>
)

describe('AI modules button', () => {
  afterEach(cleanup)
  const sparks = () => document.querySelectorAll('.ai-ring, .ai-spark').length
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
  it('does not sparkle again just because it reappears', () => {
    const view = render(<Screen />)
    fireEvent.click(screen.getByText('add'))
    view.rerender(<Screen shown={false} />)
    view.rerender(<Screen />)
    expect(sparks()).toBe(0)
  })
})
