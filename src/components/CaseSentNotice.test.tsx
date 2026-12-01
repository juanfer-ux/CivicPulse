import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CaseSentNotice, NOTICE_MS } from '@/components/CaseSentNotice'

describe('case sent notice', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })
  it('says who it went to, waits while pointed at, then leaves', () => {
    vi.useFakeTimers()
    render(<CaseSentNotice to="the authority" />)
    const note = screen.getByText('Case sent').closest('div')!
    expect(note.textContent).toContain('to the authority (simulated)')
    fireEvent.pointerEnter(note)
    act(() => void vi.advanceTimersByTime(NOTICE_MS * 2))
    expect(screen.queryByText('Case sent')).not.toBeNull()
    fireEvent.pointerLeave(note)
    act(() => void vi.advanceTimersByTime(NOTICE_MS))
    expect(screen.queryByText('Case sent')).toBeNull()
  })
  it('opens History and closes', () => {
    const show = vi.fn()
    render(<CaseSentNotice to="x" onShowHistory={show} />)
    fireEvent.click(screen.getByRole('button', { name: 'View in History' }))
    expect(show).toHaveBeenCalled()
    expect(screen.queryByText('Case sent')).toBeNull()
  })
})
