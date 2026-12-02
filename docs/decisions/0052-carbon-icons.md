# 0052: interface icons are Carbon (Phosphor stays for the map)

**Status:** Accepted (on trial, 2026-12-02)   **Date:** 2026-12-02   **Replaces in part:** [0025](0025-phosphor-icons.md), [0029](0029-icons-bold.md)

## Context
Phosphor draws each icon once, on a 256 px grid, and scales it: at 16 px its regular stroke is under 1 px and looks cramped and scratched on 1x screens. Fluent was tried first (separate drawings at 12, 16, 20 and 24 px) and rejected by the owner the same day: too round, and still soft at small sizes.

## Decision
- The interface uses **Carbon** (IBM): square, geometric, drawn on a 32 px grid with 2 px strokes, so at 16 px the line is exactly 1 px on the pixel grid. One adapter, `src/components/icons.tsx`, keeps Phosphor's names and props (`weight`, `size`, `className`), so a screen only changes its import.
- **Phosphor stays** for the map place-category icons and for the few icons Carbon does not have ([design-system/icons.md](../design-system/icons.md)).
- `fill` and `bold` use Carbon's filled version where one exists (often a filled circle or shape of its own), else the regular icon. 0050 (informing may be solid, acting is regular) stays; bold stays for the send arrow and the Stat Trend icons.
- **16 px is the smallest sharp size.** Under 16 px the line is under 1 px. Carbon is also softer at 20 and 24 px (1.25 and 1.5 px lines); 32 px is sharp again.

## Consequences
- 93 of the 98 icons the interface uses are mapped; 5 stay Phosphor. Some filled versions are a different shape from the outline.
- The Figma Icons page still shows Phosphor until it is rebuilt.
- If 12 px icons are needed, Carbon does not solve them (Octicons has a 12 px drawing; not adopted).
