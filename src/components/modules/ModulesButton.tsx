import { useState, type CSSProperties } from 'react'
import { Sparkle } from '@phosphor-icons/react'
import { useModules } from '@/components/modules/ModulesProvider'
import { Button } from '@/components/ui/button'

/** Where each spark flies from the button's star, in px, and when it leaves (two small bursts). */
const SPARKS = [[-18, -9, 0], [-6, -22, 0.05], [14, -19, 0.1], [26, -4, 0.02], [20, 18, 0.12], [-3, 23, 0.08], [-19, 11, 0.15], [8, -26, 0.9], [-22, -2, 0.95], [24, 12, 1], [2, 24, 1.05]]

/** The map's AI modules button. When a module is added from an answer it calls for attention once (owner, 2026-11-30): cobalt rings blink around it and its star pops and throws sparks. Styles: `.ai-*` in index.css; with reduced motion only a still cobalt ring shows. */
export function ModulesButton() {
  const { sidebarOpen, toggleSidebar, saved } = useModules()
  const [base, setBase] = useState(saved.length) // what was already added when the button appeared: only a new one sparkles
  if (saved.length < base) setBase(saved.length) // another conversation started the modules again
  const added = saved.length > base
  return (
    <Button variant="ghost" aria-pressed={sidebarOpen} onClick={toggleSidebar} className={`relative h-(--control-icon) gap-1.5 rounded-md border border-(--neutral-600) px-3 text-body-sm shadow-lg ${sidebarOpen ? 'bg-(--neutral-600) hover:bg-(--neutral-600)' : 'bg-(--neutral-900) hover:bg-(--neutral-700)'}`}>
      <Sparkle key={saved.length} weight="regular" className={`size-4 ${added ? 'ai-star' : ''}`} aria-hidden />
      AI modules
      {added && (
        <span key={`burst-${saved.length}`} aria-hidden>
          <span className="ai-ring" />
          {SPARKS.map(([x, y, delay], i) => <span key={i} className="ai-spark" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${delay}s` } as CSSProperties} />)}
        </span>
      )}
    </Button>
  )
}
