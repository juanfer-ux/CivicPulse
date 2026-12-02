# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Civic Pulse

Civic Operations Agent prototype for synthetic parking/dumping incidents in Bogotá. All incident data is synthetic — see [README.md](README.md) for setup and current status.

**New session? Read [docs/handoff.md](docs/handoff.md) first** (where we stopped, open items, how we work). Documentation index: [docs/README.md](docs/README.md). Each topic has one document; read the relevant one before changing that area, and update it first.

## Commands

```bash
npm run dev      # Vite dev server (port 5173, or next free one)
npm test         # Vitest unit tests — run once, no watch
npm run lint     # oxlint
npm run build    # tsc -b (type-check) then vite build
```

Run a single test file: `npx vitest run src/lib/agent.test.ts`. Tests live beside the code they cover (`src/lib/*.test.ts`).

After any permission change, also run `supabase/tests/rls_smoke.sql` in the Supabase SQL editor (expect `RESULT PASS 52/52`) — see [docs/testing.md](docs/testing.md).

## Architecture (big picture)

The app is **static**: nothing runs server-side except the build. The browser talks to Supabase directly with the signed-in user's own token; Postgres row-level security is the actual access boundary, never the UI. Full diagram and stack table: [docs/architecture.md](docs/architecture.md).

- `src/components/AuthGate.tsx` gates the whole app on `src/lib/auth.tsx` session state: signed out → sign-in/sign-up, signed in with no role yet → "Access pending". Roles are assigned by a Super Admin, enforced by RLS.
- `src/components/Dashboard.tsx` composes the main screen: `IncidentMap.tsx` (MapLibre + CARTO dark basemap, falls back to a list without WebGL2), `InvestigatePanel.tsx`, `Sidebar.tsx`, `UsersAdmin.tsx`.
- `src/lib/agent.ts` is a **deterministic, rule-based planner** for "Investigate and Ask" — no LLM yet. It maps a question to exactly one SQL tool function (defined in `supabase/migrations/20261014010000_investigation_tools.sql`), then templates the answer from the returned numbers. Those tool functions are `SECURITY INVOKER`, so they run as the calling user and RLS limits what comes back — same scope rules as the dashboard queries. Rules for what the agent may/may not do: [docs/ai-agent.md](docs/ai-agent.md).
- Recommendations/decisions are append-only: an operator action creates a `recommendations` row (always `proposed`); approval/rejection is written by a database trigger that also writes the audit event — the browser cannot forge either. See [docs/incident-lifecycle.md](docs/incident-lifecycle.md). No screen writes them since 2026-11-30: the case in the conversation is stored nowhere and resets on refresh or on leaving the conversation (decision 0051).
- `supabase/functions/invite-user/` is the **only** server-side code; it's the one place a Supabase admin key is used, invoked by the browser and checked server-side.
- `supabase/migrations/` is the schema, applied in filename order — read [docs/data-model.md](docs/data-model.md) before adding or changing a table.
- Path alias `@/*` → `src/*` (see `tsconfig.app.json`, mirrored in `vite.config.ts`).

- Roles, permissions, scope (localities, incident categories), who may approve, escalate or manage users: [docs/roles-and-permissions.md](docs/roles-and-permissions.md). Source of truth for access.
- Tables and migrations: [docs/data-model.md](docs/data-model.md). AI agent tools and rules: [docs/ai-agent.md](docs/ai-agent.md). States: [docs/incident-lifecycle.md](docs/incident-lifecycle.md).
- Publishing and troubleshooting: [docs/deploy.md](docs/deploy.md). Tests: [docs/testing.md](docs/testing.md). Design rules and screen sizes: [docs/design.md](docs/design.md). Design values (tokens, text styles, components, accessibility): [docs/design-system/](docs/design-system/README.md); Figma is the source of truth.

