import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppHeader, CaseTitleRow } from '@/components/AppHeader'

const recurrence = { id: 'p', title: 'Parked vehicles', category: 'Obstructive Parking', address: 'Cl 12B #3-30', status: 'active' as const, reference: 'PR-00097', locality: 'La Candelaria' }
const incident = { id: 'i', title: 'Car on the ramp', category: 'Illegal Dumping', address: 'Cra 9 #11-20', reference: 'DMP-0007', locality: 'Suba', group: 'pending' as const }

describe('AppHeader', () => {
  it('never names the case: with a case open only the side button, no Back', () => {
    render(<AppHeader recurrence={recurrence} incident={null} />)
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByText('All localities')).toBeNull()
    expect(screen.getByRole('button', { name: /side panel/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Back/ })).toBeNull()
  })
  it("the agent panel's title row names the case's street, reference, locality, category and status", () => {
    const { rerender, container } = render(<CaseTitleRow recurrence={recurrence} incident={null} />)
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Cl 12B #3-30')
    for (const text of ['PR-00097 · La Candelaria', 'Obstructive Parking', 'Active']) expect(screen.getByText(text)).toBeInTheDocument()
    rerender(<CaseTitleRow recurrence={null} incident={incident} />)
    expect(screen.getByText('Pending')).toBeInTheDocument()
    rerender(<CaseTitleRow recurrence={null} incident={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
