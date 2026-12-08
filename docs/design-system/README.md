# 🎨 Design system

> **Status:** 🟩 In use. Figma and code reconciled on 2026-10-21. 🔐 The repo is public: the Figma link is kept out, ask the owner for it.
> Brand, screen sizes (no phone) and workflow: [../design.md](../design.md). This folder is the detailed spec.

✅ done · 🟨 differs or partly done · 🟥 gap · ⬜ not built

## 📚 Files
| File | What is in it |
|---|---|
| [foundations.md](foundations.md) | Typeface, text styles, the 14 colors, spacing, radius, control sizes, breakpoint |
| [components.md](components.md) | shadcn and app components (Figma name and code file), and the patterns |
| [accessibility.md](accessibility.md) | Rules we follow, contrast numbers, and what is not audited yet |

Split `components.md` by group (forms, navigation, data display, overlays) once it passes about 300 lines.

---

## 🧭 Principles
1. **Figma wins** ([decision 0013](../decisions/0013-figma-is-the-source-of-truth.md)). If code and Figma disagree, change the code, or change Figma first and say so here.
2. **Built on shadcn/ui.** Code uses the shadcn components in `src/components/ui/` with Figma's values; token names match on purpose (`--background`, `--card`, `--ring`…).
3. **Dark only** ([decision 0005](../decisions/0005-dark-only-figma-tokens.md)). Figma's Light theme was removed (2026-10-22).
4. **No hard-coded values.** Use tokens (`text-body`, `bg-card`, `rounded-sm`), never a loose `13px` or `#1c1c1e`. **13 colors, no more.**

---

## 🖼️ Screens and the Figma file
**Desktop screens are always 1880 × 1000 (owner, 2026-11-12; see [design.md](../design.md)); frames named "Desktop 1440" are old names.** **Latest (2026-11-28):** the Screens page holds **Map · Recurrence selected** (History only, the AI modules button) and **Map · Recurrence selected · AI modules** (modules shown, sidebar hidden, agent 680), and **Map · Incident selected** (the Incident Overview under the AI modules button; no right sidebar), all auto layout, the Overview card on the buttons' top line (the recurrence screen's agent panel is 700); the agent panel's header reads **All localities** everywhere. The previous incident screen is kept as "earlier layout". Ten screens on the Figma **Screens** page, built only from the components in [components.md](components.md): Sign in, Set up your account, Map, Users (person panel open), Create user (form open), each at desktop **1440×900** and mobile **390×844** (Device **Mobile** mode).

Figma pages: Cover, Foundations, a separator page `——— Components ———` followed by five **component family** pages (below), Screens, Icons, Archive · earlier concept, Code to Figma (flat captures). Variable collections: Colors (16), Radius, Spacing, Typography, Device (Desktop, Mobile), Map.

Which page holds which component (the "Components · " prefix was replaced by the separator page on 2026-10-27; moving a component between pages keeps its instances):