Rules:
- If code and a document disagree, say so and ask the owner. Do not silently pick one.
- Run `supabase/tests/rls_smoke.sql` after any permission change.
- Modules that tests import stay import-free of Supabase/env (CI has no `.env`); see [docs/testing.md](docs/testing.md).
- The repository is public: never put keys, passwords, emails or private links in code or docs.
- **Desktop screens in Figma are always 1880 × 1000 (owner, 2026-11-12).** The platform is mostly used on very large screens, so "desktop" means 1,880 px wide and above, and the other size is tablet (not designed yet; do not touch it until the owner says). Every new or changed desktop screen, frame, mock-up and screen documentation uses 1880 × 1000, never 1440 × 900. Frame names that still say "Desktop 1440" are old names. The code's `desk:` breakpoint (1,440 px) is unchanged for now.
- **No phone, tablet and desktop only (owner, 2026-11-12).** Do not design, build, test or document phone layouts or 390 px checks, and do not change the screens' layout code until the owner says. The existing phone code (bottom sheet, mobile top bar, `max-desk` classes) stays as it is for now; nothing new goes there. How a tablet should look is not designed yet; see docs/design.md.
- Coding follows the **ponytail** rule (the `ponytail` plugin, level `full`, is on in every session). Climb the ladder and stop at the first rung that holds: does it need to exist, is it already in this codebase, standard library, native platform feature, an installed dependency, one line, and only then the minimum new code. No new dependency for what a few lines can do, no abstraction with one user, no speculative extras. Non-trivial logic leaves one small runnable check. Never lazy about input validation, security, data-loss handling, accessibility or anything explicitly asked for. Say "stop ponytail" to turn it off.

