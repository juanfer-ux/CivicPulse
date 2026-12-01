import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PanelHeader } from '@/components/PanelHeader'

const recurrence = { id: 'p', title: 'Parked vehicles', category: 'Obstructive Parking', address: 'Cl 12B #3-30', status: 'active' as const, reference: 'PR-00097', locality: 'La Candelaria' }
const incident = { id: 'i', title: 'Car on the ramp', category: 'Illegal Dumping', address: 'Cra 9 #11-20', reference: 'DMP-0007', locality: 'Suba', group: 'pending' as const }
const title = () => screen.getByRole('heading', { level: 2 }).textContent

describe('PanelHeader', () => {
  it("shows only the open case's street", () => {
    const { rerender } = render(<PanelHeader recurrence={recurrence} incident={null} />)
    expect(title()).toBe('Cl 12B #3-30')
    expect(screen.queryByText(/PR-00097|All localities|Active/)).toBeNull()
    rerender(<PanelHeader recurrence={null} incident={incident} />)
    expect(title()).toBe('Cra 9 #11-20')
  })
  it('with nothing open says New Investigation, with the place', () => {
    render(<PanelHeader recurrence={null} incident={null} />)
    expect(title()).toBe('New Investigation')
    expect(screen.getByText('All localities')).toBeInTheDocument()
  })
})
