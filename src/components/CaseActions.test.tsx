import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CaseActions } from '@/components/ProblemDetail'

vi.mock('@/lib/supabase', () => ({ supabase: {} })) // tests run without an .env

const row = () => screen.getByRole('button', { name: 'Close' }).parentElement!

describe('CaseActions', () => {
  it('spans the map for a recurrence, and stays a corner group for an incident', () => {
    const { rerender } = render(<CaseActions split onClose={() => {}} onShowHistory={() => {}} />)
    expect(row().className).toContain('desk:left-[calc(var(--col-left)+12px)]')
    expect(screen.getByRole('button', { name: 'History' })).toBeInTheDocument()
    rerender(<CaseActions onClose={() => {}} />)
    expect(row().className).not.toContain('desk:left-')
  })
})
