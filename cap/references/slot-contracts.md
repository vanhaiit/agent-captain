# Slot contracts

A **slot** is a step whose work can be done by a plugged-in skill (the **engine**). The core keeps the step
order, the tracker, the gates and every outward action; the engine only does the work inside the step and
must leave the output below. `builtin` = the step text in `{plugin_root}/engines/<slot>/builtin.md`.

| Slot | Step(s) | Input | Output (must exist when the step ends) | Done when |
|---|---|---|---|---|
| `clarify` | 0 Brainstorm | issue thread (or LOCAL item description), owner's notes, related code / spec | options compared with trade-offs and one recommended direction, in the plan dir `reports/` (or in plan.md when it already exists); approver-owned decisions listed as 2–3 options with a recommendation | a direction is chosen, or the approver-owned question is ready to post |
| `plan` | 1 Plan | issue / LOCAL item, the chosen direction, code, spec, threads | `{plans_dir}/<yymmdd-hhmm>-gh-<issue>-<slug>/plan.md` (`-local-<n>-` for a LOCAL item) + phase files + `reports/`; every fact with a source (file:line, spec section, decision, comment link); scope and out-of-scope stated | plan.md and its phases exist at that path |
| `plan` | 7 Update plan | the approver's answer / change (comment link), the current plan | plan.md updated: Approver Answers section with the source, affected phases, summary and drafts fixed, no stale question left | the whole plan re-read with no contradiction |
| `code` | 8 Code | approved plan, worktree, `{project_rules}` | local commits in the worktree (no push, no Claude trailer or link) + the `coder-self-check.md` report | commits exist and the self-check report is returned |
| `review` | 9 Code review | the code (diff) and the plan, not the coder's conclusions | findings list (each with file:line and why), or an explicit "no findings"; read-only, no code change | every plan criterion checked |

Rules for every engine:

- Run in the step's subagent, with the step block, this contract and `{plugin_root}/engines/<slot>/adapter.md`
  (a named skill) or `{plugin_root}/engines/<slot>/builtin.md` (`builtin`) in its brief.
- Never push, open / update a PR, comment on GitHub or merge: those stay with the core and its dialogs.
- If the engine writes its output somewhere else (its own folder or format), copy / convert it to the path
  above before the step ends.
- `{project_rules}` and `{qa_checklist}` apply whatever the engine.
