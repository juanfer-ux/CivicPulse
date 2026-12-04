import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CaseActions } from '@/components/ProblemDetail'

vi.mock('@/lib/supabase', () => ({ supabase: {} })) // tests run without an .env

const row = () => screen.getByRole('button', { name: 'Close' }).parentElement!

describe('CaseActions', () => {
  it('spans the map for a recurrence and an incident alike', () => {
    const { rerender } = render(<CaseActions onClose={() => {}} onShowHistory={() => {}} />)
    expect(row().className).toContain('desk:left-(--col-left)')
    expect(screen.getByRole('button', { name: 'History' })).toBeInTheDocument()
    rerender(<CaseActions onClose={() => {}} />)
    expect(row().className).toContain('desk:left-(--col-left)')
  })
})
