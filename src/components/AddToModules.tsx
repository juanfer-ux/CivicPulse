import { useEffect, useState } from 'react'
import { ArrowRight, Check, Plus } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { Button } from '@/components/ui/button'
import { timelineModule } from '@/lib/modules'
import type { TimelineView } from '@/lib/timelineViews'

/** How long after the click the Add button confirms (owner, 2026-12-04: it must be sequential): the neon line runs, the AI modules button celebrates on the map (~1 s in, the last spark fades at ~3 s), and a beat later (0.3 s, owner: a subtle one) this button changes. */
const CONFIRM_MS = 3300

/** Keeps a chart in the AI modules for later (owner, 2026-11-30); every chart is its own module, so adding one never hides the button on the others (owner, 2026-12-04). One button for both states, so the keyboard keeps its place. */
export function AddToModules({ view = 'calendar' }: { view?: TimelineView /* the chart being added: its module draws the same one */ }) {
  const { on, placed, saved, save } = useModules()
  const type = timelineModule(view)
  const saving = saved.includes(type) // clicked: the line and the celebration run first
  const [added, setAdded] = useState(saving) // then this button confirms, and the cue shows
  if (!saving && added) setAdded(false) // the modules started again
  useEffect(() => {
    if (!saving || added) return
    const t = setTimeout(() => setAdded(true), CONFIRM_MS)
    return () => clearTimeout(t)
  }, [saving, added])
  if (!on) return null
  return (
    <span className="flex flex-wrap items-center justify-end gap-3">
      {/* Once added (owner, 2026-12-04, option D6): the button itself confirms where the eyes are (it pulses cobalt twice), and a cue opens the shelf of the AI modules button (focus keeps it open), where the module now lives. The AI modules button on the map celebrates too, far from here. */}
      <Button size="sm" variant={added ? 'ghost' : 'secondary'} className={`gap-1 ${added ? 'ai-local border border-(--cobalt-300) bg-(--cobalt-600)/30 text-(--cobalt-100) hover:bg-(--cobalt-600)/30' : ''}`} aria-disabled={saving} onClick={(e) => { if (saving) return; const r = e.currentTarget.getBoundingClientRect(); save(type, r.top + r.height / 2) }}>
        {added ? <Check weight="fill" className="fill-stroke size-4 text-(--cobalt-300)" aria-hidden /> : <Plus weight="regular" className="size-4" aria-hidden />}
        {added ? 'Added to my AI modules' : 'Add to my AI modules'}
      </Button>
      {/* once it is on the map there is nothing to go and see */}
      {added && !placed.some((p) => p.type === type) && (
        <button type="button" onClick={() => document.querySelector<HTMLElement>('[data-ai-modules]')?.focus()} className="sx-pop inline-flex items-center gap-1 rounded-sm px-1 text-caption-medium text-(--cobalt-200) underline-offset-4 hover:text-(--cobalt-100) hover:underline focus-visible:outline-2 focus-visible:outline-(--cobalt-300)" style={{ animationDelay: '.4s' }}>
          <ArrowRight weight="regular" className="size-4" aria-hidden />See it in AI modules
        </button>
      )}
    </span>
  )
}
