# 🎬 Demo script (for a recorded run)

> Status 🟩 Current · owner and agent, 2026-12-01 (replaces the draft of 2026-11-23). **What it answers:** what exactly does Claude do, click by click, when it runs the prototype while the owner records the screen? The flow it follows is [operator-flow.md](operator-flow.md); the agent's rules are in [ai-agent.md](ai-agent.md).

## ⌨️ The one rule about questions (owner, 2026-12-01)
**Claude types every question into the message box. It never clicks the ready question above the box.** That suggestion is only the owner's reminder of what comes next on the timeline (`lib/demoScript.ts`; it moves on when the same kind of question is typed; `?script=0` hides it).

## 🧰 Before you press record
- Open the **production** address (or `http://localhost:5173/` for a local run), in a window of **1,880 × 1,000** (see [design.md](design.md)), signed in as the demo account. **Claude never types the password**: the owner signs in first.
- Reload once. Starting state: nothing open, **sidebar collapsed**, the landing ("What would you like to investigate?"). A reload also puts the case back to not sent.
- The recurrence is **Cl 12B #3-30** (La Candelaria, PR-00097, the first row of Recurrences; reload steps in [ai-agent.md](ai-agent.md), Demo flow).
- If any step differs from what is on screen, **Claude stops and says so**; it does not improvise.

## 🪜 The steps
| # | Do (exact) | Expect on screen | Hold | Say (optional) |
|---|---|---|---|---|
| 1 | Nothing: let the landing show. | The AI note at the top, the headline "What would you like to investigate?" and the message box. | 4 s | "This is what the city looks like this morning." |
| 2 | Point at the logo (top left); in the menu that slides in, click **Cl 12B #3-30**. | The menu closes, the camera flies in; the panel's title is the street; the right column shows Overview, Trend and History; **AI modules** at the map's top left. | 6 s | "One street where cars keep coming back." |
| 3 | Type `Can you walk me through what’s been happening here?` and send. | **A spoken summary only**: “This recurrence has been reported … times, on … different days over … weeks”, and what came after the first action. No chart yet. | 6 s | "I ask in plain words." |
| 4 | Type `Is there a way I can see that information in a timeline?` and send. | A short “Yes, here it is on a calendar” and the **calendar** of reports; two links to other views. | 6 s | "Now I see it on a timeline." |
| 5 | Point at a day with reports, then click it; click it again. | Its reports light up on the map; the click opens the report and the map turns to face it; the second click closes it. | 6 s | "The calendar says when; the map shows where." |
| 6 | Click the last action triangle (**Tow**), then click it again. | The reports that came after the tow light up, in the calendar and on the map. | 5 s | "Even after a tow, they came back." |
| 7 | Type `What is around this recurrence?` | The nearest places with distances, drawn on the map at once. | 6 s | "What is around it, where it is." |
| 8 | Type `What nearby could explain why it keeps coming back?` | Up to three kinds of places with reasons and timing, joined to the spot; the side columns step aside. | 7 s | "Leads to check, not proof." |
| 9 | Type `Do you have any recommendations for solving this for good?` | The thinking steps, the AI note, three options with their efficacy. | 6 s | "Three ways to end it." |
| 10 | Click **2 · Posts so cars cannot park**. | The card opens (pros, cons, what to check); the posts are drawn along the street. | 6 s | "I can see it before deciding." |
| 11 | Click **Create case**. | "Preparing the case", then the draft marked "Draft, not sent". | 5 s | "The agent drafts; it sends nothing." |
| 12 | **Claude stops and asks the owner.** On a yes: **Approve and send** (one click, no second confirmation). | "Sending (simulated)" with a progress bar and **Undo** for 5 s, then **Sent (simulated)** and a notice on the map ("Sent by {name} to …"). | 5 s | "A person decides." |
| 13 | Click **View in History** in the notice. | History is back, with **Case Sent**. | 5 s | "It is on the record." |
| 14 | Type `When do parking obstruction incidents occur most frequently in La Candelaria?` | The recurrence closes and the question and its answer open as a **new investigation**: a chart by time of day, with its incidents on the map. | 6 s | "Back to the whole locality." |
| 15 | Type `Which parking obstruction recurrences need the most attention?` | A ranked list of recurrences under the chart; their incidents on the map. | 6 s | "And where to go next." |

## 💬 City-wide questions close the recurrence
Step 14 is asked with the recurrence still open: drawing a city-wide answer on the map closes it, and **the question and its answer move to a new investigation** (listed under Investigations; fixed 2026-12-01, before that the answer was erased). The recurrence keeps its own conversation for when it is opened again. The ready question does not show once the recurrence is closed, so for step 15 use this table.

## 🧪 Last rehearsal (2026-12-01; **steps 3 and 4 were split on 2026-12-04 and not rehearsed since**: the first question is now a summary in words, the chart comes with the second, and the steps after them moved down by one)
Local app at 1,880 × 1,000 with sample data standing in for the database: steps 1 to 3, 6 to 12, 13 and 14 behaved as written; steps 4 and 5 were checked the same day. **Not rehearsed:** the signed-in live site and real data (including how far the map moves at step 13).

## 📏 Rules for the run
- 🧑 Claude moves at human pace: one action, then the hold time, then the next.
- ⌨️ Questions are typed, never picked from the suggestion.
- 🛑 Claude stops before anything that approves, rejects, sends or deletes, and asks.
- 📸 Claude can take a screenshot at each step and report what differs.
- 🔁 To rehearse, ask Claude to run the script without recording.
