# ♿ Accessibility

> What we already do, the contrast numbers, and what has **not** been audited yet. Part of the [design system](README.md). Colors are in [foundations.md](foundations.md).

✅ done · 🟨 partly · 🟥 not done yet

## ✅ What we already do
| Area | Rule | Where |
|---|---|---|
| Language | Page is `lang="en"` | `index.html` |
| Touch size | Controls are **44 px** tall below 1,440 px (36 px on desktop with a mouse, icon buttons 32 px) | Mobile sizes in [foundations.md](foundations.md#-spacing-radius-controls) |
| Focus | Visible focus ring on buttons and inputs (`focus-visible`: 3 px ring plus a border change) | `ui/button.tsx`, `ui/input.tsx`, `src/lib/ui.ts` |
| Names | Icon-only buttons and bare selects have an `aria-label` (menu, close, collapse, filters); decorative icons and the ring mark are hidden from screen readers | `Sidebar.tsx`, `Dashboard.tsx`, `UsersAdmin.tsx`, `Logo.tsx` |
| Current page | The active menu item has `aria-current="page"` | `Sidebar.tsx` |
| Messages | Save feedback is `role="status"`; form errors are `role="alert"` | `UsersAdmin.tsx`, `AuthPage.tsx`, `SetPassword.tsx` |
| Dropdown | The zone dropdown is a `role="group"` of real checkboxes (not a mis-used `listbox`), exposes `aria-haspopup`/`aria-expanded`, closes on Escape (returning focus to the trigger) or an outside click | `MultiSelect.tsx` |
| Phone menu | Closes on Escape, on a backdrop tap or after a choice; full dialog treatment (`role="dialog"`, `aria-modal`, focus moved in and trapped, returned to the hamburger button on close) since it has a backdrop and is genuinely modal | `Sidebar.tsx` |
| Not only color | Status is always written (Pending, Active, Off); the map legend names each color | `UsersAdmin.tsx`, `Dashboard.tsx` |
| Skip link | "Skip to main content" is the first focusable element on every screen | `App.tsx` |
| Headings | Every screen has one `h1` (Dashboard's is visually hidden, since the screen has no visible title by design) and real `h2`s per panel (Investigate and Ask, Incident details, user panels) | `Dashboard.tsx`, `InvestigatePanel.tsx`, `UsersAdmin.tsx` |
| Landmarks | Map, incident list fallback, Stat Cards, and the incident detail panel are `role="region"` with a name | `IncidentMap.tsx`, `Dashboard.tsx` |
| Tables | `<th scope="col">`; rows are `role="button"`, keyboard-reachable and operable (Enter/Space) | `UsersAdmin.tsx` |
| Side panels | The non-modal panels (user detail, invite, incident detail) move focus in on open and return it to the trigger on close, without trapping Tab (the page behind them stays interactive, matching their actual non-modal behavior); Escape closes the two form panels | `UsersAdmin.tsx`, `Dashboard.tsx`, `src/lib/useRestoreFocus.ts` |
| Account menu | `aria-haspopup="menu"`, `role="menu"`/`role="menuitem"`, closes on Escape | `Sidebar.tsx` |

## 🎨 Contrast (checked with the WCAG formula)
AA needs **4.5 : 1** for normal text and **3 : 1** for large text and interface graphics.

| Pair | Ratio | Use |
|---|---|---|
| `foreground` `#C1C1C8` on `background` `#1F1F23` | 9.2 | Normal text |
| `foreground` on `card` `#29292E` | 8.1 | Text in cards and inputs |
| `muted-foreground` `#A9A9B2` on page / on card | 7.0 / 6.2 | Supporting text |
| `incident` `#E58C7D` on card | 5.8 | **All error text** |
| `sidebar` on `brand-primary` `#D6D6DC` | 13.0 | Text on the primary button (owner, 2026-11-02): the label stays the dark `sidebar` / `neutral-900` |
| `sidebar` on `brand-secondary` `#87DBC7` | 11.7 | Text on the primary button's hover |
| `sidebar` on `primary` `#C1C1C8` | 10.5 | Text on a `primary` fill (the default Badge; the primary button has its own color now) (rule: text on a light fill uses the `sidebar` color) |
| `sidebar` on `destructive` `#EE8688` | 7.5 | Dangerous buttons and badges now use dark `sidebar` text (light text on it was 1.7 and failed 4.5) |
| `yellow-400` `#FFEC57` on page / on card | about 13.5 / 12 | Pending dots (the values were 13.8 / 12.2 with the old `#FFEE6C`, owner changed the yellows 2026-12-02; not re-measured, about 2 % lower) |
| `orange-400` `#FF9F50` on page / on card | 8.1 / 7.1 | Reviewing dots |
| `blue-400` `#3F76E4` on page / on card | 4.4 / 3.9 | Approved dots (graphics only). Passes the 3:1 that WCAG 1.4.11 asks of graphics (owner, 2026-11-27; it was 2.5 / 2.2 with the old blue) |
| `red-400` `#EE8688` on page / on card | 6.6 / 5.8 | Rejected dots |
| `closed` / `ring` `#737381` on page / on card | 3.5 / 3.1 | Focus ring: **graphics only, never text** |
| `destructive` `#EE8688` as text on card | 5.8 | OK as text, but error text stays `incident` |

## 🔎 Sign in audit (desktop 1440 × 900, WCAG 2.2 AA, 2026-10-24)
Method: keyboard walk, computed styles and the real page in a browser, contrast math on the real video frames behind the text (27 samples over the 9 s loop), text-spacing and 320 px reflow tests. **Not done:** screen reader (VoiceOver, NVDA), other browsers, an automated tool (axe).

**Passes (measured)**
| Check | Result |
|---|---|
| 1.4.3 Text over the moving video | Worst case over the whole loop: headline 7.9 : 1 (needs 3), subtitle 6.5 (needs 4.5), card description 7.2, Forgot password 10.0. The glow never gets close to a fail. |
| 1.4.3 Other text | Button text 10.8, errors 6.9, placeholders 7.0 |
| 2.4.7 Focus visible | On focus the field border becomes `foreground` `#C1C1C8` (it was `ring` `#737381` until the `input` token moved to the same color, see decision 0022): more than 9 : 1 against the field. The 3 px halo alone is only about 1.9 : 1, so **keep the border change**. |
| 2.2.2, 2.3.1 Motion | Pause button (32 px on desktop, 44 px on phones, labelled, toggles); autoplay is off with reduced motion; nothing flashes (pulses fade over seconds); video and still are hidden from screen readers |
| 1.3.5, 3.3.8 Inputs | `autocomplete` on email and password, paste allowed, no puzzle or memory test |
| 1.4.10, 1.4.12 Reflow, text spacing | No horizontal scroll at 320 px; no clipping with line height 1.5, letter spacing 0.12 em, word spacing 0.16 em |
| 2.5.8, 2.5.3 | Targets 32–36 px (needs 24); accessible names equal the visible text |
| 3.1.1, 1.1.1, 2.1.1 | `lang="en"`, logo alt text, everything reachable by keyboard, no traps |

**Fixed in code (this audit)**
| Issue | WCAG | Fix |
|---|---|---|
| The "check your email" notice was not announced | 4.1.3 | `role="status"` |
| Errors were not tied to their fields | 3.3.1, 1.3.1 | `aria-invalid` and `aria-describedby` on the fields, `id` on the error |
| "Sign in" / "Set up your account" were not headings, and the only heading was the tagline | 1.3.1, 2.4.6 | The card title is now the page's `h1` (`CardTitle asChild`); the tagline is a paragraph |
| First Tab stop was the pause button, away from the form | 2.4.3 | The form comes first in the page order, the picture column (and its pause button) after it; the look is unchanged |
| The placeholder was the only label and disappeared while typing | 3.3.2 | A visible label above every input; the placeholder is now only an example hint ([decision 0023](../decisions/0023-labels-above-inputs.md)) |
| Field edges were almost invisible when not focused (border 1.6 : 1) | 1.4.11 | The `input` token now points at `neutral-300` `#737381` (3.8 : 1 on the panel) for every input, dropdown, outline button and role badge; focus border `foreground` ([decision 0022](../decisions/0022-input-border-neutral-300.md)) |
| 🟨 Field edges are below 3 : 1 again (1.6 : 1) | 1.4.11 | Reverted on 2026-10-26: the owner chose `neutral-400` for every control border, because `neutral-300` looked too bright ([decision 0026](../decisions/0026-control-border-neutral-400.md)). Known gap; the focus border stays `foreground` |

**Open: needs a design decision (owner)**
| Issue | WCAG | Evidence | Option |
|---|---|---|---|
| Thin body text: description at 13 px (it was weight 300 at 13.5 until the 2026-11-03 weights) | advisory | Passes contrast | Heavier weight or 14 px and up |

See the weight options on localhost: `/#components` → "Description text · weight decision" (delete that section once decided).

## 🟥 Not audited yet
| Area | What is missing |
|---|---|
| **Map** | Incidents are color-only dots on a canvas: not reachable by keyboard and no text alternative beyond the counts. The list fallback only appears when WebGL is off. Needs a decision (always offer a list view?). |
| **Zoom and text size** | 200 % zoom and larger system text are untested (a zoomed desktop falls back to the mobile layout, which helps). |
| **Automated and manual checks** | No axe or Lighthouse run, no screen-reader pass (VoiceOver) yet. |

**Fixed since the last pass (2026-10-29 review):** zone dropdown ARIA pattern, side-panel and mobile-menu focus management, table `scope`/keyboard rows, missing Dashboard headings/landmarks, missing skip link, account menu ARIA — see the "what we already do" table above.

**Corrected:** the previous note that "the sidebar width transition ignores `prefers-reduced-motion`" was stale — `Sidebar.tsx` already checks it before running the GSAP tween. The slide-out menu currently has no animation at all (instant open/close), so reduced motion doesn't apply to it. The Sign in video does follow it (no autoplay) and has a pause button; it never flashes (pulses fade in and out over seconds).

## ✔️ Before a release
1. Run an automated check (axe or Lighthouse) on the five screens, desktop and phone.
2. Walk each screen with the keyboard only: every control reachable, focus visible, no traps.
3. One VoiceOver pass over Sign in, Users and Create user.
4. Re-check contrast whenever a color changes.

- **Map focus ring (owner, 2026-10-30):** the map canvas has no focus outline, so clicking or dragging the map never draws a ring. The map still takes keyboard focus (arrow keys pan and zoom) but shows no ring; the zoom buttons keep their focus look. This is a deliberate trade-off against WCAG 2.4.7 for the map surface only.
