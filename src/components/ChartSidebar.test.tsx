import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChartSidebar } from '@/components/ChartSidebar'
import { CATEGORIES, incidents, LOCALITIES } from '@/components/ChartSidebarGallery'

describe('ChartSidebar', () => {
  it('draws the donut of the four busiest localities plus Others, and the stacked columns of the five busiest', () => {
    render(<ChartSidebar highlights={<span />} incidents={incidents} localities={LOCALITIES} categories={CATEGORIES} />)
    const top = within(screen.getByRole('region', { name: 'Top localities' }))
    expect(top.getByRole('img').getAttribute('aria-label')).toBe('Reports by locality: Chapinero 62, Suba 52, Kennedy 43, Engativá 36, Others 61')
    expect(top.getByText('62 · 24 %')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Reports by category: Chapinero 62, Suba 52, Kennedy 43, Engativá 36, Fontibón 30' })).toBeInTheDocument()
  })
})
