# Builtin engine — slot `review` (step 9 Code review)

The default work of this slot: today's step text, used when `engines.review` is `builtin` or the chosen
skill is missing. Output must meet the `review` contract in `{plugin_root}/references/slot-contracts.md`.

```text
  DO      : checks every plan criterion is met, nothing related is broken, and no contract changes beyond what was
            planned. Gets the code and the plan, not the coder's conclusions.
```
