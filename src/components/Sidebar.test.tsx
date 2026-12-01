import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { gsap } from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Sidebar, shownRecurrences, widthFor } from '@/components/Sidebar'
import { setRailSlot } from '@/lib/railSlot'

// Radix ScrollArea (the lists) needs ResizeObserver, which jsdom lacks.
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }

vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ profile: { full_name: 'Ada Admin' }, session: { user: { email: 'ada@example.com' } }, signOut: vi.fn() }),
}))

const baseProps = {
  initialCollapsed: false, // the sidebar starts collapsed; these tests need its lists and "+" buttons in the DOM
  chats: [{ id: 1, title: 'Existing investigation' }],
  activeId: 1,
  onPick: vi.fn(),
  onNew: vi.fn(),
  cases: [],
  onNewCase: vi.fn(),
  recurrences: [{ id: 'p1', title: 'Parque La Serena, costado norte', status: 'active' as const, reference: 'PR-00088' }],
  incidents: [{ id: 'i1', title: 'Access ramp obstruction', reference: 'CP-00200', group: 'pending' as const }],
  chatItems: [{ title: 'A question', ids: ['p1', 'i1'] }], // only what a conversation touched is listed
}

describe('Sidebar — creating investigations and cases', () => {
  it('creates a new investigation', async () => {
    const user = userEvent.setup()
    const onNew = vi.fn()
    render(<Sidebar {...baseProps} onNew={onNew} />)

    const buttons = screen.getAllByRole('button', { name: 'New investigation' }) // the Explore row and the plus in the Investigations title
    expect(buttons).toHaveLength(2)
    for (const b of buttons) await user.click(b)
    expect(onNew).toHaveBeenCalledTimes(2)
  })

  it('creates a new case', async () => {
    const user = userEvent.setup()
    const onNewCase = vi.fn()
    render(<Sidebar {...baseProps} onNewCase={onNewCase} />)

    await user.click(screen.getByRole('button', { name: 'New recurrence' }))
    expect(onNewCase).toHaveBeenCalledTimes(1)
  })

  it('picks an existing investigation from the list', async () => {
    const user = userEvent.setup()
    const onPick = vi.fn()
    render(<Sidebar {...baseProps} chats={[{ id: 1, title: 'Existing investigation' }, { id: 2, title: 'Another one' }]} onPick={onPick} />)

    await user.click(screen.getByText('Another one'))
    expect(onPick).toHaveBeenCalledWith(2)
  })

  it('Explore takes you to the agent landing: it starts a new investigation', async () => {
    const user = userEvent.setup()
    const onNew = vi.fn()
    render(<Sidebar {...baseProps} onNew={onNew} />)

    await user.click(screen.getAllByRole('button', { name: 'New investigation' })[0])
    expect(onNew).toHaveBeenCalledTimes(1)
  })

  it('Explore is selected (aria-current) on the landing page and only there', () => {
    const { rerender } = render(<Sidebar {...baseProps} exploring />)
    expect(screen.getAllByRole('button', { name: 'New investigation' })[0]).toHaveAttribute('aria-current', 'page')
    rerender(<Sidebar {...baseProps} exploring={false} />)
    expect(screen.getAllByRole('button', { name: 'New investigation' })[0]).not.toHaveAttribute('aria-current')
  })

  it('names a recurrence by its address on the first line, with the type on the second', () => {
    render(<Sidebar {...baseProps} recurrences={[{ ...baseProps.recurrences[0], title: 'Obstructive Parking - Cl 72', address: 'Cl 72 #24-30', category: 'Obstructive Parking' }]} />)
    expect(screen.getByText('Cl 72 #24-30')).toBeInTheDocument()
    expect(screen.getByText('Obstructive Parking')).toBeInTheDocument()
    expect(screen.queryByText('Obstructive Parking - Cl 72')).toBeNull()
  })

  it('names an incident by its address on the first line, with the type on the second', () => {
    render(<Sidebar {...baseProps} incidents={[{ ...baseProps.incidents[0], address: 'Cl 138 con Cra 55', category: 'Illegal Dumping' }]} />)
    expect(screen.getByText('Cl 138 con Cra 55')).toBeInTheDocument()
    expect(screen.getByText('Illegal Dumping')).toBeInTheDocument()
    expect(screen.queryByText('Access ramp obstruction')).toBeNull()
  })

  it('shows Recurrences, Incidents and Investigations in one sidebar', () => {
    render(<Sidebar {...baseProps} />)

    for (const t of ['Recurrences', 'Incidents', 'Investigations']) expect(screen.getByText(t)).toBeInTheDocument()
    expect(screen.getByText('Existing investigation')).toBeInTheDocument()
    expect(screen.getByText(/PR-00088/)).toBeInTheDocument()
    expect(screen.getByText('Access ramp obstruction')).toBeInTheDocument()
    expect(screen.getByText('CP-00200')).toBeInTheDocument() // the incident's reference
  })

  it('clicking a recurrence or an incident asks the map to open it', async () => {
    const user = userEvent.setup()
    const onOpenRecurrence = vi.fn()
    const onOpenIncident = vi.fn()
    render(<Sidebar {...baseProps} onOpenRecurrence={onOpenRecurrence} onOpenIncident={onOpenIncident} />)

    await user.click(screen.getByText('Parque La Serena, costado norte'))
    expect(onOpenRecurrence).toHaveBeenCalledWith('p1')
    await user.click(screen.getByText('Access ramp obstruction'))
    expect(onOpenIncident).toHaveBeenCalledWith('i1')
  })

  it('the row of what is open on the map is highlighted', () => {
    const { rerender } = render(<Sidebar {...baseProps} selected={{ kind: 'incident', id: 'i1' }} />)
    expect(screen.getByRole('button', { name: /Access ramp obstruction/ })).toHaveAttribute('aria-current', 'true')
    rerender(<Sidebar {...baseProps} selected={{ kind: 'recurrence', id: 'p1' }} />)
    expect(screen.getByRole('button', { name: /Parque La Serena/ })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: /Access ramp obstruction/ })).not.toHaveAttribute('aria-current')
  })

  it('Investigations have the same view menu without the View group; Recurrences and Incidents start at View all by last update', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} />)

    await user.click(screen.getByRole('button', { name: 'Investigations: view options' }))
    expect(screen.queryByRole('menuitemradio', { name: 'View all' })).toBeNull()
    expect(screen.getByRole('menuitemradio', { name: 'Newest first' })).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('menuitemradio', { name: 'Oldest first' }))
    await user.click(screen.getByRole('button', { name: 'Incidents: view options' }))
    expect(screen.getByRole('menuitemradio', { name: 'View all' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'Last updated' })).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('menuitemradio', { name: 'Date created' }))
    await user.click(screen.getByRole('button', { name: 'Incidents: view options' }))
    expect(screen.getByRole('menuitemradio', { name: 'Date created' })).toHaveAttribute('aria-checked', 'true')
  })

  it('the search filters the three lists', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'Existing')
    expect(screen.getByText('Existing investigation')).toBeInTheDocument()
    expect(screen.queryByText(/PR-00088/)).not.toBeInTheDocument()
  })
})

