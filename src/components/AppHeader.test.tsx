import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AppHeader } from '@/components/AppHeader'

const recurrence = { id: 'p', title: 'Parked vehicles', category: 'Obstructive Parking', address: 'Cl 12B #3-30', status: 'active' as const, reference: 'PR-00097', locality: 'La Candelaria' }
const incident = { id: 'i', title: 'Car on the ramp', category: 'Illegal Dumping', address: 'Cra 9 #11-20', reference: 'DMP-0007', locality: 'Suba', group: 'pending' as const }
const title = () => screen.getByRole('heading', { level: 2 }).textContent

describe('AppHeader', () => {
  it("names the open case's street, reference, locality, category and status", () => {
    const { rerender } = render(<AppHeader recurrence={recurrence} incident={null} onBack={() => {}} />)
    expect(title()).toBe('Cl 12B #3-30')
    for (const text of ['PR-00097 · La Candelaria', 'Obstructive Parking', 'Active']) expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.queryByText('All localities')).toBeNull()
    rerender(<AppHeader recurrence={null} incident={incident} onBack={() => {}} />)
    expect(title()).toBe('Cra 9 #11-20')
    expect(screen.getByText('Pending')).toBeInTheDocument()
  })
  it('with nothing open shows only the locality selector, no title', () => {
    render(<AppHeader recurrence={null} incident={null} onBack={() => {}} />)
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByText('All localities')).toBeInTheDocument()
  })
  it('has a Back arrow only with a case open; it asks to go back to the landing', () => {
    const onBack = vi.fn()
    const { rerender } = render(<AppHeader recurrence={recurrence} incident={null} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to New investigation' }))
    expect(onBack).toHaveBeenCalledTimes(1)
    rerender(<AppHeader recurrence={null} incident={null} onBack={onBack} />)
    expect(screen.queryByRole('button', { name: /Back/ })).toBeNull()
    expect(screen.getByRole('button', { name: /side panel/ })).toBeInTheDocument() // the right-sidebar button is at the far right on the landing too (owner's Figma, 2026-12-05)
  })
})
