import { describe, expect, it } from 'vitest'
import { stripColumns } from '@/lib/modules'

describe('columns in the bottom strip', () => {
  it('gives the eleven layouts the owner picked', () => {
    const card = (width: number) => width - 34 // the card's padding and line
    const picks: [number, number, number, number][] = [ // card width, items, minimum, columns picked
      [1460, 4, 240, 4], [960, 4, 240, 2], [640, 4, 240, 2], [360, 4, 240, 1], [1460, 2, 240, 2], [1460, 10, 240, 5], [960, 10, 240, 3],
      [1460, 8, 120, 8], [640, 8, 120, 4], [1460, 4, 260, 4], [640, 4, 260, 2],
    ]
    for (const [w, n, min, cols] of picks) expect([w, n, stripColumns(card(w), n, min)]).toEqual([w, n, cols])
  })
})
