/**
 * The agent panel's landing, New Investigation (owner's Figma Agent Panel- New Investigation, 2026-12-05): the headline and a two-line description under it; the AI note sits at the top of the panel and the message box under the headline (`InvestigatePanel.tsx`). The greeting's data cards, the "Today's top localities" donut, "Recurrences to investigate" and the quick suggestions are gone (they are in git history before 2026-12-05).
 * Headline (owner's Figma, 2026-12-05, three styles, Zalando Sans Expanded Light, 2 %): Standard `headline` 20 / 28, Large `headline-md` 24 / 30, Extra large `headline-lg` 32 / 38; `fg-emphasis`, left aligned.
 */
// A line break after “you” at every width (owner, 2026-12-05). Smoothing for the headline and display styles is one rule in `index.css`.
export function AgentHome() {
  return (
    <div className="flex flex-col gap-4 px-1.5"> {/* Figma Instruction: 16 px between the headline and the description */}
      <h2 className="font-display text-headline-lg text-(--fg-emphasis) desk:text-headline desk:large:text-headline-md desk:xlarge:text-headline-lg">What would you{' '}<br />like to investigate?</h2>
      <p className="text-body-sm text-(--fg-secondary)">CivicPulse AI groups related reports into patterns.<br />Nothing goes to the authorities until you’ve reviewed it.</p> {/* Figma Description (owner's Figma, 2026-12-05): body-sm 13 / 20, `secondary`, a break after "patterns." */}
    </div>
  )
}
