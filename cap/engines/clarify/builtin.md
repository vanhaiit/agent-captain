# Builtin engine — slot `clarify` (step 0 Brainstorm)

The default work of this slot: today's step text, used when `engines.clarify` is `builtin` or the chosen
skill is missing. Output must meet the `clarify` contract in `{plugin_root}/references/slot-contracts.md`.

```text
  DO      : only when several directions are unclear, or when a proposed solution must be checked for whether it
            solves the real problem: compare the options, state the trade-offs, recommend one direction; the chosen
            direction goes into the Plan. When the direction is clear, skip this step and go straight to Plan.
            A decision that belongs to the approver is not settled internally: post 2–3 options with a
            recommendation in a comment for the approver to choose.
```
