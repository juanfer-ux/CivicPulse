# 🧑‍💼 The operator's day (prototype flow)

> Status 🟨 Draft · owner and agent, 2026-11-23; statuses updated 2026-12-01. **What it answers:** how does an operator get into the app, analyze some data and take a look at one recurrence, and which of those steps exist in the prototype today? The recording script that runs this flow is [demo-script.md](demo-script.md); the agent's rules are in [ai-agent.md](ai-agent.md).

The flow follows the agent's own loop from the project's capstone brief (kept outside this repo): **Ask → Investigate → Discover → Check rules → Recommend → Challenge → Decide**, with **Act** and **Learn** narrated, not designed as screens. *AI recommends, a human decides.*

## 🗺️ The ten steps (status on 2026-12-01)
| # | Step | What the operator does | What the system gives them | In the prototype |
|---|---|---|---|---|
| 1 | **Arrive** | Opens the app and wants to know what changed. | The map with the Stat Cards, and the agent panel with "What would you like to investigate?". | 🟨 Built; the landing's data cards are still placeholders |
| 2 | **Ask** | Types a question. | The agent picks the analysis and answers with a short chart. | 🟩 Built (rule-based, a few phrasings) |
| 3 | **Discover** | Reads what keeps coming back. | The ranked recurrences; one street with many vehicles. | 🟨 Recurrences and returns; no cross-problem links |
| 4 | **Open one recurrence** | Clicks it (sidebar, answer row or map). | The map flies in; Overview, Trend and History; the walk-through with a calendar that drives the map. | 🟩 Built |
| 5 | **Understand its surroundings** | Asks what is around and what could explain it. | The nearest places and up to three kinds that could explain it, drawn on the map. | 🟨 Built; the priority question ("is it blocking anything important?") is not |
| 6 | **Check the rules** | Wants to know whether it is a violation here. | The regulation that applies. | ⬜ Not built |
| 7 | **Recommend** | Asks how to solve it for good. | Three options with an estimate, drawn on the map. | 🟨 Built for the demo street only |
| 8 | **Challenge** | Opens an option. | Pros, cons, what to check on site and how the estimate was worked out. | 🟨 Built; changing a constraint ("only one hour?") is not |
| 9 | **Decide** | Creates the case, edits, rejects or approves it. | Nothing goes out without the person; sending is simulated. | 🟨 Built, not stored (resets on refresh) |
| 10 | **Act and learn** | Sees the case in History. | A "Case Sent" entry. Patrols and results are narrated. | ⚪ Narrated by design |

## ⏭️ What could come next, in this order
1. The **priority question** at step 5 (the places are already stored).
2. **Regulatory reasoning** at step 6 last: it needs data we do not have.

Keep the status column current in the same pull request that changes a step.
