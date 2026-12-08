# 🤖 AI agent: "Investigate and Ask"

> **Status:** 🟨 Draft (2026-10-17). Source: `src/lib/agent.ts`, `src/components/InvestigatePanel.tsx`, the SQL tools in `supabase/migrations/`.
> 🔐 What each role may see: [roles-and-permissions.md](roles-and-permissions.md). Tables: [data-model.md](data-model.md).

## 🎯 What it is
A question box. An operator asks about the incidents they are allowed to see; the agent answers with numbers, a small chart, the evidence behind them, and its limitations, and draws one indigo incident radius per wide group (reaching 320 m or more from its center) of the relevant incidents on the map (groups: incidents within 1.2 km of each other; the circle covers the whole group, in meters, so its size follows the group; tight hotspots, like repeated reports or the area for tomorrow, show only their pins) and moves the map to show the whole answer and, while the answer is shown, hides the others and limits the header count, the summary card and the status counts to the answer's incidents. **The agent recommends. The human decides.**

## ⚙️ How it works today (mock mode)
```mermaid
flowchart LR
  Q["💬 Question"] --> P["🧭 Planner (rules, no AI)"]
  P --> T["🛠️ One SQL tool (runs as the signed-in user)"]
  T --> N["🔢 Numbers from the database"]
  N --> A["📝 Answer template + evidence + limitations"]
  A --> M["🗺️ Highlight on map"]
```
- 🧭 The **planner** picks one tool from the question's words. Today it is plain rules in code.
- 🛠️ The **tools** are database functions that run **as the user**, so row-level security applies. The agent can never return rows the user cannot see.
- 🔢 **All numbers come from SQL.** Text is a template filled with those numbers. Nothing is invented.
- 🏷️ The panel no longer shows a "Mock mode" badge (removed 2026-10-22 at the owner's request). Until 2026-11-23 each answer listed its limitations, including that the records are synthetic.

## 🗂️ Categories
Say "illegal dumping" or "parking" in the question to limit it to that category. With no category named (or both), the agent uses **all categories you may see** and says so in every answer ("Category: ..."). Specialists only ever get their assigned categories.

## 🔎 The investigations (five, and the two places questions)
| | Question type | Tool (SQL function) | Notes |
|---|---|---|---|
| ✅ A | Which localities have the most incidents? | `tool_incidents_by_locality` | Ties are reported, not hidden |
| ✅ B | When do incidents happen (in a locality)? | `tool_time_distribution` | Bogotá time, 4-hour blocks, busiest weekday |
| ✅ C | Which locations have repeated reports? | `tool_recurring_locations` | **Exact** (same described place) vs **approximate** (~200 m); never claims "same event" |
| ✅ D | Have incidents increased over the last N days? | `tool_period_comparison` | Default 30 days; no percentage if the previous period is empty; flags small samples and incomplete periods |
| ✅ E | Which area deserves a look tomorrow evening? | `tool_candidate_areas` | Ranks by 16:00 to 20:00 incidents over 90 days; produces a **proposal for human review** |
| ✅ F | What is around this recurrence? (owner, 2026-11-23) | `tool_recurrence_places` | Needs an **open recurrence**; the stored OpenStreetMap places within 100 m, nearest first, as a list with distances; the map draws the listed places as soon as the answer arrives (blocks, stems, markers, also beyond the circle; since 2026-11-28, a button and the nearest ten inside the circle before), and **Hide places on map** removes them. Context for the person, never a cause; says the map is volunteer-made |
| ✅ G | What nearby could explain why it keeps coming back? (owner, 2026-11-28; also "Why does this keep happening here?") | `tool_recurrence_places` + the recurrence's confirmed reports | Needs an **open recurrence**. Up to **three kinds** of places that could explain that category, the commonest first, each with its count, nearest distance, a **fixed reason** ("may", "worth checking") and the nearest one's name. Parking: one sentence on whether **report times** fall in the kinds' general busy hours (a kind is named only when more than half fit; under 3 reports, none). Dumping: times are not compared (a report says when waste was noticed, not left). Opening hours are not stored. Never says a place is the cause. The map draws **exactly what the rows show**: the nearest place of each kind (rule, owner 2026-11-28: the map and the answer show the same places) |
| ✅ H | Do you have any recommendations for solving this for good? (owner, 2026-11-30; "Give me 3 solutions to solve this for good" before, still understood) | the recurrence's confirmed reports and actions + `tool_recurrence_places` | Needs an **open recurrence**; drafted for the narrow-street case only (a `narrow_street` report on Calle 12B), otherwise it says it has none. Thinking steps, the AI note, three compact cards; the tapped one is drawn on the map. See Solutions and case |

🗣️ **Spoken voice (owner, 2026-11-30):** the timeline, nearby, causes and solutions answers are written as a person would say them, in the first person where the agent acts (“I would treat these as leads worth checking, not as proof of the cause”), with the same counts, hedges and “This recurrence …” opening. No “Timing:” labels. The solutions answer says the recurrence “has come back after everything tried so far” only when a report is later than the last action (`solutionsText`).

⏳ **Loading takes its time (owner, 2026-11-30):** every answer shows what it is doing, one step at a time, 1.1 s a step (the options four steps, about 4.4 s; the others two, about 2.2 s); preparing the case 2.8 s, sending 2.6 s. With reduced motion there is no wait before an answer.

🗺️ **The map is for “where” (owner, 2026-12-08):** an answer about when, or a comparison of periods, draws nothing until its **Show on map** button is pressed (`drawsOnMap` in `lib/chats.ts`); inside a case it therefore stays in the case until then. Where a line below says every answer draws, this one wins.

🗂️ **A city-wide question inside a case (owner, 2026-12-01):** when its answer draws on the map, the open recurrence or incident closes and that question and answer **move to a new investigation**; the case keeps its earlier turns (`moveLastTurn` in `lib/chats.ts`).

Unsupported questions get an honest "I cannot answer that yet". The agent does not guess.

## 🧭 Questions about the surroundings of an open recurrence (design; owner and agent, 2026-11-23; the cause question built 2026-11-28)
"What is around this recurrence?" (row F above) is a **lookup**: it lists places. An operator analyzing a recurrence does not want an inventory, they want to know whether the surroundings change what they should do. So the agent should answer questions about **intent**, using the same stored places and the same tool (`tool_recurrence_places`), filtered and ordered by the recurrence's category and subtype.

| What the operator is really asking | Question to mock | What the answer picks out |
|---|---|---|
| **Does it matter more than usual?** (priority) | "Is this blocking or affecting anything important?" | Schools, clinics, bus stops, police or fire stations and pharmacies within a short distance: what, and how far. |
| **Why does it keep happening here?** (cause to check) | "What nearby could explain why it keeps coming back?" | Parking: restaurants, bars, offices, shops, parking lots. Dumping: markets, restaurants, construction, waste points. |
| **Who can help?** (action) | "Who nearby should know or could help?" | Businesses and institutions at the spot, and the police or fire station, for outreach or enforcement. |

How these answers behave:
- 🏷️ **They read the recurrence.** An access ramp or a pedestrian crossing cares about the school and the clinic; a dumping recurrence cares about what produces waste. The same places read differently for each category and subtype.
- 🥇 **They lead with the few places that matter,** not the nearest ones (this also fixes lists of 40 places). The kinds that matter first: education, health, transport, civic.
- 🧑 **The person still decides.** The wording is "could explain" and "worth checking", never "this is the cause"; it is in the sentence itself, not in a disclaimer (disclaimers are not shown under answers since 2026-11-23).
- 🔁 **Same machinery.** Same tool, same "Show places on map" button, same map layer; the planner (rule-based) maps these phrasings to the new answers, and "what is around this recurrence?" stays as the general fallback.
- 🟨 **Built:** the cause question (2026-11-28; `causeGroups` and `causeTiming` in `lib/places.ts`, `causesAnswer` in `lib/agent.ts`; row G above). Offices are only recognized when the map labels them `office` or `company`. **Not built:** the priority question and the help question.

### 🎬 Demo flow for the video (owner, 2026-11-29)
The demo case is **Cl 12B #3-30** (La Candelaria; the stored text ends “, calle angosta”, which the screens drop), row 1 of Recurrences: cars park along a narrow one-way street, often with no sign, and others cannot pass. Made-up reports on a real street. **Loaded on 2026-11-29** (PR-00097, active: 14 reports, 10 occurrences, 3 interventions, 34 places). To reload, run in the Supabase SQL editor, in this order: [`20261129000000_narrow_street_subtype.sql`](../supabase/migrations/20261129000000_narrow_street_subtype.sql), then [`narrow_street_demo.sql`](../supabase/seed/narrow_street_demo.sql). Running `recurrence_places.sql` again deletes this case's places, so reload this case after it. It replaces Cra 7 #120-18 (a ramp case, 2026-11-28), which stays in the data.

The next question shows as a button above the composer (`lib/demoScript.ts`); **it is only the owner’s reminder: in a recorded run every question is typed, the button is never clicked** (owner, 2026-12-01). `?script=0` hides it, and a reload starts the flow again. The click-by-click run is in [demo-script.md](demo-script.md).

| Step | Question | What to show |
|---|---|---|
| 1 | Can you walk me through what’s been happening here? | **A spoken summary only, no chart** (owner, 2026-12-04): four short paragraphs (`timelineSummary`, owner 2026-12-04, “give more detail”): how often and over what period (“This recurrence has been reported 14 times, on 6 different days over 11 weeks, from … to …”, the busiest day), when in the day and the week, how many plates and whether they come back, and the actions on record with what came after the first one |
| 2 | Is there a way I can see that information in a timeline? | The **calendar** with a short lead (“Yes. Here is the same history on a calendar …”); the other views as links (**check whether the same vehicle comes back**: one lane per vehicle). Point at a day, click it, click an action: the map follows (2026-12-01) |
| 3 | What is around this recurrence? | The nearest places, on the map at once |
| 4 | What nearby could explain why it keeps coming back? | Three kinds with reasons and timing, joined to the recurrence on the map |
| 5 | Do you have any recommendations for solving this for good? | The thinking steps, three options; tap one to draw it, then create the case and send it (simulated) |
| 6 | When do parking obstruction incidents occur most frequently in La Candelaria? | The day's chart, in the case; **Show on map** closes the recurrence, opens the question and answer as a new investigation and shows the locality (2026-12-08) |
| 7 | Which parking obstruction recurrences need the most attention? | The ranked list |

### 🕰️ The history of a recurrence: ask the goal first (owner, 2026-11-30)
**Two questions, not one (owner, 2026-12-04):** “Can you walk me through what’s been happening here?” (kind `summary`) is answered **in words only** (the calendar's own counts, `timelineTalk`), with no chart; the next one, “Is there a way I can see that information in a timeline?” (or “show me a timeline”), **draws the calendar**, with a short lead and the other views as links. Before 2026-12-04 the first question drew the calendar at once. A general question about the history **draws the calendar straight away** (owner, 2026-11-30, option C; a question with three rows before). **It reads as a conversation, not a chatbot menu:** the words above the chart say what it shows (`timelineTalk` in `lib/timelineViews.ts`; counted by code, a guess marked “suggests”), the other views are offered as links in a sentence (“If it helps, I can also …”), and **Add to my AI modules** sits in the chart's title row, shown on pointer or keyboard focus (always on touch).

| The person asks | View | Words the planner recognizes |
|---|---|---|
| Is the same vehicle coming back? (not offered for dumping: no plates) | One lane per vehicle | plate, same vehicle |
| When should we send a patrol? | Time of day | patrol, time of day |
| How often does it happen, and on which days? | Calendar, a column a week | how often, calendar, which days |

A fourth view, the story in words, was removed the same day (owner): the History column already tells it.

The numbers and lines are computed from the recurrence's own reports and actions (`lib/timelineViews.ts`), never by a model.

### 💡 Solutions and case (owner, 2026-11-29; solutions built, case not built)
After the cause question the operator asks for **three solutions to stop it for good**. Intended reasoning, built from what the app holds: the reports (what people say, times, vehicles), their photos and videos (the owner will supply photos; nothing reads them automatically in the prototype), past actions and their outcomes, and the places around from the earlier answers. A short thinking sequence, three options in the chat, each drawn on the map; the chosen one becomes a case the operator approves and sends (send is simulated). Draft options: (1) no-parking signs and a painted kerb, (2) posts so one side or none can be used, (3) patrols at peak hours plus signs to nearby parking. Each says "check on site"; a missing sign is not stated to make parking allowed. How each one would be drawn on the map is shown in the local gallery `/#solutions` (look chosen: soft neutral, appears then flows) and `/#solutions-chat`. **Built in the app (2026-11-29):** compact cards that open on tap (chosen), thinking steps shown for about 3 s, the tapped option drawn on the map around the recurrence (`SolutionsAnswer.tsx`, `SolutionOverlay.tsx`, `lib/solutions.ts`); a drawing and an answer's places are never on the map together; leaving the recurrence clears it. The words, points and drawings are written for the demo street; the counts on the cards are counted from the recurrence's data. **Cleared map (owner, 2026-11-29):** from the cause question on (and while an option is drawn), the menu sidebar collapses, the Overview card and History are put away and the AI modules close, until the recurrence is left; the buttons bring each back, and leaving restores what was open. While an option is drawn the **Overview card and History are put away** (owner, 2026-11-29: between them only about 170 px of map showed at 1880), so the drawing has the whole map. An **Overview** button (top left) and a **History** button (beside AI modules) show while their panel is hidden; the open panel carries a hide button (the eye): on the top line there is no room for the buttons and both panels at once. Closing the option brings everything back and the map returns to its earlier view.

**Estimate, pros and cons (owner, 2026-11-29):** each option shows **Efficacy** at the right of its title line (owner, 2026-11-30): ten 12 × 4 px fully rounded segments (16 × 8 before) in three bands (`orange-500` 1–3, `yellow-500` 4–6, `green-500` 7–10; empty `neutral-700`) and the percentage, then **Why this:** one sentence from the recurrence's own counts, shown with the card closed and open (owner, 2026-11-29; `why` in `OPTIONS`); on the open card the title line is filled `neutral-800` and everything under it is `black`, with a `neutral-600` outline (`neutral-700` closed; owner, 2026-11-30); the card opens and closes with the History reports' 0.32 s height transition, apart from **How this is estimated** (the points, only when open); lines between the card's sections and between pros and cons, pros, cons, what to check on site, and how the percentage was worked out. “Efficacy” here is **how well the option answers the evidence, not a chance of success** (nothing records how often these solutions work), and it comes from code, not a model (rule 1): stops parking with nobody there 40, works at the reported hours 20, answers "there is no sign" 20, gives drivers another place 10, not tried here before 10; signs 50, posts 80, patrols 30 (`CHECKS`, `OPTIONS`, `fit` in `lib/solutions.ts`). The points, shares and pros and cons are a draft for the owner to confirm. The galleries use the demo case's counts (`DEMO_FACTS`, tested against the seed); the conversation counts them from the recurrence's reports, actions and places (`factsOf`).

**AI note (owner, 2026-11-29):** the three options carry one note, read before the numbers: “AI estimates, not confirmed. They come from this recurrence’s reports and can be wrong. Check on site before deciding; the final decision rests with the responsible official.” Shape chosen: the app's alert.

### 📨 The case: approve and send (built 2026-11-29; decision [0051](decisions/0051-case-from-a-solution.md))
The picked option becomes a **case** that a person approves and sends. The agent drafts; the person decides (rule 5). **Sending is simulated**: nothing leaves CivicPulse, and the screen says so.

| Step | What the operator sees |
|---|---|
| 1 | In the open option: **Create case** |
| 2 | A case card in the conversation: **To** (default: the agency of the past actions), subject, the problem with its counts, the proposed action, evidence (reports, past actions, places, photos), what to check on site, efficacy, the AI note |
| 3 | **Edit** (recipient and message), **Reject** (with a reason), or **Approve and send**: approving is sending, with no second confirmation (owner, 2026-12-02); the send says “Sending (simulated)…” |
| 4 | **Sent (simulated)**, date and who approved; a **snackbar** at the bottom of the map (“Case sent to … (simulated)”; 8 s, waiting while pointed at or focused). The History column shows the entry; while History is put away the snackbar offers “View in History”. The recurrence **stays Active**: nothing has been done on the street yet |

- **Nothing is stored (prototype, owner 2026-11-30).** The case and the decision live in the open conversation only: **a refresh, or going to another conversation, puts the case back to not sent**, and History drops its “Case Sent” entry. Before, a case was written to `recommendations` and `decisions`; rows written then are no longer read.
- **Sending waits 5 s and can be undone (owner, 2026-12-04):** after **Approve and send** the card shows a progress bar and **Undo**; Undo puts the case back to a draft and nothing is announced. **Closing the case, or opening another, wipes its conversation**, so reopening it starts from nothing.
- **Sent** shows in History while that conversation is open; nothing writes the problems layer (decision 0030), so the status does not change.
- **Left out of the first version:** escalation (the function exists; the queue screen for admins does not) and an inbox of cases.
- **Recurrence in the case (owner, 2026-11-29):** the subject begins “Recurring problem:” and a section under the recipient says it keeps coming back (returns, occurrences, reports, first and last dates, and that it was reported again after the last action), all counted by code.
- **As built:** layout **two columns** (the label at the left, the content at the right; owner, 2026-11-29, replacing Sections the same day); `CaseFlow.tsx` (conversation), `CaseCard.tsx` (the card). **Create case** shows only to a role that may propose and decide. **The photos are placeholders** until the owner's images arrive.

## 🗑️ Dumping questions from other angles (mock-up, 2026-11-27; not built)
In Figma: **Quick Questions · Dumping Angles** (page Map & agent). Basis: the owner's research notes, the app's data and a web search (road access and vacant land appear as predictors in studies abroad; nothing solid on how often dumping returns after cleanup).

| Question | In the app today |
|---|---|
| Has illegal dumping increased in Bosa in the last 30 days? | Yes |
| When do illegal dumping incidents occur most frequently in Ciudad Bolívar? | Yes |
| Which area might deserve a dumping inspection tomorrow evening? | Yes |
| Which locations get construction debris again and again? | Partly: the subtype is ignored |
| What kind of waste is most common in Kennedy? | No (subtypes exist: household waste, construction debris, bulky items) |
| Which dumping spots came back after a cleanup, and how fast? | No (cleanups and returns are recorded; suggested first) |
| Where did a cleanup only remove part of the waste? | No (outcome `partial` is recorded) |
| What nearby could be producing this waste? | No (designed above) |
| Can a truck stop here easily, or is there open land? | No (the stored places may not cover it) |
| Which spots could use outreach about collection times before fines? | No |

## ♿ Accessibility gap questions (mock-up, 2026-11-27; not built)
In Figma: **Quick Questions · Accessibility** (page Map & agent). The angle (owner): what is **missing** for people to get around, not what is blocked. Basis: secondary reports of a 2026 Mobility Secretariat study of the historic centre (very uneven sidewalk widths, damaged sidewalks, too few ramps) and a 2026 project diagnosis of routes for people with reduced mobility. Verify against the original documents before quoting.

| Question | Needs |
|---|---|
| Where does the accessible route break: missing ramps, or narrow or damaged sidewalks? | An inventory of ramps and sidewalks |
| Which schools, clinics and bus stops cannot be reached without steps? | The same, plus clinics as their own place type |
| Where would fixing one ramp or sidewalk help the most people? | The same, plus a stated ranking rule (a proposal for a person, not a score) |

None is answerable today: the data holds parking and dumping reports, not the street's infrastructure. Possible sources to check: the city's sidewalk inventory and mobility observatory, and OpenStreetMap's kerb, ramp and tactile paving tags (coverage unknown).

## 📦 What every answer contains
`text` · `bars` (a bar that is a locality carries its `code`: hovering it lights that locality's outline on the map, clicking it zooms there; small chart; `chart` says how it is drawn: a donut for localities of one category and a Tremor-style bar list for localities of all categories (both show the biggest localities and the rest together as "Others": a locality answer always has an Others slice), an area chart over the day for time of day with AM/PM blocks, two columns for a period comparison, a dot matrix (one dot per report) for repeated locations, numbered rows with a thin bar and the count for tomorrow's candidates (owner changed it from cards, 2026-11-08), plain bars otherwise. Chosen by the owner from the gallery on 2026-11-08. shadcn Chart on Recharts, loaded with the first answer; chart options are compared at `/#charts`) · `evidence` (tool, scope, period, incident count, example references) · `limitations` (always) · `highlightIds` (incidents behind the answer, shown inside incident radii on the map; each gets a stem with its marker open above it, or, for an answer about locations, one stem and marker per location, owner 2026-11-15) · `areas` (localities to outline: an answer about localities, about one named locality, about where to look tomorrow outlines and fills the localities (the same shade for each) instead of drawing circles; an answer about repeated locations sets `spots` instead: no locality outlines, one small radius (at least 120 m, one circle per location) around each spot, owner 2026-11-08) · optional `proposal` (a recommendation draft, investigation E only).

## 🛡️ Rules (never break these)
1. 🔢 Never invent a statistic. Numbers, comparisons, percentages and counts are **calculated by SQL or deterministic code**, not by a language model.
2. 📎 **Neither the evidence details nor the numbered limitations are shown under the answers any more (owner, 2026-11-23: no disclaimers on any question); the answer still carries both as data (`evidence`, `limitations`) and the tests read them.** The synthetic-data statement is still in the evidence and in the README; if you want it back on screen, show the list again in `AnswerView`. **Exception (owner, 2026-11-29):** the solution options carry an AI note (see Solutions and case).
3. 🚫 Never claim a legal violation. The agent identifies *potential obstruction recurrences*.
4. 📷 Never claim to have inspected photos or video: media are placeholders today.
5. 🧑 Never act. The agent only recommends; a person decides. (The screens for sending a proposal for review were removed on 2026-10-18; the database part is kept, see [decision 0009](decisions/0009-recommendations-screens-removed.md).)
6. ❓ If the data cannot support an answer, say so.
7. 📍 **An answer about the open recurrence or incident never names it again (owner, 2026-11-28):** no type, address or reference at the start; it begins **"This recurrence …"** or **"This incident …"**, because the panel already shows which one it is. It applies to every such answer, built or mocked up. Answers that list or compare **other** places still name them. Guarded by a test in `agent.test.ts`.
8. 🎥 **Whatever an answer draws on the map is framed in view** (owner, 2026-11-28): the rules are in [design.md](design.md), Map camera.

## 🔗 Matching is rules, not AI
> 🟨 *Decision [0030](decisions/0030-problems-above-incidents.md); not built yet.* Linking reports to recurrences is **deterministic SQL in this version** (`match_unlinked()`, owner-only), not part of "Investigate and Ask" and not an AI. It uses place, category, address, subtype, vehicle identity, documented interventions and time; every link stores its score and explanation. The agent and its five `tool_*` functions are unchanged and still read incidents. Later, AI may add bounded signals (text and image similarity, explanations) server-side; it may never confirm a link, invent evidence or resolve a problem.

## 🔮 Target and done
| | Item |
|---|---|
| ⬜ | An **Edge Function** replaces the rule-based planner with an LLM that picks tools. The tools, the answer shape and the rules above stay the same; the API key stays on the server. |
| 🟩 | Done: tools respect role, locality and **category scope**, need the `ask_agent` permission, and accept a category. |
| ⬜ | The agent **advises escalation** instead of direct approval for large interventions (for example grouped reports in one area). |
| 🟩 | Done: illegal dumping works with every investigation. Later categories need only a new row in `incident_categories`. |
| ⬜ | "Why are you recommending this?" follow-up that explains from the stored evidence. |

## 🟥 Known gaps
- **Investigate cards (2026-11-27):** the dumping card asks about construction debris but the waste type is **not filtered** (it answers for all dumping). The accessibility card ("fixing one ramp or sidewalk") returns "I cannot answer that yet" on purpose: the data holds no ramps or sidewalks.
- The planner understands a limited set of phrasings (the five Quick questions, the parking and dumping investigate cards and close variants, including the "increased in Chapinero" question that is no longer a suggestion).
- It cannot yet follow up on a previous answer.
- **Offers a module (superseded 2026-11-30 for the timeline: the agent now asks the goal, see “The history of a recurrence”; owner, 2026-11-09, behind `/?modules=1`; decision [0049](decisions/0049-agent-modules-dock-and-library.md)):** two new plans. **Attention:** "Which parking obstruction recurrences need the most attention?" ranks the recurrences by a stated rule in code (`rankForAttention` in `agent.ts`: Active before Monitoring, then the most returns, then the latest report; top three; a rule, not a risk score), answers with pickable numbered rows (chart kind `recurrences`) and lights the incidents of those recurrences on the map; picking a row opens that recurrence. **Timeline:** with a recurrence open, a question like "I would like to see the occurrences in a different way" describes its history from the recurrence's numbers and offers the timeline module (`Answer.offers`): a deterministic suggestion with a reason and a zone shape (4:2 when it has more than 8 reports, else 4:3) that the person accepts (Yes), previews as a chart card and docks by dragging or with "Add to side panel". The agent never invents UI or numbers; without an open recurrence it asks to pick one.

## AI modules

A module is a read-only panel computed in the browser by fixed rules from records row-level security lets the user read. No model writes its content. Its note says it was created by AI and asks the person to check before acting (owner, 2026-12-08).

**A list module lays out in the bottom strip by the column rule** (docs/design.md, My AI modules): a new list module must use `stripColumns`.

**Every module has a thumbnail (owner, 2026-12-08):** a module created with the AI and added to My AI modules gets one, shown when the pointed shelf card grows (option D of `/#module-previews`). **It is a blueprint, not a preview** (style W2, the owner's pick; drawings in `ModuleThumbnail.tsx`, one per module type, so a new type must add its drawing or the build fails):

1. **Shapes only:** rectangles, circles and a few lines. No text, letters, numbers or real data.
2. **Say the kind of module, not its content:** bars for a chart over time, a grid for a calendar, a ring on streets plus rows for places, circles and bars for a list of events. Someone should tell the thumbnails apart without the titles.
3. **Three roles of color:** `neutral-500` supporting shapes, `neutral-300` main shapes, `cobalt-300` for the one thing the module is about (a few shapes at most).
4. **Fit:** 8 px of padding on every side of the box, drawn on a 138 × 174 canvas.
5. **Few, big shapes:** nothing that only reads when zoomed. Decorative, so hidden from screen readers; the title names the module.