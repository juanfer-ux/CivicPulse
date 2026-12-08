import type { Answer } from '@/lib/agent'

// Mocked conversations for the demo (owner, 2026-11-08): a few of the loaded recurrences and incidents, picked by status so every group shows, each with a short history of questions and answers on one theme. All numbers are made up. Every question is one the agent can really answer (owner, 2026-12-08; `mockChats.test.ts`). Delete this file when conversations are saved for real.
type Rec = { id: string; status: string; title?: string }
type Inc = { id: string; title: string; group: string }
export interface MockChat {
  created: number // when it started and when it last changed (ms), so the Investigations list can sort by either
  updated: number
  ids: string[] // the incidents and recurrences it touched
  turns: { question: string; result: Answer }[]
}

const TIME = ['12–4 AM', '4–8 AM', '8 AM–12 PM', '12–4 PM', '4–8 PM', '8 PM–12 AM']
const DAY = 86_400_000
const LIMITS: string[] = [] // the "This conversation is a mock-up for the demo" note is gone (owner, 2026-11-17); the owner will place that copy elsewhere

export function mockChats(recs: Rec[], incs: Inc[]): MockChat[] {
  const NOW = Date.now()
  const used = new Set<string>()
  const take = <T extends { id: string }>(list: T[], pred: (t: T) => boolean, n: number) => {
    const l = list.filter((t) => !used.has(t.id) && pred(t)).slice(0, n)
    l.forEach((t) => used.add(t.id))
    return l
  }
  const r = (s: string) => (x: Rec) => x.status === s
  const i = (g: string) => (x: Inc) => x.group === g
  const answer = (text: string, over: Partial<Answer>, highlight: Inc[]): Answer => ({ text, bars: [], evidence: [], limitations: LIMITS, highlightIds: highlight.map((x) => x.id), ...over })
  const period = (before: number, last: number) => ({ chart: 'period' as const, bars: [{ label: 'Previous 30 days', value: before }, { label: 'Last 30 days', value: last }] })
  const times = (values: number[]) => ({ chart: 'time' as const, bars: TIME.map((label, k) => ({ label, value: values[k] })) })
  const rows = (l: Inc[], values: number[]) => l.map((x, k) => ({ label: x.title, value: values[k] ?? 1 }))

  // 1 · Repeated locations
  // one red Illegal Dumping and one red Obstructive Parking (owner, 2026-11-23: the list used to show two dumping rows); the yellow Monitoring row is the second conversation's
  const parking = (x: Rec) => (x.title ?? '').startsWith('Obstructive')
  const pr = [...take(recs, (x) => r('active')(x) && !parking(x), 1), ...take(recs, (x) => r('active')(x) && parking(x), 1)]
  const pi = take(incs, i('pending'), 3)
  // 2 · Illegal dumping by locality
  const sr = [...take(recs, r('monitoring'), 1), ...take(recs, r('resolved'), 1)]
  const si = [...take(incs, i('reviewing'), 1), ...take(incs, i('approved'), 1)]
  // 3 · Tomorrow evening
  const ti = [...take(incs, i('pending'), 2), ...take(incs, i('rejected'), 1)]

  const chats: MockChat[] = [
    {
      created: NOW - 9 * DAY, updated: NOW - 1 * DAY,
      ids: [...pr, ...pi].map((x) => x.id),
      turns: [
        { question: 'Which locations have repeated parking obstruction reports?', result: answer(`${pi.length} locations came up with repeated reports in the last 90 days. The most repeated has ${pi.length + 9} reports.`, { chart: 'dots', bars: rows(pi, [12, 9, 6]) }, pi) },
        { question: 'When do parking obstruction incidents occur most frequently?', result: answer('Most of them fall between 4 PM and 8 PM, with a smaller bump around noon.', times([3, 2, 2, 9, 11, 1]), pi) },
        { question: 'Have parking obstruction incidents changed in the last 30 days?', result: answer('Slightly: 19 reports in the last 30 days against 15 in the 30 before.', period(15, 19), pi) },
      ],
    },
    {
      created: NOW - 6 * DAY, updated: NOW - 2 * DAY,
      ids: [...sr, ...si].map((x) => x.id),
      turns: [
        { question: 'Which localities have the most illegal dumping incidents?', result: answer('Kennedy and Suba lead, with a third of the reports between them.', { chart: 'donut', bars: [{ label: 'Kennedy', value: 21, code: 8 }, { label: 'Suba', value: 17, code: 11 }, { label: 'Others', value: 74 }] }, si) },
        { question: 'Which locations get construction debris again and again?', result: answer(`${si.length} locations came up with debris more than once.`, { chart: 'dots', bars: rows(si, [5, 3]) }, si) },
      ],
    },
    {
      created: NOW - 3 * DAY, updated: NOW - 3 * DAY,
      ids: ti.map((x) => x.id),
      turns: [
        { question: 'Which area might deserve further investigation tomorrow evening?', result: answer(`${ti[0]?.title ?? 'One location'} has the most incidents between 4 PM and 8 PM. It is a candidate for human review, not a prediction.`, { chart: 'rows', bars: rows(ti, [11, 8, 4]) }, ti) },
      ],
    },
  ]
  // 4 to 7 · short conversations (owner, 2026-11-23) so the Investigations list has rows to sort and scroll; each touches two incidents
  const SHORT: { q: string; a: string; over: Partial<Answer>; ago: [number, number] }[] = [
    { q: 'When do illegal dumping incidents occur most frequently in Kennedy?', a: 'Mostly between 4 AM and 8 AM.', over: times([4, 11, 6, 3, 2, 3]), ago: [12, 12] },
    { q: 'Compare obstructive parking in Suba over the last 30 days', a: '18 reports in the last 30 days against 14 in the 30 before.', over: period(14, 18), ago: [10, 4] },
    { q: 'Which localities have the most parking obstruction incidents?', a: 'Usaquén and Chapinero lead.', over: { chart: 'donut', bars: [{ label: 'Usaquén', value: 24, code: 1 }, { label: 'Chapinero', value: 19, code: 2 }, { label: 'Others', value: 96 }] }, ago: [8, 6] },
    { q: 'Has illegal dumping increased in the last 7 days?', a: 'Slightly: 9 reports against 7 in the 7 days before.', over: { chart: 'period', bars: [{ label: 'Previous 7 days', value: 7 }, { label: 'Last 7 days', value: 9 }] }, ago: [2, 0.5] },
  ]
  SHORT.forEach((c, k) => {
    const pool = incs.slice(k * 2, k * 2 + 2)
    if (!pool.length) return
    chats.push({ created: NOW - c.ago[0] * DAY, updated: NOW - c.ago[1] * DAY, ids: pool.map((x) => x.id), turns: [{ question: c.q, result: answer(c.a, c.over, pool) }] })
  })
  return chats.filter((c) => c.ids.length)
}
