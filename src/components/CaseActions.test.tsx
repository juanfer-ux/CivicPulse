import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CaseActions, RecurrenceOverview } from '@/components/ProblemDetail'
import type { ProblemDetailData, ProblemRow } from '@/lib/problems'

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

describe('RecurrenceOverview actions', () => {
  const problem = { occurrences_n: 1, recurrences_n: 0, reports_n: 1, interventions_n: 0, last_seen: null, first_seen: null } as unknown as ProblemRow
  const detail = (events: unknown[]) => ({ incidents: [], events } as unknown as ProblemDetailData)
  it('has no "Create case" in the Overview; once a case is sent it offers "View sent case"', () => {
    const { rerender } = render(<RecurrenceOverview problem={problem} detail={detail([])} />)
    expect(screen.queryByRole('button', { name: 'Create case' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Ask the agent' })).toBeInTheDocument()
    rerender(<RecurrenceOverview problem={problem} detail={detail([{ kind: 'case_sent', created_at: '2026-12-04T10:00:00Z', to: 'Police' }])} />)
    expect(screen.getByRole('button', { name: 'View sent case' })).toBeInTheDocument()
  })
})

describe('right panel toggle', () => {
  it('is off without the modules provider, like the AI modules button', () => {
    render(<CaseActions onClose={() => {}} />)
    expect(screen.queryByRole('button', { name: /side panel/ })).toBeNull()
  })
})
