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
  it('keeps exactly one section open, moves it with the arrows, and remembers both for the next recurrence', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // reduced motion: the animation is instant
    const { unmount } = render(<SidebarSections sections={sections} />)
    expect(screen.getByText('Overview body')).toBeInTheDocument() // the first one is open, the others are only titles
    expect(screen.queryByText('Reports body')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Reports' }))
    await waitFor(() => expect(screen.queryByText('Overview body')).toBeNull()) // opening one closes the other
    expect(screen.getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Reports' }))
    expect(screen.getByText('Reports body')).toBeInTheDocument() // the open one stays open: there is always one
    fireEvent.keyDown(screen.getByRole('button', { name: /^Move History/ }), { key: 'ArrowUp' })
    expect(titles()).toEqual(['Overview', 'History', 'Reports'])
    expect(screen.getByRole('status')).toHaveTextContent('History moved to position 2 of 3.')
    unmount()
    render(<SidebarSections sections={sections} />)
    expect(titles()).toEqual(['Overview', 'History', 'Reports'])
    expect(screen.getByText('Reports body')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }))
    expect(screen.getByText('Overview body')).toBeInTheDocument()
    expect(screen.queryByText('Reports body')).toBeNull()
    vi.unstubAllGlobals()
  })
})
