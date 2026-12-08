/**
 * The agent panel's landing, New Investigation (owner's Figma Agent Panel- New Investigation, 2026-12-05): the headline and a two-line description under it; the AI note sits at the top of the panel and the message box under the headline (`InvestigatePanel.tsx`). The greeting's data cards, the "Today's top localities" donut, "Recurrences to investigate" and the quick suggestions are gone (they are in git history before 2026-12-05).
 * Headline (owner's Figma, 2026-12-05, three styles, Zalando Sans Expanded Light, 2 %): the one `headline` style per breakpoint (Device variable `text/headline`, fifth pass): Standard 24 / 32 (2026-12-06), Large 32 / 40, Extra large 48 / 52; `fg-emphasis`, left aligned.
 */
// A line break after “you” at every width (owner, 2026-12-05). Smoothing for the headline and display styles is one rule in `index.css`.
export function AgentHome() {
  return (
    <div className="flex flex-col gap-(--gap-headline) px-1.5"> {/* Figma Instruction (owner's Figma, 2026-12-06): headline to description 16 / 24 / 32 px at Standard / Large / Extra large (`--gap-headline`) */}
      <h2 className="font-display text-headline text-(--fg-emphasis)">What would you{' '}<br />like to investigate?</h2>
      <p className="text-body text-(--fg-secondary)">CivicPulse AI groups related reports into patterns.<br />Nothing goes to the authorities until you’ve reviewed it.</p> {/* Figma Description (owner's Figma, 2026-12-07): body 14 / 24 at every size, `secondary`, a break after "patterns." */}
    </div>
  )
}