// Regression tests for today's accessibility audit.
describe('Sidebar — accessibility regressions', () => {
  it('the account menu is a proper ARIA menu button (not just an expanded div)', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} />)

    const trigger = screen.getByRole('button', { name: 'Account menu' })
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(trigger)

    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('the mobile menu is a true modal dialog: focus moves in, and back to the hamburger button on close', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} />)

    const opener = screen.getByRole('button', { name: 'Open menu' })
    await user.click(opener)

    const dialog = screen.getByRole('dialog', { name: 'Menu' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })
})

describe('Sidebar — every incident is listed, a few at a time (owner, 2026-11-23)', () => {
  it('lists the incidents a conversation holds and the ones it never mentioned', () => {
    render(<Sidebar {...baseProps} recurrences={[]} incidents={[{ id: 'a', title: 'In a chat', reference: 'CP-1', group: 'pending' as const }, { id: 'b', title: 'Never mentioned', reference: 'CP-2', group: 'pending' as const }]} chatItems={[{ title: 'My question', ids: ['a'] }]} />)
    expect(screen.getByText('In a chat')).toBeInTheDocument()
    expect(screen.getByText('Never mentioned')).toBeInTheDocument()
  })

  it('the first status group is open and the later ones start collapsed', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} recurrences={[]} incidents={[{ id: 'a', title: 'Open one', reference: 'CP-1', group: 'pending' as const }, { id: 'b', title: 'Folded one', reference: 'CP-2', group: 'rejected' as const }]} chatItems={[{ title: 'Q', ids: ['a', 'b'] }]} />)
    await user.click(screen.getByRole('button', { name: 'Incidents: show all' })) // groups appear when the list is expanded
    await user.click(screen.getByRole('button', { name: 'Incidents: view options' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'By status' }))
    expect(screen.getByText('Open one')).toBeInTheDocument()
    expect(screen.queryByText('Folded one')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Rejected · 1/ }))
    expect(screen.getByText('Folded one')).toBeInTheDocument()
  })
})

