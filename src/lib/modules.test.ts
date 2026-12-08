import { describe, expect, it } from 'vitest'
import { dockedIn, shelfModules, COLUMN_PUSH, MAX_PER_AREA, canDock, fitsArea, inArea, insertPos, isVisible, place, pushOf, shapeFor, suggestedArea, type Placed } from '@/lib/modules'

describe('modules', () => {
  it('lights only the areas a module supports and suggests its first choice', () => {
    expect([suggestedArea('timeline-calendar'), suggestedArea('nearby')]).toEqual(['bottom', 'left'])
    expect(fitsArea('nearby', 'bottom')).toBe(true)
    expect([shapeFor('bottom'), shapeFor('left')]).toEqual(['4:2', '4:3'])
  })

  it('docks into a fitting area and moves a module that was docked elsewhere', () => {
    let list: Placed[] = []
    list = place(list, 'bottom', 'timeline-calendar', 'pr1')
    list = place(list, 'left', 'nearby', 'pr1')
    expect(list.map((p) => p.area)).toEqual(['bottom', 'left'])
    list = place(list, 'left', 'timeline-calendar', 'pr1') // the timeline moves to the left column
    expect(list.map((p) => `${p.type}:${p.area}`)).toEqual(['nearby:left', 'timeline-calendar:left'])
    expect(place(list, 'bottom', 'nearby', null).map((p) => p.area)).toEqual(['left', 'bottom']) // both share the strip
  })

  it('keeps at most MAX_PER_AREA modules in an area and drops the oldest', () => {
    const types = ['timeline-calendar', 'nearby'] as const
    expect(MAX_PER_AREA).toBeGreaterThanOrEqual(types.length)
    let list: Placed[] = [{ area: 'left', type: 'nearby', target: null, pos: 1 }, { area: 'left', type: 'timeline-calendar', target: null, pos: 2 }]
    // fill past the cap with extra copies of the rule (a module type appears once, so the cap is tested on the helper directly)
    list = [...list, { area: 'left', type: 'nearby', target: 'a', pos: 3 }, { area: 'left', type: 'timeline-calendar', target: 'b', pos: 4 }]
    const next = place(list, 'left', 'nearby', 'c')
    expect(inArea(next, 'left', true, null).length).toBeLessThanOrEqual(MAX_PER_AREA)
  })

  it('refuses a recurrence module while an incident is open', () => {
    expect(canDock('timeline-calendar', 'incident')).toBe(false)
    expect(canDock('timeline-calendar', 'recurrence')).toBe(true)
    expect(canDock('timeline-calendar', null)).toBe(true)
  })

  it('follows the open case or stays with the one it was placed on', () => {
    const p: Placed = { area: 'left', type: 'nearby', target: 'pr1', pos: 1 }
    expect(isVisible(p, true, 'pr2')).toBe(true)
    expect(isVisible(p, false, 'pr2')).toBe(false)
    expect(isVisible(p, false, 'pr1')).toBe(true)
    expect(inArea([p], 'left', false, 'pr2')).toHaveLength(0)
  })

  it('puts a drop above or below what is already in the column, by where the pointer is', () => {
    const history = { pos: 0, mid: 400 } // the recurrence's history card, 120 to 680
    expect(insertPos([history], 150) < 0).toBe(true) // dropped on the top half: above the history
    expect(insertPos([history], 600) > 0).toBe(true) // dropped on the bottom half: below it
    const mod = { pos: -1, mid: 200 } // a module already above the history
    const above = insertPos([mod, history], 300) // between the module and the history
    expect(above > -1 && above < 0).toBe(true)
    expect(insertPos([], 50)).toBe(1)
    expect(inArea(place(place([], 'left', 'nearby', null, -1), 'left', 'timeline-calendar', null, 2), 'left', true, null).map((p) => p.type)).toEqual(['nearby', 'timeline-calendar']) // ordered by pos
  })

  it('pushes the map content aside only while no recurrence is open', () => {
    const p: Placed = { area: 'left', type: 'nearby', target: null, pos: 1 }
    expect(pushOf([p], 'left', true, null, false)).toBe(COLUMN_PUSH)
    expect(pushOf([p], 'left', true, 'pr1', true)).toBe(0) // an open recurrence has its header on top and the columns under it
  })
})

describe('the shelf and the map', () => {
  it('offers the two defaults, and a chart once it is added', () => {
    expect(shelfModules('recurrence', [])).toEqual(['held', 'nearby'])
    expect(shelfModules('recurrence', ['timeline-calendar'])).toEqual(['timeline-calendar', 'held', 'nearby'])
    expect(shelfModules('incident', ['timeline-calendar'])).toEqual(['nearby'])
  })
  it('hides a timeline left on the map while an incident is open, and brings it back on a recurrence', () => {
    const left: Placed[] = [{ type: 'timeline-calendar', area: 'left', target: 'p1', pos: 1 }, { type: 'nearby', area: 'left', target: 'p1', pos: 2 }]
    expect(dockedIn('incident', left, 'left', true, null).map((p) => p.type)).toEqual(['nearby'])
    expect(dockedIn('recurrence', left, 'left', true, 'p1').map((p) => p.type)).toEqual(['timeline-calendar', 'nearby'])
    expect(dockedIn(null, left, 'left', true, null)).toEqual([])
  })
})