| Page | Components |
|---|---|
| Actions & inputs | Button, Input, Textarea, Select, Select Menu, Checkbox, Multi-select, Form Field |
| Data display | **Stat Trend Tooltip** (2026-11-24, trend = above, about, below, low), Badge, Status Badge, Role Badge, Avatar, Card, Stat Card (trend: above, about, low, below), Table Row, User Card, Incident Row, Incident Card (with Media Tile, Video Player, Detail Row), Alert, Skeleton, Separator |
| Navigation & layout | **Sidebar Item Menu** (2026-11-30, state = default, hover, active), **Sidebar User** (2026-11-30), Sidebar, Sidebar Item Recurrence / Incident / Investigation, Nav Item, Tab Bar, Sheet Tabs, Mobile Top Bar, Section Header, Panel Header, Side Panel, Drawer, Scroll Bar (vertical and horizontal, default and hover; style G), **Sidebar Modules** and **Module Settings Menu** (2026-11-09, decision 0049) |
| Map & agent | **Module Card** (2026-12-08: title only, AI note; default modules held and nearby), **AI Module Note Tooltip** (2026-12-08), **Module Shelf Card** (2026-12-08, State = Rest, Pointed), **Overview Section** (2026-11-30, the History column’s overview), **Trend Section** and **Report Action Row** (2026-11-30, the History column section), **Plate_Numer** (2026-11-30, the plate tag), **Solution Card** (2026-11-30, state = closed, hover, open), **Efficacy** (value = 0 to 100), **Case Card** (state = draft, edit, reject, confirm, sending, sent, rejected), **Solution Marker** (type = no-parking, posts, patrol, car-park), **Case Actions** (2026-11-28, set, `modules` = hidden, shown: the AI modules button and Close at the map's top right), **History Notification** (2026-11-28, set, `type` = cleared, partial, no-effect, unknown, not-recorded, resolved, reopened; History's cards are its instances), **Incident Hover Card** (restyled 2026-11-25 like the Recurrence Card, in code), **Send Button** (2026-11-26, state = default, hover, focus, pressed, disabled; used inside the Composer), **Opened Report** (2026-11-26, a report opened in the right column), **Incident Status Pill** (2026-11-25, status = pending, reviewing, approved, rejected), **Recurrence Status Pill** (2026-11-24, status = active, monitoring, resolved, archived), **Agent Panel · Empty · Recurrence** and **· Incident** (2026-11-23, no conversation, in the Agent Panel frame), (the old Map Marker and Map Pin frames were deleted 2026-11-05, the owner's call: the Archive page keeps unlinked copies) Incident Radius, Filters Card (replaced by Filter Chip and Filter Bar, with Status Dot), Agent Panel, Composer (2026-11-16, standalone: its own message field and send button, variants landing and conversation), Agent Panel · Conversation, Agent Panel · Collapsed, Welcome_Module, CatchUp_Module, Worth-Investigating_Module, Quick Questions, Question_Sugestion_Card, Category_Card, Data_Card_Small, Data_Card_Medium (the agent panel's landing; the old Suggestion card was replaced by these, 2026-11-12), Message, Action Card, Answer Chart, Answer Chart · Donut, Answer Chart · Bar List, Answer Chart · Dot Matrix, Answer Chart · Rows, Answer Banner, Map Zoom, Map Legend (two pills: recurrences and incidents), Recurrence Marker (category × status × 3 sizes by zoom), Recurrence Radius (status), Recurrence Panel, Recurrence Timeline Card and Recurrence Occurrences Card (desktop 542 + 361, 24 px apart, 360 tall; phone 358 each), Recurrence Status Dot (round swatch), Incident Marker (status × 4 sizes by zoom, with a dumping set), Incident Ring (round selected ring), **Module Card** (module x area variants: column, bottom), **Answer Chart · Recurrences**, **Answer Notes**, **Agent Panel · Collapsed**, **Map Column**, **Module Offer**, **Docking Zones** (the three docking areas, redrawn 2026-11-09), **Report Photos Carousel, Report Photos Carousel · Cover**, **Recurrence Panel · Header**, **Overview** and **History** (2026-11-09; the old Recurrence Timeline Card is renamed "retired"), **Report Photos Carousel · Cover** (2026-11-27, the 180 px photos at the top of the Overview card), **Answer Chart · Time of Day**, **· Two Periods**, **· Places** (the app's own) and **· Pie**, **· Radar**, **· Radial**, **· Stacked Bars** (shadcn types, not used by the app yet) (2026-11-27), **Incident Overview** (2026-11-27), **Tools Window Header** (2026-11-29, window = history, modules) and **AI Modules** (the right sidebar's modules window) |
| Auth & brand | Auth Card, Logo |

Rules (also in `CLAUDE.md` and the owner's Obsidian note *Design System Rules - Figma Pages and Layout*): frames on each page sit in **one horizontal row** (left to right, 100 px apart, same y), and every Components page has the background **`#3D3D43`**, including pages created later.

---

---

## 🟥 Gaps and decisions
| | Item |
|---|---|
| 🟥 | **Code Connect** is not available: Figma allows it only on Organization or Enterprise plans. The "Code" columns above are the mapping until then. |
| 🟨 | Table Row columns share the width equally in Figma; the code table lays columns out automatically. |
| 🟥 | Cover and a few old frames still use Gilroy text, a font Figma does not have; they should use Manrope. |
| 🟨 | Earlier-concept components remain in Figma (see components.md). |
| 🟨 | The Sign in picture is a looping video in code; Figma still shows the old wave picture ([decision 0021](../decisions/0021-auth-picture-is-a-video.md)). |
| ⬜ | Textarea in code (the agent composer is an Input today). |
