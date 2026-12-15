# Builtin engine — slot `code` (step 8 Code)

The default work of this slot: today's step text, used when `engines.code` is `builtin` or the chosen
skill is missing. Output must meet the `code` contract in `{plugin_root}/references/slot-contracts.md`.

```text
  DO      : only after Planned and when the owner asks (or autoDeliver is true). Work in a separate worktree, commit locally only; commits carry
            no Claude trailer or link. Before handing off, follow references/coder-self-check.md (full path in the brief) and return its
            report (scope map, fail-before proof, gates, mutation, oracle sample, claim check, NOT verified).
```
