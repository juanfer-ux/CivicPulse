import { describe, expect, it } from 'vitest'
import { CASE_MAP_W, HISTORY_W, MODULES_MAP_W, modulesNeedSidebar } from '@/lib/modules'
import { AGENT_FLOOR, AGENT_MAX_SHARE, MAP_MIN_SHARE, agentDefaultFor, agentMaxFor } from '@/components/AgentResizer'

describe('agent panel limits', () => {
  it('is never more than 40 % of the viewport, and under the table of 920 / 1,100 / 1,250', () => {
    for (const w of [1440, 1624, 1880, 2200, 2560, 3384]) expect(agentMaxFor(w)).toBeLessThanOrEqual(w * AGENT_MAX_SHARE)
    expect(agentMaxFor(1624)).toBe(649) // the owner's window: the map keeps the other 60 %
    expect(agentMaxFor(1880)).toBe(752)
    expect(agentMaxFor(2560)).toBe(1024)
    expect(agentMaxFor(3384)).toBe(1250) // the table is the tighter limit
  })
  it('never leaves the map under 50 % of the viewport (down to the floor), whatever the 900 minimum says', () => {
    for (const [w, s] of [[1440, 0], [1600, 0], [1920, 320], [2560, 320]]) {
      const panel = agentMaxFor(w, s)
      expect(w - s - panel).toBeGreaterThanOrEqual(w * MAP_MIN_SHARE - 1)
    }
    expect(agentMaxFor(1440, 0)).toBe(576) // 40 % of 1,440, under the table's 920
    expect(agentMaxFor(1880, 300)).toBe(640) // half the window less the sidebar's 300
    expect(agentMaxFor(1440, 300)).toBe(AGENT_FLOOR) // 420 left: the floor holds
    expect(agentMaxFor(1200, 320)).toBe(AGENT_FLOOR) // 280 left: the floor holds, the sidebar has to give way
  })
  it('narrows to leave the map room for the AI modules, only where it is short', () => {
    expect(agentMaxFor(1880, 0, MODULES_MAP_W)).toBe(680) // the sidebar stepped aside
    expect(agentMaxFor(3384, 400, MODULES_MAP_W)).toBe(1250) // plenty of room: nothing changes
    expect([modulesNeedSidebar(1880, 282), modulesNeedSidebar(2560, 384)]).toEqual([true, false])
  })
  it('leaves an open recurrence one top line: the buttons beside History', () => {
    expect(CASE_MAP_W).toBeGreaterThanOrEqual(12 + 159 /* the two buttons */ + 12 + HISTORY_W)
    expect(1880 - 282 - agentMaxFor(1880, 282, CASE_MAP_W)).toBeGreaterThanOrEqual(CASE_MAP_W) // the sidebar open: the panel gives way
    expect(agentMaxFor(3384, 400, CASE_MAP_W)).toBe(agentMaxFor(3384, 400)) // a wide screen: nothing changes
  })
  it('it opens at 920, 1,000 or 1,100 by viewport (the app then caps it at the maximum)', () => {
    expect(agentDefaultFor(1799)).toBe(920)
    expect(agentDefaultFor(1800)).toBe(1000)
    expect(agentDefaultFor(2559)).toBe(1000)
    expect(agentDefaultFor(2560)).toBe(1100)
  })
})
