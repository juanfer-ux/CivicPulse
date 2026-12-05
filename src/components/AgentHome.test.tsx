import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { AgentHome } from '@/components/AgentHome'

it('is only the headline question', () => {
  render(<AgentHome />)
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('What would you like to investigate?')
})
