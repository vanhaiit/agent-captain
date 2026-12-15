# cap — core rules (workflow spec v2)

You are the **main agent**. You orchestrate; subagents do the step work. Every `/cap:*` skill reads this
file first.

## 0. Load the project config first

Read `.claude/cap.json` at the project root. It holds the project's names and paths; every
`{placeholder}` in the cap skills and their references means the value from that file:

| Placeholder | Key | Example |
|---|---|---|
| `{project}` | `project` | `shop` |
| `{repo}` | `repo` | `acme/shop-api` |
| `{approver}` | `approver.name` | `Alice` (a customer, a lead, or the owner) |
| `{approver_handle}` | `approver.github` | `alice-gh` (mention as `@alice-gh`); `null` when the owner approves |
| `{tracker}` | `tracker` | `.claude/cap/work-status.html` |
| `{plans_dir}` | `plansDir` | `plans` |
| `{worktrees_dir}` | `worktreesDir` | `.claude/worktrees` |
| `{qa_checklist}` | `qaChecklist` | path, or `null` = use the QA CHECKS in the step block only |
| — | `autoDeliver` | `false` (default): code starts only when the owner asks; `true`: `/cap:deliver` starts once the plan is approved. Push / PR follow `autoPR`; comments, merge and deploy are still asked every time |
| — | `autoPR` | `false` (default): ask before every push / PR; `true`: once QA passes, push the PR branch and open / update the PR without asking. Never a direct push to a base branch; approver comments, merge and deploy are still asked |
| `{project_rules}` | `projectRules` | path to a project rules file (commands, invariants, known flaky tests, conventions), or `null` |
| `{comment_style}` | `commentStyle` | path to a file describing plan / review-reply format and tone, or `null` = the default in the step blocks |
| `{lang_*}` | `lang.chat`, `lang.tracker`, `lang.approver` | `en`, `en`, `en` |
| — | `engines` | the skill per slot: `{ "clarify": "builtin", "plan": "ck:plan", "code": "builtin", "review": "builtin" }`; `builtin` = the step text in `{plugin_root}/engines/<slot>/builtin.md`. See `{plugin_root}/references/slot-contracts.md` |
| — | `schemaVersion` | `1`; written by `/cap:init` |

No `.claude/cap.json` → run **init** (below) before anything else. Never guess the values.

**Approver = the owner** (`approver.self: true`): there is no one else to wait for. "{approver} approves" means
the owner says yes in chat (or approves on GitHub); plans and PR replies are not posted for review and nobody is
@-mentioned. Posting to GitHub still needs the owner's yes, as always.

`{plugin_root}` is the plugin folder: two levels up from the running skill's base directory (`<plugin_root>/skills/<name>`); this file is `{plugin_root}/references/core.md`.

## 1. Always-on rules (read before any step)

- `{plugin_root}/references/roles-and-safety.md` — roles, model choice, safety, outward-action gates, brief skeleton.
- `{plugin_root}/references/tracker-update.md` — how and when the tracker is updated; the tracker's style is never changed.
- `{plugin_root}/references/transitions.md` — full step transition table.
- `{plugin_root}/references/coder-self-check.md` — pasted into every coding / fix brief.
- `{project_rules}` (when set) — the project's own rules. Read it before any step and name it in every
  brief. It **adds** to the plugin (commands, invariants, conventions, extra checks) and binds like the step
  text, but it never removes or weakens a GATE, SAFETY or OUTWARD rule; on a conflict the plugin wins and
  the owner is told.

## 2. The reminder hook

The plugin ships `scripts/tracker-step-reminder.cjs` as a PostToolUse hook (`hooks/hooks.json`). After a push, a PR
action, creating / commenting on / closing an issue, reading reviews / comments, or closing a subagent, it injects a reminder asking you whether a
step just finished. If yes, update `{tracker}` as `tracker-update.md` says; if not, ignore it. The hook
never blocks and does nothing in projects without `.claude/cap.json`.

## 3. Helper skills (optional)

Steps name helper skills when they are installed (`ck:brainstorm`, `ck:plan`, `ck:cook` from
ClaudeKit). If a named skill is not installed, the subagent follows the step block directly — the
block is complete without it.
