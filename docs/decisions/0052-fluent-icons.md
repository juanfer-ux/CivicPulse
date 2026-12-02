# 0052: interface icons are Fluent System Icons (Phosphor stays for the map)

**Status:** Accepted   **Date:** 2026-12-02   **Replaces in part:** [0025](0025-phosphor-icons.md), [0029](0029-icons-bold.md)

## Context
Phosphor draws each icon once, on a 256 px grid, and scales it. At 16 px or less its regular stroke is under 1 px and looks cramped and scratched on 1x screens (decision 0050's 16 px minimum came from that). The owner wanted icons smaller than 18 px.

## Decision
- The interface uses **Fluent System Icons**, which are drawn separately at 12, 16, 20 and 24 px, in Regular and Filled. One adapter, `src/components/icons.tsx`, keeps Phosphor's names and props (`weight`, `size`, `className`), measures the size the icon really has and picks the drawing, so a screen only changes its import.
- **Phosphor stays** for the map place-category icons and for the few icons Fluent does not have (list in [design-system/icons.md](../design-system/icons.md)); the adapter falls back to it when Fluent has no drawing at that size.
- Fluent has no bold: the send arrow and the Stat Trend icons use the Filled drawing. 0050 (informing may be solid, acting is regular) stays.
- 12 px is now allowed; 14, 18 and 22 px are not drawn by Fluent, so use 12, 16, 20 or 24.

## Consequences
- 98 icons of the 142 Phosphor ones in use are mapped; the rest are Phosphor. The mapping table is in `docs/design-system/icons.md`.
- The Figma Icons page and the components that use icons still show Phosphor until they are rebuilt with Fluent.
