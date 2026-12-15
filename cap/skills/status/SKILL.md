---
name: status
description: Reconcile the cap tracker with GitHub and report the current step of an issue. Use for "/cap:status", "/cap:status ISSUE-12", "which step is issue 12 at".
---

# /cap:status

1. Read `{plugin_root}/references/core.md` first (config, placeholders, always-on rules). `{plugin_root}` is two levels up from this skill's base directory.
   No `.claude/cap.json` in the project → run `/cap:init` first.
2. Then follow `{plugin_root}/references/tracker-update.md`.
3. Reconcile tracker rows with GitHub (rule 9 of `tracker-update.md`; `LOCAL-<n>` rows are skipped) and report the current step in 1–3 sentences.
   When an item's plan was just approved by {approver} on GitHub, end with "{approver} approved the plan. Shall
   I start coding now?" (autoDeliver true: start `/cap:deliver` and say so in one line).
