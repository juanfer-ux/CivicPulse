import { useEffect, useState } from 'react'
import { CASES, Card } from '@/components/ModuleStripGallery'

/** Open /#module-quiz (no sign-in): the owner picks the best layout of a bottom-strip module at each size, so the rules come from the picks (owner, 2026-12-08). Picks stay in this browser; the text at the end is what to send back. Options carry no names on purpose, so nothing steers the choice. */

type Layout = { cols: number; max?: number; short?: boolean; sideways?: boolean }
// c: the case in CASES (0 nearby, 1 two actions, 2 ten vehicles, 3 facts, 4 report texts); n: how many items
const QUESTIONS: { c: number; width: number; n?: number; options: Layout[] }[] = [
  { c: 0, width: 1460, options: [{ cols: 2 }, { cols: 4 }, { cols: 4, max: 260 }] },
  { c: 0, width: 960, options: [{ cols: 4 }, { cols: 2 }, { cols: 4, short: true }] },
  { c: 0, width: 640, options: [{ cols: 4, short: true }, { cols: 2 }, { cols: 4, sideways: true }] },
  { c: 0, width: 360, options: [{ cols: 1 }, { cols: 2, short: true }, { cols: 4, sideways: true }] },
  { c: 1, width: 1460, options: [{ cols: 2 }, { cols: 2, max: 480 }, { cols: 4, max: 340 }] },
  { c: 2, width: 1460, options: [{ cols: 5 }, { cols: 4 }, { cols: 10, sideways: true }] },
  { c: 2, width: 960, options: [{ cols: 5, short: true }, { cols: 3 }, { cols: 4 }] },
  { c: 3, width: 1460, options: [{ cols: 8 }, { cols: 4 }, { cols: 8, max: 150 }] },
  { c: 3, width: 640, options: [{ cols: 4 }, { cols: 2 }, { cols: 3 }] },
  { c: 4, width: 1460, options: [{ cols: 4 }, { cols: 2 }, { cols: 3 }] },
  { c: 4, width: 640, options: [{ cols: 2 }, { cols: 1 }, { cols: 4, sideways: true }] },
]
const LETTERS = ['A', 'B', 'C']
const KEY = 'module-quiz'

export function ModuleStripQuiz() {
  const [answers, setAnswers] = useState<{ pick?: string; why?: string }[]>(() => JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(answers)), [answers])
  const set = (i: number, patch: { pick?: string; why?: string }) => setAnswers((all) => QUESTIONS.map((_, k) => (k === i ? { ...all[k], ...patch } : all[k] ?? {})))
  const summary = QUESTIONS.map((q, i) => `${i + 1}. ${CASES[q.c].title} at ${q.width}: ${answers[i]?.pick ?? '-'}${answers[i]?.why ? ` (${answers[i].why})` : ''}`).join('\n')
  return (
    <main className="flex min-h-screen flex-col gap-10 bg-(--neutral-900) p-6 text-(--fg-primary)">
      <p className="text-body">For each question, pick the layout you would ship. Add a few words if none is right.</p>
      {QUESTIONS.map((q, i) => {
        const c = CASES[q.c]
        return (
          <fieldset key={i} className="flex flex-col gap-3">
            <legend className="mb-2 text-body-medium">{i + 1} of {QUESTIONS.length} · {c.title}, {q.width} px wide</legend>
            {q.options.map((o, k) => (
              <label key={k} className="flex w-max cursor-pointer items-start gap-3 rounded-md border border-transparent p-2 has-checked:border-(--cobalt-300)">
                <input type="radio" name={`q${i}`} checked={answers[i]?.pick === LETTERS[k]} onChange={() => set(i, { pick: LETTERS[k] })} className="mt-1 accent-(--cobalt-300)" />
                <span className="w-4 text-body-medium">{LETTERS[k]}</span>
                <Card title={c.title} width={q.width}>
                  <ul className={`grid content-start gap-x-6 gap-y-4 ${o.short ? '[&_li>span:last-child:nth-child(3)]:hidden' : ''} ${o.sideways ? 'w-max' : ''}`} style={{ gridTemplateColumns: o.sideways ? `repeat(${c.items.length}, 220px)` : `repeat(${o.cols}, minmax(0, ${o.max ? `${o.max}px` : '1fr'}))` }}>{c.items}</ul>
                </Card>
              </label>
            ))}
            <input type="text" aria-label={`Comment for question ${i + 1}`} placeholder="Why, or what you would change" value={answers[i]?.why ?? ''} onChange={(e) => set(i, { why: e.target.value })} className="h-9 w-[480px] rounded-sm border border-(--neutral-600) bg-transparent px-3 text-body-sm" />
          </fieldset>
        )
      })}
      <section aria-label="Your answers" className="flex flex-col gap-2">
        <h2 className="text-body-medium">Your answers</h2>
        <pre className="w-max rounded-md border border-(--neutral-600) p-3 text-body-sm select-all">{summary}</pre>
        <button type="button" onClick={() => navigator.clipboard.writeText(summary)} className="h-9 w-max cursor-pointer rounded-sm border border-(--neutral-100) px-4 text-body-sm">Copy my answers</button>
      </section>
    </main>
  )
}
