import { expect, it } from 'vitest'
import { caseLink, parseCaseLink } from '@/lib/caseLink'

it('round-trips a case link and ignores anything else', () => {
  expect(parseCaseLink(caseLink({ kind: 'incident', id: 'a1-b2' }))).toEqual({ kind: 'incident', id: 'a1-b2' })
  expect(parseCaseLink('#/recurrence/xyz')).toEqual({ kind: 'recurrence', id: 'xyz' })
  expect(parseCaseLink('#chart-sidebar')).toBeNull()
  expect(parseCaseLink('#/incident/a/b')).toBeNull()
  expect(caseLink(null)).toBe('')
})