describe('Sidebar — three incidents collapsed, all of them expanded, and two investigations', () => {
  const twelve = Array.from({ length: 12 }, (_, k) => ({ id: `i${k}`, title: `Incident number ${k}`, reference: `CP-${k}`, group: 'pending' as const, updated: 100 - k }))
  it('shows the latest three incidents collapsed and draws more only when the title chevron is pressed', async () => {
    const user = userEvent.setup()
    render(<Sidebar {...baseProps} recurrences={[]} incidents={twelve} chatItems={[{ title: 'Q', ids: twelve.map((i) => i.id) }]} />)
    expect(screen.getByText('Incident number 2')).toBeInTheDocument()
    expect(screen.queryByText('Incident number 3')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Incidents: show all' }))
    expect(screen.getByText('Incident number 11')).toBeInTheDocument() // twelve is under one batch of 20
    await user.click(screen.getByRole('button', { name: 'Incidents: show less' }))
    expect(screen.queryByText('Incident number 3')).toBeNull()
  })

  it('shows the latest three investigations; the title chevron shows them all, sorted by the view', async () => {
    const user = userEvent.setup()
    const chats = [1, 2, 3, 4].map((n) => ({ id: n, title: `Question ${n}`, created: n, updated: 10 - n }))
    render(<Sidebar {...baseProps} chats={chats} />)
    expect(screen.getByText('Question 1')).toBeInTheDocument() // the default is last updated, and 1 changed last
    expect(screen.queryByText('Question 4')).toBeNull() // collapsed: three rows
    await user.click(screen.getByRole('button', { name: 'Investigations: view options' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Date created' }))
    expect(screen.getByText('Question 4')).toBeInTheDocument() // by creation, 4 is the newest
    expect(screen.queryByText('Question 1')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Investigations: show all' }))
    expect(screen.getByText('Question 1')).toBeInTheDocument()
  })
})

describe('Sidebar — the demo recurrence', () => {
  it('lists a recurrence asked for in row 1 even when no conversation touched it', () => {
    render(<Sidebar {...baseProps} recurrences={[...baseProps.recurrences, { id: 'p7', title: 'Cra 7 #120-18', status: 'monitoring' as const, reference: 'PR-00085' }]} ongoingIds={['p7']} />)
    expect(screen.getByText('Cra 7 #120-18')).toBeInTheDocument()
  })
})

describe('shownRecurrences', () => {
  const r = (id: string, updated: number) => ({ id, updated })
  const items = [r('red-dump', 5), r('red-park', 9), r('yellow', 3), r('old-resolved', 1), r('other', 20)]
  const pinned = new Set(['red-dump', 'red-park', 'yellow', 'old-resolved'])

  it('keeps the three newest pinned recurrences, and never lets another one push them out', () => {
    expect(shownRecurrences(items, pinned, null).map((x) => x.id)).toEqual(['red-park', 'red-dump', 'yellow'])
    expect(shownRecurrences(items, pinned, 'other').map((x) => x.id)).toEqual(['red-park', 'red-dump', 'yellow', 'other']) // the open one is added, the yellow stays
  })

  it('is the three most recently updated when nothing is pinned', () => {
    expect(shownRecurrences(items, undefined, null).map((x) => x.id)).toEqual(['other', 'red-park', 'red-dump'])
  })

  it('puts an ongoing conversation first and pushes the three down, most recent ongoing first', () => {
    expect(shownRecurrences(items, pinned, 'other', ['other']).map((x) => x.id)).toEqual(['other', 'red-park', 'red-dump'])
    expect(shownRecurrences(items, pinned, null, ['yellow', 'old-resolved']).map((x) => x.id)).toEqual(['yellow', 'old-resolved', 'red-park'])
    expect(shownRecurrences(items, pinned, 'red-dump', ['other', 'yellow', 'red-park']).map((x) => x.id)).toEqual(['other', 'yellow', 'red-park', 'red-dump']) // the open one that was cut off stays visible as the extra row
  })
})

describe('Sidebar — resizing the window', () => {
  // a controllable matchMedia: `fire(true)` is the window dropping under 1,800 px, `fire(false)` growing back
  function fakeMedia() {
    const ls: ((e: { matches: boolean }) => void)[] = []
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: (_: string, f: (e: { matches: boolean }) => void) => ls.push(f), removeEventListener: () => {} }))
    return (matches: boolean) => act(() => ls.forEach((f) => f({ matches })))
  }
  afterEach(() => vi.unstubAllGlobals())
  const open = () => !document.documentElement.hasAttribute('data-sidebar-collapsed')

  it('collapses when the window gets narrow and opens again when it grows back', () => {
    const fire = fakeMedia()
    render(<Sidebar {...baseProps} />)
    fire(true)
    expect(open()).toBe(false)
    fire(false)
    expect(open()).toBe(true)
  })

  it('leaves a sidebar the person collapsed alone when the window grows', async () => {
    const user = userEvent.setup()
    const fire = fakeMedia()
    render(<Sidebar {...baseProps} />)
    await user.click(screen.getByRole('button', { name: 'Collapse menu' })) // the person collapses it
    fire(false)
    expect(open()).toBe(false)
  })
})

describe('Sidebar — collapsing and expanding', () => {
  it('opens again at the width it had', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener: () => {}, removeEventListener: () => {} })) // jsdom has none; reduced motion = no width animation
    render(<Sidebar {...baseProps} />)
    const width = () => (document.querySelector('aside') as HTMLElement).style.width
    const before = width()
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    act(() => void window.dispatchEvent(new Event('sidebar-expand')))
    expect(width()).toBe(before)
    expect(before).not.toBe('260px')
    vi.unstubAllGlobals()
  })
})

