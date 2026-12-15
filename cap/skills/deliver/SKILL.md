---
name: deliver
description: Delivery steps 8–12 of the cap workflow (Code, Code review, Fix, QA, PR) plus approver change-request rounds. Starts only when the plan is approved and the owner asked for code (or autoDeliver). Use for "/cap:deliver ISSUE-12", "/cap:deliver PR-34", "code ISSUE-12", "the approver requested changes on PR-34".
---

# /cap:deliver

1. Read `{plugin_root}/references/core.md` first (config, placeholders, always-on rules). `{plugin_root}` is two levels up from this skill's base directory.
   No `.claude/cap.json` in the project → run `/cap:init` first.
2. Then follow `{plugin_root}/references/deliver-steps.md`.
