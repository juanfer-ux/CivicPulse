/**
 * The agent panel's landing, New Investigation (owner's Figma Agent Panel- New Investigation, 2026-12-05): only the headline; the AI note sits at the top of the panel and the message box under the headline (`InvestigatePanel.tsx`). The greeting's data cards, the "Today's top localities" donut, "Recurrences to investigate" and the quick suggestions are gone (they are in git history before 2026-12-05).
 * Headline (owner's Figma, 2026-12-05, three styles, Zalando Sans Expanded Light, 2 %): Standard `headline` 20 / 28, Large `headline-md` 24 / 30, Extra large `headline-lg` 32 / 38; `fg-emphasis`, left aligned.
 */
// A line break after “you” at every width (owner, 2026-12-05). Smoothing for the headline and display styles is one rule in `index.css`.
export function AgentHome() {
  return (
    <h2 className="px-1.5 font-display text-headline-lg text-(--fg-emphasis) desk:text-headline desk:large:text-headline-md desk:xlarge:text-headline-lg">What would you{' '}<br />like to investigate?</h2>
  )
}
