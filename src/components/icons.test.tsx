import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Scroll, Warning, X } from '@/components/icons'

const svg = (el: React.ReactElement) => render(el).container.querySelector('svg')!

describe('icons (Carbon drawings, Phosphor as the fallback)', () => {
  it('is 16 px unless the size prop says otherwise; the size class is the screen’s to set', () => {
    expect(svg(<X />).getAttribute('width')).toBe('16')
    expect(svg(<X size={32} />).getAttribute('width')).toBe('32')
    expect(svg(<X className="size-5" />).getAttribute('class')).toContain('size-5')
  })
  it('fill is the filled drawing when the icon has one, the regular one when it does not', () => {
    const d = (el: React.ReactElement) => svg(el).querySelector('path')!.getAttribute('d')
    expect(d(<Warning weight="fill" />)).not.toBe(d(<Warning />))
  })
  it('an icon Carbon does not have is Phosphor’s', () => {
    expect(svg(<Scroll />).getAttribute('viewBox')).toBe('0 0 256 256')
  })
})
