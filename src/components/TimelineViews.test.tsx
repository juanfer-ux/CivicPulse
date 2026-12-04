// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TimelineViewChart } from '@/components/TimelineViews'
import type { ProblemDetailData } from '@/lib/problems'
import { onPickReport, setReportLink, useReportLink } from '@/lib/reportLink'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
afterEach(() => { cleanup(); setReportLink({ ids: [], open: null, preview: [] }) })

// Two reports on Wed 16 Sept, an action on Sun 20, one report on Thu 8 Oct (Bogotá days).
const at = ['2026-09-16T17:35:00Z', '2026-09-16T18:20:00Z', '2026-10-09T00:05:00Z']
const detail: ProblemDetailData = {
  occurrences: [],
  links: at.map((_, i) => ({ incident_id: `i${i}`, occurrence_id: null, state: 'confirmed', score: 1 })),
  incidents: at.map((occurred_at, i) => ({ id: `i${i}`, reference: `PRK-${i}`, occurred_at }) as never),
  sources: {},
  interventions: [{ id: 'v', action_type: 'warning', agency: 'x', performed_at: '2026-09-20T15:00:00Z', description: 'x', outcome: null }],
  events: [],
}
function Spy() {
  return <output data-testid="lit">{useReportLink().preview.join()}</output>
}
const lit = () => screen.getByTestId('lit').textContent
const draw = () => render(<><Spy /><TimelineViewChart detail={detail} status="active" view="calendar" /></>)

describe('the calendar and the map', () => {
  it('stays a picture when its recurrence is not open', () => {
    draw()
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('previews a day, opens its first report and closes it again', () => {
    const pick = vi.fn()
    onPickReport(pick)
    setReportLink({ ids: ['i0', 'i1', 'i2'] })
    draw()
    const day = screen.getByRole('button', { name: /Wednesday 16 September/ })
    fireEvent.pointerEnter(day)
    expect(lit()).toBe('i0,i1')
    fireEvent.pointerLeave(day)
    expect(lit()).toBe('')
    fireEvent.click(day)
    expect(pick).toHaveBeenLastCalledWith('i0')
    act(() => setReportLink({ open: 'i1' })) // opened from the map: the same day is the open one
    expect(day.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(day)
    expect(pick).toHaveBeenLastCalledWith('i1')
  })
  it('lights the reports that followed an action', () => {
    setReportLink({ ids: ['i0', 'i1', 'i2'] })
    draw()
    const action = screen.getByRole('button', { name: /Sunday 20 September/ })
    fireEvent.click(action)
    expect(lit()).toBe('i2')
    fireEvent.keyDown(action, { key: 'Escape' })
    expect(lit()).toBe('')
    fireEvent.click(action)
    act(() => setReportLink({ open: 'i0' })) // a report opened from the map unpins the action, so it is not dimmed
    expect(lit()).toBe('')
  })
})
