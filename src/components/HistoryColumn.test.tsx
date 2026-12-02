import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HistoryColumn } from '@/components/HistoryColumn'
import type { ProblemDetailData } from '@/lib/problems'

vi.mock('@/components/MediaGallery', () => ({ MediaGallery: () => null }))
vi.mock('@/lib/supabase', () => ({ supabase: {} })) // CI has no .env: the real client throws without it

const detail = {
  occurrences: [
    { occurrence_id: 'a', first_report_at: '2026-08-02T10:00:00', reports_n: 1 },
    { occurrence_id: 'b', subject_key: 'FIC-602', first_report_at: '2026-08-12T10:00:00', reports_n: 1 },
  ],
  links: [{ incident_id: 'i1', occurrence_id: 'a', state: 'confirmed' }, { incident_id: 'i2', occurrence_id: 'b', state: 'confirmed' }],
  incidents: [{ id: 'i1', reference: 'PRK-0001', occurred_at: '2026-08-02T10:00:00', status: 'received', vehicle_type: 'car', validation_status: 'pending' }, { id: 'i2', reference: 'PRK-0002', occurred_at: '2026-08-12T10:00:00', status: 'validated' }],
  sources: { i1: 'SIMUR', i2: 'Bogotá te Escucha' },
  interventions: [{ id: 'v', action_type: 'tow', agency: 'Movilidad', performed_at: '2026-08-16T10:00:00', description: 'Vehicle removed', outcome: 'cleared' }],
  events: [],
} as unknown as ProblemDetailData

const headers = () => screen.getAllByRole('heading', { level: 4 }).map((h) => h.textContent)
const column = (openReportId: string | null) => <HistoryColumn category="parking" status="resolved" detail={detail} openReportId={openReportId} onSelectIncident={() => {}} focus={null} viewport={{ current: null }} />
const show = () => render(column(null))

describe('HistoryColumn', () => {
  it('shows every occurrence open, newest first, with its plate, reports and intervention', () => {
    show()
    expect(headers()).toEqual(['Occurrence Car FIC 602', 'Occurrence Car']) // no visible header since 2026-12-02: a heading for a screen reader only
    expect(screen.getByText('PRK-0002')).toBeInTheDocument()
    expect(screen.getByText('PRK-0001')).toBeInTheDocument()
    expect(screen.getByText('Road Cleared')).toBeInTheDocument()
  })
  it('keeps a report\'s details only while it is open', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // reduced motion: the animation is instant
    const { rerender } = render(column('i1'))
    expect(screen.getByText('Vehicle')).toBeInTheDocument()
    expect(screen.getByText('Source').nextSibling).toHaveTextContent('SIMUR') // every opened report says where it was reported
    rerender(column(null))
    await waitFor(() => expect(screen.queryByText('Vehicle')).toBeNull())
    vi.unstubAllGlobals()
  })
  const withOverview = (openReportId: string | null = null) => <HistoryColumn above={[{ id: 'overview', title: 'Overview', icon: 'history', body: <p>The overview</p> }]} category="parking" status="resolved" detail={detail} openReportId={openReportId} onSelectIncident={() => {}} focus={null} viewport={{ current: null }} />
  it('on desktop makes History the last section, with its search and reports, and opens it for a report', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true })) // desktop, and reduced motion
    const { rerender } = render(withOverview())
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Overview', 'History']) // History is the last title
    expect(screen.getByText('The overview')).toBeInTheDocument() // only one section is open: the first
    expect(screen.queryByRole('searchbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'History' }))
    await waitFor(() => expect(screen.queryByText('The overview')).toBeNull()) // opening History closes the overview
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Overview' }))
    await waitFor(() => expect(screen.queryByRole('searchbox')).toBeNull())
    rerender(withOverview('i1')) // a report picked on the map
    expect(screen.getByText('PRK-0001')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'History' })).toHaveAttribute('aria-expanded', 'true')
    vi.unstubAllGlobals()
  })
  it('on a phone keeps one title over the list, without the sections', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    render(withOverview())
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['History'])
    expect(screen.queryByText('The overview')).toBeNull()
    expect(screen.getAllByRole('searchbox')).toHaveLength(1)
    vi.unstubAllGlobals()
  })
  it('searches by reference or source', () => {
    show()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'simur' } })
    expect(headers()).toEqual(['Occurrence Car'])
    expect(screen.queryByText('PRK-0002')).toBeNull()
  })
  it('draws a card for every outcome and status event, and says "Road Cleared" only when it was', () => {
    const outcomes = ['cleared', 'partial', 'no_effect', 'unknown', null]
    const all = {
      ...detail,
      interventions: outcomes.map((outcome, n) => ({ id: `v${n}`, action_type: 'tow', agency: 'Movilidad', performed_at: `2026-08-1${n}T10:00:00`, description: 'Tow sent.', outcome })),
      events: [{ kind: 'resolved', created_at: '2026-08-16T10:00:00' }, { kind: 'reopened', created_at: '2026-08-17T10:00:00' }],
    } as unknown as ProblemDetailData
    render(<HistoryColumn category="parking" status="resolved" detail={all} openReportId={null} onSelectIncident={() => {}} focus={null} viewport={{ current: null }} />)
    for (const title of ['Partially Cleared', 'No Effect', 'Outcome Unknown', 'Outcome Not Recorded', 'Resolved by operator', 'Reopened']) expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.getAllByText('Road Cleared')).toHaveLength(1)
  })
})