describe('Sidebar — window resized while it slides open', () => {
  it('ends at the width the window asks for now, not the one it started toward', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    render(<Sidebar {...baseProps} initialCollapsed />)
    const aside = document.querySelector('aside') as HTMLElement
    const resize = (w: number) => act(() => (vi.stubGlobal('innerWidth', w), void window.dispatchEvent(new Event('resize'))))
    resize(1800)
    act(() => void window.dispatchEvent(new Event('sidebar-expand')))
    resize(2400) // still sliding
    act(() => void gsap.getTweensOf(aside).forEach((t) => t.progress(1)))
    expect(aside.style.width).toBe('320px')
    vi.unstubAllGlobals()
  })
})

describe('Sidebar — opening a row', () => {
  it('collapses after a recurrence, an incident or an investigation is clicked', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
    const user = userEvent.setup()
    for (const name of ['Parque La Serena, costado norte', 'Access ramp obstruction', 'Existing investigation']) {
      const view = render(<Sidebar {...baseProps} />)
      const aside = view.container.querySelector('aside') as HTMLElement
      expect(aside).not.toHaveAttribute('inert')
      await user.click(screen.getByText(name))
      expect(aside).toHaveAttribute('inert')
      view.unmount()
    }
    vi.unstubAllGlobals()
  })
})

