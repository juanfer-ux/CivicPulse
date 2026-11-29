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

### 🎬 Demo flow for the video (owner, 2026-11-28)
Open **Cra 7 #120-18, rampa de acceso** (row 1 of Recurrences). The next question shows as a button above the composer (`lib/demoScript.ts`); `?script=0` hides it, and a reload starts the flow again.

| Step | Question | What to show |
|---|---|---|
| 1 | What is around this recurrence? | The nearest places, on the map at once |
| 2 | What nearby could explain why it keeps coming back? | Three kinds with reasons and timing; the map keeps those three, joined by flowing dotted lines with distances |
| 3 | Show me a timeline of this recurrence | Accept **Draw a timeline** |
| 4 | When do parking obstruction incidents occur most frequently in Usaquén? | The day's chart; the map zooms out to the locality |
| 5 | Which parking obstruction recurrences need the most attention? | The ranked list, to move to the next case |

It is **Resolved** in the original data. For the video, run [`supabase/seed/demo_cra7_ongoing.sql`](../supabase/seed/demo_cra7_ongoing.sql) to show it as Monitoring; nothing is deleted and the file also puts it back. **Run on 2026-11-28**, so it shows Monitoring now.

Why this recurrence (counted from the seed files around approximate positions, so live numbers may differ):

| Recurrence | Places within 100 m | Of the kinds counted for the question |
|---|---|---|
| Cra 7 #120-18, rampa de acceso | 40 | 32 (18 restaurants, 3 pubs, 3 car parks) |
| Cra 13 #62-40, entrada del edificio Aurora | 22 | 14 |
| Cl 138 con Cra 55, esquina | 11 | 3 |
| Cra 72 con Cl 80, cruce peatonal | 5 | 3 |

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
2. 📎 **Neither the evidence details nor the numbered limitations are shown under the answers any more (owner, 2026-11-23: no disclaimers on any question); the answer still carries both as data (`evidence`, `limitations`) and the tests read them.** The synthetic-data statement is still in the evidence and in the README; if you want it back on screen, show the list again in `AnswerView`.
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
- **Offers a module (owner, 2026-11-09, behind `/?modules=1`; decision [0049](decisions/0049-agent-modules-dock-and-library.md)):** two new plans. **Attention:** "Which parking obstruction recurrences need the most attention?" ranks the recurrences by a stated rule in code (`rankForAttention` in `agent.ts`: Active before Monitoring, then the most returns, then the latest report; top three; a rule, not a risk score), answers with pickable numbered rows (chart kind `recurrences`) and lights the incidents of those recurrences on the map; picking a row opens that recurrence. **Timeline:** with a recurrence open, a question like "I would like to see the occurrences in a different way" describes its history from the recurrence's numbers and offers the timeline module (`Answer.offers`): a deterministic suggestion with a reason and a zone shape (4:2 when it has more than 8 reports, else 4:3) that the person accepts (Yes), previews as a chart card and docks by dragging or with "Add to side panel". The agent never invents UI or numbers; without an open recurrence it asks to pick one.
