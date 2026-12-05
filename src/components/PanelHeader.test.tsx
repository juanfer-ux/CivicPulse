import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PanelHeader } from '@/components/PanelHeader'

const recurrence = { id: 'p', title: 'Parked vehicles', category: 'Obstructive Parking', address: 'Cl 12B #3-30', status: 'active' as const, reference: 'PR-00097', locality: 'La Candelaria' }
const title = () => screen.getByRole('heading', { level: 2 }).textContent

describe('PanelHeader (phone title)', () => {
  it("shows only the open case's street, or New Investigation", () => {
    const { rerender } = render(<PanelHeader recurrence={recurrence} incident={null} />)
    expect(title()).toBe('Cl 12B #3-30')
    expect(screen.queryByText(/PR-00097|Active/)).toBeNull()
    rerender(<PanelHeader recurrence={null} incident={null} />)
    expect(title()).toBe('New Investigation')
  })
})