describe('Sidebar — closing a case opened from a row', () => {
  const open = { kind: 'recurrence' as const, id: 'p1' }
  it('opens the sidebar again', async () => {
    const user = userEvent.setup()
    const view = render(<Sidebar {...baseProps} />)
    const aside = view.container.querySelector('aside') as HTMLElement
    await user.click(screen.getByText('Parque La Serena, costado norte'))
    view.rerender(<Sidebar {...baseProps} selected={open} />)
    expect(aside).toHaveAttribute('inert')
    view.rerender(<Sidebar {...baseProps} selected={null} />)
    expect(aside).not.toHaveAttribute('inert')
  })
  it('leaves it collapsed when no row collapsed it', () => {
    const view = render(<Sidebar {...baseProps} initialCollapsed selected={open} />)
    view.rerender(<Sidebar {...baseProps} initialCollapsed selected={null} />)
    expect(view.container.querySelector('aside')).toHaveAttribute('inert')
  })
})

describe('Sidebar — pointing at the collapsed logo', () => {
  it('shows the sidebar over the panel and puts it away on leaving; its header button keeps it open', async () => {
    const user = userEvent.setup()
    const slot = document.body.appendChild(document.createElement('div'))
    act(() => setRailSlot(slot))
    const view = render(<Sidebar {...baseProps} initialCollapsed />)
    const aside = view.container.querySelector('aside') as HTMLElement
    const logo = screen.getByRole('button', { name: 'Expand menu' })
    await user.hover(logo)
    expect(aside).not.toHaveAttribute('inert')
    expect(aside.className).toContain('fixed')
    await user.unhover(logo)
    await waitFor(() => expect(aside).toHaveAttribute('inert'))
    await user.hover(logo)
    await user.click(screen.getByRole('button', { name: 'Keep menu open' }))
    expect(aside.className).toContain('relative')
    expect(screen.getByRole('button', { name: 'Collapse menu' })).toBeInTheDocument()
    view.unmount()
    act(() => setRailSlot(null))
    slot.remove()
  })
})

describe('Sidebar — width over the panel', () => {
  it('is 300 on rollover in a window that would give it less, and stays 300 when kept open', async () => {
    const user = userEvent.setup()
    const slot = document.body.appendChild(document.createElement('div'))
    act(() => setRailSlot(slot))
    const view = render(<Sidebar {...baseProps} initialCollapsed />)
    const aside = view.container.querySelector('aside') as HTMLElement
    const was = window.innerWidth
    window.innerWidth = 1500
    act(() => void window.dispatchEvent(new Event('resize'))) // its own width is now 260
    await user.hover(screen.getByRole('button', { name: 'Expand menu' }))
    await waitFor(() => expect(aside.style.width).toBe('300px')) // it slides in
    await user.click(screen.getByRole('button', { name: 'Keep menu open' }))
    await waitFor(() => expect(aside.style.width).toBe('300px'))
    expect((aside.lastElementChild as HTMLElement).style.width).toBe('300px') // the menu inside it, too
    window.innerWidth = was
    view.unmount()
    act(() => setRailSlot(null))
    slot.remove()
  })
})

describe('widthFor', () => {
  it('follows the window between the minimum and the maximum', () => {
    expect(widthFor(1800)).toBe(270)
    expect(widthFor(1500)).toBe(260) // never under the minimum
    expect(widthFor(2000)).toBe(300)
    expect(widthFor(3840)).toBe(320) // never over the maximum
  })
})
