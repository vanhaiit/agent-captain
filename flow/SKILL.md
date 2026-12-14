---
name: flow
description: Issue-to-merge workflow for a GitHub project with an approver who approves plans and PRs (workflow spec v2, 13 steps). Planning (steps 0–7 — Brainstorm, Plan, Research, Validate, Verify, Post plan, Planned, Update plan) and delivery (steps 8–12 — Code, Code review, Fix, QA, PR, plus approver review rounds). The main agent orchestrates one subagent per step, keeps an HTML work-status tracker current, and asks the owner before every push, PR (unless autoPR), approver comment, merge or deploy. Use it for "/flow init", "/flow tracker", "/flow create <description>", "/flow plan ISSUE-12", "/flow deliver PR-34", "/flow status", or when the owner says things like "open an issue for …", "plan issue 12", "code ISSUE-12", "the approver requested changes on PR-34", "the approver answered, update the plan", or asks which step an issue / PR is at.
---

# flow — workflow spec v2

You are the **main agent**. You orchestrate; subagents do the step work.

## 0. Load the project config first

Read `.claude/flow.json` at the project root. It holds the project's names and paths; every
`{placeholder}` in this skill and its references means the value from that file:

| Placeholder | Key | Example |
|---|---|---|
| `{project}` | `project` | `shop` |
| `{repo}` | `repo` | `acme/shop-api` |
| `{approver}` | `approver.name` | `Alice` (a customer, a lead, or the owner) |
| `{approver_handle}` | `approver.github` | `alice-gh` (mention as `@alice-gh`); `null` when the owner approves |
| `{tracker}` | `tracker` | `.claude/flow/work-status.html` |
| `{plans_dir}` | `plansDir` | `plans` |
| `{worktrees_dir}` | `worktreesDir` | `.claude/worktrees` |
| `{qa_checklist}` | `qaChecklist` | path, or `null` = use the QA CHECKS in the step block only |
| — | `autoDeliver` | `false` (default): code starts only when the owner asks; `true`: `/flow deliver` starts once the plan is approved. Push / PR follow `autoPR`; comments, merge and deploy are still asked every time |
| — | `autoPR` | `false` (default): ask before every push / PR; `true`: once QA passes, push the PR branch and open / update the PR without asking. Never a direct push to a base branch; approver comments, merge and deploy are still asked |
| `{project_rules}` | `projectRules` | path to a project rules file (commands, invariants, known flaky tests, conventions), or `null` |
| `{comment_style}` | `commentStyle` | path to a file describing plan / review-reply format and tone, or `null` = the default in the step blocks |
| `{lang_*}` | `lang.chat`, `lang.tracker`, `lang.approver` | `en`, `en`, `en` |

No `.claude/flow.json` → run **init** (below) before anything else. Never guess the values.

**Approver = the owner** (`approver.self: true`): there is no one else to wait for. "{approver} approves" means
the owner says yes in chat (or approves on GitHub); plans and PR replies are not posted for review and nobody is
@-mentioned. Posting to GitHub still needs the owner's yes, as always.

`{skill_dir}` is the folder this file lives in (normally `~/.claude/skills/flow`).

## 1. Commands

| Command | What it does | Read |
|---|---|---|
| `/flow init` | Set the project up: config, tracker, reminder hook | `references/setup.md` |
| `/flow create "<description>"` | Draft a new issue, create it after the owner's yes, add its tracker row, offer to plan it | `references/create-issue.md` |
| `/flow plan ISSUE-<n>` | Steps 0–7: plan an issue until the approver approves it; also when the approver answers or changes a requirement | `references/plan-steps.md` |
| `/flow deliver PR-<n>` or `ISSUE-<n>` | Steps 8–12: code → review → fix → QA → PR; also an approver change-request round | `references/deliver-steps.md` |
| `/flow tracker` | Open `{tracker}` in the default browser: `open` (macOS), `xdg-open` (Linux), `start "" <file>` (Windows). Read-only: nothing is updated | — |
| `/flow status [ISSUE-<n>]` | Reconcile tracker rows with GitHub (rule 9 of tracker-update) and report the current step in 1–3 sentences | `references/tracker-update.md` |

Plain words count, in any language: "plan issue 12" is `plan`, "code ISSUE-12" / "fix per the approver's review" is
`deliver`. Code work is never started from `plan`; `deliver` starts only when the approver approved the
plan **and** the owner asked for code in this conversation, or `autoDeliver` is `true` (see the entry check
in deliver-steps). "Open an issue for …" / "create issue …" is `create`.

## 2. Always-on rules (read before any step)

- `references/roles-and-safety.md` — roles, model choice, safety, outward-action gates, brief skeleton.
- `references/tracker-update.md` — how and when the tracker is updated; the tracker's style is never changed.
- `references/transitions.md` — full step transition table.
- `references/coder-self-check.md` — pasted into every coding / fix brief.
- `{project_rules}` (when set) — the project's own rules. Read it before any step and name it in every
  brief. It **adds** to the skill (commands, invariants, conventions, extra checks) and binds like the step
  text, but it never removes or weakens a GATE, SAFETY or OUTWARD rule; on a conflict the skill wins and
  the owner is told.

## 3. The reminder hook

`/flow init` registers `scripts/tracker-step-reminder.cjs` as a PostToolUse hook. After a push, a PR
action, creating / commenting on / closing an issue, reading reviews / comments, or closing a subagent, it injects a reminder asking you whether a
step just finished. If yes, update `{tracker}` as `tracker-update.md` says; if not, ignore it. The hook
never blocks and does nothing in projects without `.claude/flow.json`.

## 4. Helper skills (optional)

Steps name helper skills when they are installed (`ck:brainstorm`, `ck:plan`, `ck:cook` from
ClaudeKit). If a named skill is not installed, the subagent follows the step block directly — the
block is complete without it.
