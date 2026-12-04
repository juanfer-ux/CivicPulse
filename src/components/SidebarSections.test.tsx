import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SidebarSections } from '@/components/SidebarSections'
import { arrange, moveTo } from '@/lib/sections'

const sections = ['Overview', 'Reports', 'History'].map((title) => ({ id: title, title, icon: 'history' as const, body: <p>{title} body</p> }))
const titles = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)

describe('sidebar sections', () => {
  it('orders and moves', () => {
    expect(moveTo(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b'])
    expect(moveTo(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a'])
    expect(arrange([{ id: 'a' }, { id: 'b' }, { id: 'new' }], ['b', 'a']).map((s) => s.id)).toEqual(['b', 'a', 'new'])
  })
  it('keeps every section open until its title closes it, moves it with the arrows, and remembers both for the next recurrence', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // reduced motion: the animation is instant
    const { unmount } = render(<SidebarSections sections={sections} />)
    expect(screen.getByText('Overview body')).toBeInTheDocument() // all of them are open
    expect(screen.getByText('Reports body')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reports' }))
    await waitFor(() => expect(screen.queryByText('Reports body')).toBeNull()) // closing one leaves the others
    expect(screen.getByText('Overview body')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reports' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move History/ }), { key: 'ArrowUp' })
    expect(titles()).toEqual(['Overview', 'History', 'Reports'])
    expect(screen.getByRole('status')).toHaveTextContent('History moved to position 2 of 3.')
    unmount()
    render(<SidebarSections sections={sections} />)
    expect(titles()).toEqual(['Overview', 'History', 'Reports'])
    expect(screen.queryByText('Reports body')).toBeNull() // kept closed
    fireEvent.click(screen.getByRole('button', { name: 'Reports' }))
    expect(screen.getByText('Reports body')).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
