import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ChartSidebar } from '@/components/ChartSidebar'
import { CATEGORIES, incidents, LOCALITIES } from '@/components/ChartSidebarGallery'

describe('ChartSidebar', () => {
  it('draws the stacked columns of the five busiest localities', () => {
    render(<ChartSidebar highlights={<span />} incidents={incidents} localities={LOCALITIES} categories={CATEGORIES} />)
    expect(screen.getByRole('group', { name: 'Categories by locality: Chapinero 62, Suba 52, Kennedy 43, Engativá 36, Fontibón 30' })).toBeInTheDocument()
  })

  it('lists the places that came back most and opens one', () => {
    const open: string[] = []
    const spot = (id: string, recurrences_n: number) => ({ id, title: id, location_description: `Street ${id}`, recurrences_n })
    render(<ChartSidebar highlights={<span />} incidents={incidents} localities={LOCALITIES} categories={CATEGORIES} problems={[spot('a', 1), spot('b', 5), spot('c', 0), spot('d', 3), spot('e', 2)]} onOpenProblem={(id) => open.push(id)} />)
    const buttons = within(screen.getByRole('list', { name: 'Places that came back most' })).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Street b5 returns', 'Street d3 returns', 'Street e2 returns'])
    buttons[0].click()
    expect(open).toEqual(['b'])
  })

  it('names the role of each team badge', () => {
    render(<ChartSidebar highlights={<span />} incidents={incidents} localities={LOCALITIES} categories={CATEGORIES} />)
    const team = within(screen.getByRole('region', { name: 'Team activity' }))
    for (const name of ['Specialist Operator', 'Locality (Zone) Admin']) expect(team.getAllByRole('button', { name })[0]).toBeInTheDocument()
  })

  it('keeps dumping second (hatched) when the database lists it first', () => {
    render(<ChartSidebar highlights={<span />} incidents={incidents} localities={LOCALITIES} categories={[...CATEGORIES].reverse()} />)
    const legend = within(screen.getByRole('region', { name: /Categories by locality/i })).getAllByRole('listitem')
    expect(legend.map((li) => li.textContent)).toEqual(['Obstructive parking', 'Illegal dumping'])
  })
})
