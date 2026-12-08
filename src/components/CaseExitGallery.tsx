import { ArrowLeft, ArrowUUpLeft } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

/** Dev gallery /#case-exit: ways to say "leave this recurrence or incident". */
const WORDS = ['Exit recurrence', 'Exit', 'Done', 'Step out', 'Go back', 'Return', 'Finish viewing']
const OPTIONS = WORDS.flatMap((text) => [
  { name: `Arrow + ${text}`, Icon: ArrowLeft, text },
  { name: `U-turn + ${text}`, Icon: ArrowUUpLeft, text },
])

export function CaseExitGallery() {
  return (
    <main className="flex h-screen flex-col gap-6 overflow-auto p-8">
      <h1 className="text-body-medium">Leaving a recurrence or incident</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(480px,1fr))] gap-6">
        {OPTIONS.map(({ name, Icon, text }) => (
          <section key={name} aria-label={name} className="flex flex-col gap-2">
            <h2 className="text-body-sm-medium">{name}</h2>
            <div className="flex items-start gap-1.5 rounded-md bg-(--map-main-roads) p-1.5">
              <div className="flex h-40 w-[300px] shrink-0 flex-col gap-2 rounded-md border border-(--neutral-600) bg-(--neutral-900) p-4">
                <span className="text-body-sm text-(--fg-tertiary)">Overview</span>
                <span className="h-2 w-3/4 rounded bg-(--neutral-700)" />
                <span className="h-2 w-1/2 rounded bg-(--neutral-700)" />
              </div>
              <Button variant="ghost" className={`h-11 gap-1.5 rounded-md border border-(--neutral-600) bg-(--neutral-900) text-body-sm px-3 shadow-lg hover:bg-(--neutral-700)`}>
                <Icon className="size-4" aria-hidden />
                {text}
              </Button>
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}
