# Workflow spec v2 — transitions (from, condition, to)

Steps 0–7 belong to `/flow plan`; steps 8–12 to `/flow deliver`.

| From | Condition | To |
|---|---|---|
| no issue yet | the owner describes new work | `/flow create`: issue created after the owner's yes, then offer 0 / 1 |
| start | the PR only merges one long-lived branch into another (branch sync) | Branch-sync PR in `/flow deliver`: merge → review of every conflict → QA only on hand-written conflict code → push (gate) |
| start | direction unclear, or a proposed solution must be checked | 0 Brainstorm |
| start | direction clear | 1 Plan |
| 0 Brainstorm | direction chosen | 1 Plan |
| 0 Brainstorm | the decision belongs to the approver | post 2–3 options with a recommendation, wait for the answer |
| 1 Plan | plan written | 2 Research |
| 2 Research | answer found | update the plan in this step, cite the source |
| 2 Research | only the approver can decide | keep the question with a recommendation, go to 3 Validate |
| 3 Validate | wrong citation or unmatched point | fix the plan, stay in planning |
| 4 Verify | plan is wrong | fix the plan and record the result |
| 4 Verify | done | 5 Post plan |
| 5 Post plan | the owner says yes | post the plan on the issue, mention {approver} (approver.self: no post needed, no mention), go to 6 Planned |
| 5 Post plan | the owner says no | stay in planning, change the plan as told |
| 6 Planned | {approver} answers or changes something (or the owner answers on their behalf) | 7 Update plan (before any code) |
| 6 Planned | {approver} approves and (the owner asks for code, or autoDeliver is true) | 8 Code (`/flow deliver`) |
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
| any step after code | approver changes the requirement after coding | 7 Update plan first (`/flow plan`), then change the code to match the plan |
