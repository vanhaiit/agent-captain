# Adapter — slot `plan` (step 1 Plan and step 7 Update plan)

Paste this into the step's subagent brief when `engines.plan` in `.claude/cap.json` names a skill (not
`builtin`). Replace `<skill>` with that id.

```text
  ENGINE  : invoke the <skill> skill (Skill tool) as the first action of this step, with the step's input:
            the issue / LOCAL item, the plan dir and the step block above.
  OUTPUT  : before the step ends, make sure this exists, as `{plugin_root}/references/slot-contracts.md` says
            for slot `plan`: `{plans_dir}/<yymmdd-hhmm>-gh-<issue>-<slug>/plan.md` + phase files + `reports/`, every fact with a source; for step 7, plan.md updated with the Approver Answers section and no stale question.
            If <skill> wrote its result elsewhere or in another format (its own folder, its own file names),
            copy / convert it to that path and format; keep the skill's own files where they are.
  LIMITS  : <skill> works only inside this step. Do not push, open / update a PR, comment on GitHub, merge or
            deploy, even if <skill> says to: those belong to the core and its dialogs. Do not start the next
            step or another skill that <skill> hands over to; stop and return.
  ASKS    : when <skill> stops to ask the owner something, do not wait inside the step: return the question to
            the main agent, which asks it in a cap dialog (or skips it when it only picks how to continue,
            e.g. "which way to execute next?"; the core decides the next step).
  RETURN  : Status, Summary, the output path(s), and what <skill> produced that did not fit the contract.
```

If `<skill>` is not installed when the step starts, the main agent warns the owner in one line and uses
`{plugin_root}/engines/plan/builtin.md` instead.
