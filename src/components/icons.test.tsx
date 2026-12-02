import type { ReactElement } from 'react'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NotePencil, Warning, X } from '@/components/icons'

const box = (el: ReactElement) => render(el).container.querySelector('svg')!.getAttribute('viewBox')

describe('icons (Fluent drawings, Phosphor as the fallback)', () => {
  it('picks the drawing for the size from the size-N class or the size prop', () => {
    expect(box(<Warning className="size-4" />)).toBe('0 0 16 16')
    expect(box(<Warning className="size-3" />)).toBe('0 0 12 12')
    expect(box(<Warning className="size-3.5" />)).toBe('0 0 16 16') // 14 px has no drawing: the nearest one up
    expect(box(<Warning className="size-5" />)).toBe('0 0 20 20')
    expect(box(<Warning size={32} />)).toBe('0 0 24 24') // above 24 the 24 drawing is scaled
  })
  it('fill is the filled drawing (bold is too)', () => {
    const regular = render(<X className="size-4" />).container.querySelector('path')!.getAttribute('d')
    expect(render(<X weight="fill" className="size-4" />).container.querySelector('path')!.getAttribute('d')).not.toBe(regular)
  })
  it('an icon with no drawing at that size is Phosphor’s', () => {
    expect(box(<NotePencil className="size-4" />)).toBe('0 0 256 256') // Fluent has it from 20 px
    expect(box(<NotePencil className="size-5" />)).toBe('0 0 20 20')
  })
})
