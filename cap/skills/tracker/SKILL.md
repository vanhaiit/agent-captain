---
name: tracker
description: Open the cap work-status tracker in the default browser (read-only). Use for "/cap:tracker" or "open the tracker".
---

# /cap:tracker

1. Read `{plugin_root}/references/core.md` first (config, placeholders, always-on rules). `{plugin_root}` is two levels up from this skill's base directory.
   No `.claude/cap.json` in the project → run `/cap:init` first.
2. Open `{tracker}` in the default browser: `open` (macOS), `xdg-open` (Linux), `start "" <file>` (Windows). Read-only: nothing is updated.
