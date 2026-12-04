# 0051: a case from a picked solution, approved in the conversation, sending simulated

**Status:** Accepted   **Date:** 2026-11-29

## Context
The agent now drafts three solutions for a recurrence. The demo story ends with the operator approving one and sending it to the authority. [0009](0009-recommendations-screens-removed.md) had removed the recommendation screens but kept the database.

## Decision
- The picked option becomes a case card in the conversation: review, edit, reject with a reason, or approve and send after a confirmation. Nothing is saved before Reject or Approve.
- **Reuse the existing tables:** a row in `recommendations` plus the person's row in `decisions`; the same permissions, row rules and audit triggers. No database change.
- **Sending is simulated** and the screen says so. History shows "Case Sent", read from the approved decision. The recurrence's status does not change, and the browser still writes nothing in the problems layer ([0030](0030-problems-above-incidents.md)).

## Consequences
- Brings back approve and reject on screen (part of 0009). Escalation and a list of cases are still not built.
- Both tables are append-only: showing the flow again needs `supabase/seed/narrow_street_reset_case.sql`, run by the owner.
- If the case is written but its decision fails, a proposed row stays behind; retrying the same case reuses it.

## Update 2026-12-04 (owner): undo and a fresh start
Sending waits 5 s (`SEND_MS`) with a progress bar and an **Undo** that returns the case to a draft before anything is announced. The snackbar and History say who sent it ("Sent by {name} to …"). Closing a case, or opening another, wipes the conversation held for it. Nothing is stored in any of this.

## Update 2026-11-30 (owner): the prototype stores nothing
A refresh, or going to another conversation, must put the demo case back to not sent. The app no longer writes or reads case rows: the two bullets above about reusing the tables, the reset script and the retry are replaced. The case lives in the open conversation, History shows “Case Sent” from the browser only, and `lib/cases.ts` is gone (it is in git history if cases are stored again). Rows written before stay in the database, unread; no database change.