## Map column (every floating panel on the map)
- **Everything that floats on the map sits inside one column, at most 2,000 px wide and centered** (owner, 2026-11-09): stat cards, filters, chips, answer banner, Incident and Recurrence panels, history cards, the Recurrence header and left column. One rule in `src/index.css` (`.map-col`, on Dashboard's root) sets `--col-left` and `--col-right`; position a floating panel with `desk:left-(--col-left)` / `desk:right-(--col-right)` and never give it its own max width or centering. The map tools (home, compass, tilt, zoom) and the attribution button follow the column's right edge too (owner, 2026-11-15; before, they stayed 14 px from the map's edge): they line up with the stat cards and the Filters button, also while the Filters panel is open. Details: [docs/design.md](docs/design.md) (Layout).

## Desktop breakpoints (owner, 2026-11-30)
- Three tiers, defined in `src/lib/breakpoints.ts` (and `desk:` for 1,440): **Standard** 1,440–1,799, **Large** 1,800–2,559, **Extra large** from 2,560. The agent panel opens at 920 / 1,000 / 1,100 (`agentDefaultFor`) with a maximum of 920 / 1,100 / 1,250 (`agentMaxFor`; **and never over 40 % of the window**, owner 2026-12-01 (45 % before): 649 at 1,624, 752 at 1,880; **the map keeps at least 50 %**, so the panel and an open sidebar share the other half (640 beside a 300 px sidebar at 1,880), down to a 480 floor). The Stat Cards follow the **map column's width**, not the window: 2 × 2 under 796 px, four in a row to 1,599, six from 1,600; cards 12 px apart and at least 190 px in a row of four, owner 2026-11-30 (`statColumns`). The Stat Card number is size / line **24 / 16** Standard (`stat-md`), **28 / 20** Large (`stat`), **32 / 24** Extra large (`stat-lg`) (owner, 2026-12-01). The panel headline “Here’s what’s happening” is **24 / 22** (`headline-md`), **28 / 24** (`headline`), **32 / 28** (`headline-lg`). The content and the message box are at most 840 px at every size (`--agent-content-w`), **and the message box’s visible edges are the content’s** on the landing and in a conversation (owner, 2026-11-30). **Only a conversation of a recurrence or incident has 32 px of extra inner padding** (72 at the sides, so at most 776), **and its message box does not move in with it**: the content sits 32 px inside the box on each side (owner, 2026-12-01). Replaces the 1,600 / 2,100 / 2,600 steps. Do not add another viewport breakpoint without asking. Details: [docs/design.md](docs/design.md) (Screen sizes).

## Making a case (owner, 2026-12-02)
- **Making a case takes the panel to exactly 50 % (owner, 2026-12-02):** from "Create case" until the case is sent, the agent panel is half of the window (the 40 % limit does not apply) and the right sidebar (History and the AI modules) steps aside, so the operator can look the case over without the browsing; the map keeps the other half. `CaseFlow.tsx` sends the `case-wide` event; `App.tsx` sets the width, `Dashboard.tsx` tucks the sidebar. Sending it (or leaving the conversation) gives the earlier width and sidebar back. Rejecting a draft keeps it wide until then (a default; say if it should return sooner).

## Panel header (owner, 2026-11-30)
- **The header is part of the agent panel** (`PanelHeader.tsx`, Figma **Header** inside the Agent Panel cases, 56 px; for part of that day it spanned the whole app). With a recurrence or an incident open it shows **only that case’s street** (it belongs to the case the person tapped), over a `neutral-700` line: no reference, locality, category, status or Back (the close X is on the map); leaving them off is confirmed (owner, 2026-11-30). With nothing open: New Investigation and All localities. The collapsed menu’s logo box (`black`) is its first cell. **No collapse button** (the 44 px rail is gone). Phones keep their panel title.

## Opening a row collapses the sidebar (owner, 2026-11-30)
- **Clicking a recurrence, an incident or an investigation in the sidebar collapses it, at every desktop size.** It stays collapsed while that case is open: a window resize or closing the filters does not bring it back (`Sidebar.tsx`, `collapseForRow`). Closing that recurrence or incident opens it again if it was open before the click (owner, 2026-11-30; before, it stayed collapsed); collapsing or expanding by hand cancels that. The New investigation and Cases rows do not collapse it. A new list of openable rows in the sidebar follows the same rule.

## Pointing at the collapsed logo (owner, 2026-11-30, a try)
- With the sidebar collapsed, pointing (mouse only) at the logo in the agent panel's header slides the whole sidebar in **over** the panel, **always 300 px wide** (owner, 2026-11-30; keeping it open from there stays 300); nothing else moves. Leaving it, Escape or opening a row puts it away; its header button ("Keep menu open") keeps it open. Clicking the logo still expands it (`Sidebar.tsx`, `peek`).

## The sidebar starts collapsed (owner, 2026-11-30)
- Every load starts with the sidebar collapsed, at every desktop size (before: expanded). The logo in the agent panel's header expands it, or shows it on rollover.

## Resizing the window (owner, 2026-11-23)
- **Filters collapse the sidebar at any width (owner, 2026-11-23):** opening the filters collapses an expanded sidebar; closing or applying them brings it back, only if the filters were what collapsed it (`Sidebar.tsx`, `stepped`). Before: only at 1,600 px or below with the agent panel open.
- **The sidebar follows the window both ways:** dropping under 1,800 px collapses an open sidebar, and growing back to 1,800 px or more opens it again at its own width (`Sidebar.tsx`, `NARROW` and `auto`). It only reopens if the resize collapsed it: one the person collapsed (or expanded) with the toggle stays as they left it. Details: [docs/handoff.md](docs/handoff.md).

## Map camera (owner, 2026-11-28)
Three rules for every viewport size; details in [docs/design.md](docs/design.md) (Map camera).
- **Selected means centered:** an open recurrence, incident or report sits at the center of the free map area between the left and right side panels. Every side panel says its side with `data-float="left"` or `"right"`.
- **What an answer draws is all in view:** whatever an answer puts on the map is framed inside that area, as close as it allows. Around an open recurrence the recurrence and the places are centered together (owner, 2026-12-02) and the map turns and zooms to fit them. A person who moves the map keeps their view.
- **A report faces the operator:** opening a report of a recurrence (History or its dot) turns the map so the report is in front of the car or pile, and comes closer if it would still be covered.

## Top line of an open case (owner, 2026-11-28)
- The "AI modules" and close buttons, an incident's Overview card and anything else floating at the top start on **one line, 12 px down**. Never offset one to avoid an overlap: make room instead (`CASE_MAP_W`, `MODULES_MAP_W` in `lib/modules.ts`).

## Right sidebar (owner, 2026-11-28)
- **360 px wide** (owner, 2026-12-01; 320 before): History and the AI modules column each (`HISTORY_W`); the incident’s Overview card stays 320.
- It shows **History only** (since 2026-11-30 History begins with the recurrence's overview: dates, description, photos and numbers, **no address** (owner, 2026-11-30: the agent panel's header names it), and a second “History” title; **the floating Overview card on the map is gone for every recurrence** (owner, 2026-11-30, later; it stayed for part of that day); an incident keeps its card). Between the overview and that title sits **Trend** (owner, 2026-11-30, `TrendSection.tsx`): running total of reports, actions on the line, and the reports that followed each. **The three containers (Overview, Trend, History) move and open or close** (owner, 2026-11-30, `SidebarSections.tsx`): drag a title row or use the arrows on its grip; a click on the title opens and closes it, **with no chevron** (owner, 2026-11-30). Kept until a refresh. A new section of this column follows the same rule. **Under that title are the search and the occurrence list** (owner, 2026-11-30: hidden for part of that day, shown again once the containers could close); a report picked on the map opens History if it is closed. The AI modules are a second column, **hidden until the "AI modules" button** opens it (on a recurrence at the map's **top left**, the close X at the top right, owner's Figma 2026-11-30; on an incident both stay at the top right); it appears at the right edge and moves History left. The two windows no longer stack or swap. While the modules show, the agent panel narrows to leave the map 1,200 px, and the sidebar steps aside where the agent would drop under 680 px.

## Answers about the open case (owner, 2026-11-28)
- **Never name the open recurrence or incident again** in an answer (no type, address or reference): begin "This recurrence …" or "This incident …". Applies to every such answer, built or mocked up (code and Figma); answers about other places still name them. Rule 7 in [docs/ai-agent.md](docs/ai-agent.md).

## Charts in the conversation
- **Every chart or graph the agent shows in the conversation is at most `--chart-max-w` wide (480 px, owner 2026-11-15; the content column is at most 840 px)**, left-aligned under the answer text. One wrapper in `InvestigatePanel.tsx` (`AnswerView`) applies it to every chart type, so a new chart gets it for free; change the number only in `src/index.css`. **One exception (owner, 2026-11-30): the recurrence timeline offered in an answer fills the whole conversation column.** Details: [docs/design.md](docs/design.md).

## Scrollbars (every scrolling area in the platform)
- One style, **G** (owner, 2026-11-05): a 12 px grab area (owner, 2026-11-12: it was 10 px; the thumb sits 4 px from the edge, not 3) with a round **4 px thumb that grows to 6 px on hover**, `neutral-400` (`neutral-300` on hover), no track, **shown only while that area scrolls** (owner, 2026-11-15; it was always visible): it appears when the wheel or a drag starts in that panel and fades out 0.6 s after the last movement (Radix `type="scroll"`; native scrollbars via `data-scrolling` set in `main.tsx`). Never a different color, width or radius, in any panel, card, list or menu.
- New scrolling areas use the shadcn `ScrollArea` (`src/components/ui/scroll-area.tsx`, G is its default; use `viewportRef` for scroll code and `horizontal` for sideways). **The scrollbar always sits on the edge of its container (the panel or card), never inside a narrower centered column: make the scroll area full width and center the content inside it.** A plain native `overflow-*` area is allowed because `index.css` gives every native scrollbar the same look, but then check it in Chrome and Safari.
- Styles and the reasons: [docs/design.md](docs/design.md) (Scrollbars) and the gallery at `/#scroll`. If you change the style, change `ScrollArea`, the CSS rule in `index.css`, the docs and the gallery together.

## Icon weight: informing or acting (owner, 2026-11-28)
- **An icon that only informs (nothing to click) may be solid** (Phosphor `fill`). **An icon that is part of an action or interaction (a button, a link, a menu item, anything clickable) is `regular`.** Check it on every icon you add or touch, in code and in Figma. The Overview cards' rows are solid in `neutral-300`. Bold stays for the send arrow and the Stat Trend icons only. Why and the older exceptions: [docs/decisions/0050-icon-weight-informing-or-action.md](docs/decisions/0050-icon-weight-informing-or-action.md).
- **Icon size (owner, 2026-11-28):** interface icons are **16 px or more**; map controls and filter categories are 20 px. Under 16 px Phosphor's line is less than a pixel and looks crackled on 1x screens. When checking sizes, scan every component file (an audit that skipped files named "Gallery" missed `MediaGallery.tsx`). Map marker images are not covered.

## Figma component pages (this project)
- **No hover on the active item (owner, 2026-11-17).** An item that is already active or selected (sidebar row, tab, menu item, list row) never changes on hover: give it the active fill and keep the same fill on hover (`hover:bg-<active>`). Hover applies only to inactive items. Check it on every selectable list you build or touch, in code and in Figma (no hover variant for the active state).
- **Check strokes in detail (owner, 2026-11-27).** Whenever there is a stroke, read **Inside stroke: Included / Excluded** (`strokesIncludedInLayout`), stroke align and weight, on the instance being implemented (it can override the component). Included = CSS border plus the same padding; Excluded = subtract the border width from the padding (or use an inset ring). Compare the sizes.
- Components live on the five family pages (Actions & inputs, Data display, Navigation & layout, Map & agent, Auth & brand), grouped under the separator page `——— Components ———` (index in [docs/design-system/README.md](docs/design-system/README.md)); frames are laid out in one horizontal row.
- **Every component family page has the background `#3D3D43`** (the pages between the `——— Components ———` separator and Screens), existing and any new one. When creating a components page, set it right away.

- **Every screen is auto layout from the root to the deepest frame** (global rule, owner 2026-11-12; see `~/.claude/CLAUDE.md`). When you touch a Figma screen, make it so in the same change, and size desktop screens 1880 × 1000. When a screen changes size, fill the new space everywhere (see the global rule): no empty strips, no overlaps, backgrounds extended. "Ignore auto layout" only for background layers like the map placeholder; foreground panels go inside auto-layout boxes.

## Agent panel changes (this project)
- **Whenever the owner mentions adjustments to the agent panel (owner, 2026-11-23), check its whole subtree in Figma, not only the panel frame:** Alert and Summary row, Dashboard, the modules (Welcome_Module, CatchUp, Worth-Investigating), **the Suggestion cards and the Suggestion modules (they are children of the agent panel)**, Chat Area and Composer. Compare alignment and sizing too (auto layout primary axis MIN / CENTER / MAX, Fill / Hug / Fixed), not only sizes and padding: the Dashboard is bottom-aligned, which was missed once. Code: `AgentHome.tsx`, `InvestigatePanel.tsx`, `Composer.tsx`, `ui/alert.tsx`; write the result in docs/handoff.md.

## Figma text styles (every project)
- **Keep style families together, in order.** The text styles list is grouped by family, biggest to smallest, and each variant sits right next to its base: `title`, `title-regular`, `subtitle`, `subtitle-regular`, `subtitle-strong`, `label`, `label-regular`, `meta`, `meta-medium`, `caption`, `caption-medium`, `caption-strong`. When creating a style, put it next to its family right away (`figma.moveLocalTextStyleAfter(style, base)`), never leave it at the end of the list. Re-check the order after every style change, in Figma and in the docs table.

## Color rules (every project)
- Neutrals are always `neutral-100` … `neutral-900`, 900 = darkest. Never 950, 850 or other in-between steps.
- Color variables are always ordered from the biggest to the smallest (neutral-900, 800, 700 … 100, then accents). On every color change, re-check this order in code, docs and Figma (`collection.variableIds`).
