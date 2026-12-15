# Workflow spec v2 — transitions (from, condition, to)

Steps 0–7 belong to `/cap:plan`; steps 8–12 to `/cap:deliver`.

| Step | Kind | Slot (engine from `.claude/cap.json` `engines`) |
|---|---|---|
| 0 Brainstorm | slot | `clarify` |
| 1 Plan, 7 Update plan | slot | `plan` |
| 2 Research, 3 Validate, 4 Verify | core | — |
| 5 Review plan, 6 Planned | core | — |
| 8 Code | slot | `code` |
| 9 Code review | slot | `review` |
| 10 Fix, 11 QA, 12 PR, approver rounds | core | — |

| From | Condition | To |
|---|---|---|
| no issue yet | the owner describes new work | `/cap:create`: issue created after the owner's yes, then offer 0 / 1 |
| start | the PR only merges one long-lived branch into another (branch sync) | Branch-sync PR in `/cap:deliver`: merge → review of every conflict → QA only on hand-written conflict code → push (gate) |
| start | direction unclear, or a proposed solution must be checked | 0 Brainstorm |
| start | direction clear | 1 Plan |
| 0 Brainstorm | direction chosen | 1 Plan |
| 0 Brainstorm | the decision belongs to the approver | post 2–3 options with a recommendation, wait for the answer |
| 1 Plan | plan written | 2 Research |
| 2 Research | answer found | update the plan in this step, cite the source |
| 2 Research | only the approver can decide | keep the question with a recommendation, go to 3 Validate |
| 3 Validate | wrong citation or unmatched point | fix the plan, stay in planning |
| 4 Verify | plan is wrong | fix the plan and record the result |
| 4 Verify | done | 5 Review plan |
| 5 Review plan | always | do not open plan.md; end the reply with the summary and "start coding now?" (no approval dialog) |
| 5 Review plan | owner says yes / code (approver.self or LOCAL item) | 6 Planned done → 8 Code (`/cap:deliver`); autoDeliver: the yes approves and coding starts |
| 5 Review plan | owner approves, code later | 6 Planned done; stop until the owner asks for code |
| 5 Review plan | approver on GitHub, owner agrees to post (dialog) | post the plan on the issue, mention {approver}, go to 6 Planned |
| 5 Review plan | owner asks for changes | 1 Plan with the changes → 2 Research → 3 Validate → 4 Verify → 5 Review plan |
| 5 Review plan | no answer yet | wait |
| 6 Planned | {approver} answers or changes something (or the owner answers on their behalf) | 7 Update plan (before any code) |
| 6 Planned | {approver} approves on the issue | reply says so and asks "start coding now?"; owner yes → 8 Code; autoDeliver: 8 Code at once |
| 7 Update plan | done, requested at Planned | 8 Code (not before the update is finished) |
| 8 Code | committed locally | 9 Code review |
| 9 Code review | finding | 10 Fix |
| 10 Fix | fixed | 9 Code review (re-check) |
| 9 Code review | passes fully, no finding left | 11 QA |
| 10 Fix | 3rd attempt still not passing | STOP, hand to the owner |
| 11 QA | failure | 10 Fix, then 9 Code review until it passes fully, then 11 QA |
| 11 QA | passed | 12 PR (main agent asks the owner — or not, when autoPR is true — then pushes and opens / updates the PR) |
| 12 PR (also an existing PR from before this workflow) | {approver} requests changes | 10 Fix, 9 Code review, 11 QA, push (ask first unless autoPR), ask before replying; if the requirement changed, 7 Update plan first |
| 12 PR | {approver} approves | merge (the repo's merge method) after the owner asks; deploy follows the branch process |
| any step after code | approver changes the requirement after coding | 7 Update plan first (`/cap:plan`), then change the code to match the plan |
