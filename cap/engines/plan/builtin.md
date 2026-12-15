# Builtin engine — slot `plan` (steps 1 Plan and 7 Update plan)

The default work of this slot: today's step text, used when `engines.plan` is `builtin` or the chosen
skill is missing. Output must meet the `plan` contract in `{plugin_root}/references/slot-contracts.md`.

```text
  DO      : read the related code, spec, data and threads; cover exactly the agreed scope and mark everything else as
            out of scope. Every fact in the plan must have a source (file:line, spec section, decision, comment link).
            When the project has a spec: before proposing a design, build a table spec sentence → plan rule; no guard
            may block a case the spec allows.
            Plan dir: {plans_dir}/<yymmdd-hhmm>-gh-<issue>-<slug>/ (plan.md + phase files + reports/).
```

When run for step 7 Update plan:

```text
  DO      : when the approver answers a question or requests a change, update the plan before any code: record the
            answer and its source (comment link) in plan.md (Approver Answers section), fix the affected phases,
            summary and drafts / comments, and re-read the whole plan so no contradiction or stale question is left.
            No agent is given code work until the update is finished. If the approver changes something after
            coding, update the plan first, then change the code to match the plan.
```
