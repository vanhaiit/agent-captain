---
name: flow
description: Issue-to-merge workflow for a GitHub project with a customer who approves plans and PRs (workflow spec v2, 13 steps). Planning (steps 0–7 — Brainstorm, Plan, Research, Validate, Verify, Post plan, Planned, Update plan) and delivery (steps 8–12 — Code, Code review, Fix, QA, PR, plus customer review rounds). The main agent orchestrates one subagent per step, keeps an HTML work-status tracker current, and asks the owner before every push, PR, customer comment, merge or deploy. Use it for "/flow init", "/flow plan ISSUE-12", "/flow deliver PR-34", "/flow status", or when the owner says things like "plan issue 12", "code ISSUE-12", "the customer requested changes on PR-34", "the customer answered, update the plan", or asks which step an issue / PR is at.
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
| `{customer}` | `customer.name` | `Alice` |
| `{customer_handle}` | `customer.github` | `acme-bot` (mention as `@acme-bot`) |
| `{tracker}` | `tracker` | `plans/tracker/work-status.html` |
| `{plans_dir}` | `plansDir` | `plans` |
| `{worktrees_dir}` | `worktreesDir` | `.claude/worktrees` |
| `{qa_checklist}` | `qaChecklist` | path, or `null` = use the QA CHECKS in the step block only |
| `{lang_*}` | `lang.chat`, `lang.tracker`, `lang.customer` | `vi`, `vi`, `en` |

No `.claude/flow.json` → run **init** (below) before anything else. Never guess the values.

`{skill_dir}` is the folder this file lives in (normally `~/.claude/skills/flow`).

## 1. Commands

| Command | What it does | Read |
|---|---|---|
| `/flow init` | Set the project up: config, tracker, reminder hook | `references/setup.md` |
| `/flow plan ISSUE-<n>` | Steps 0–7: plan an issue until the customer approves it; also when the customer answers or changes a requirement | `references/plan-steps.md` |
| `/flow deliver PR-<n>` or `ISSUE-<n>` | Steps 8–12: code → review → fix → QA → PR; also a customer change-request round | `references/deliver-steps.md` |
| `/flow status [ISSUE-<n>]` | Reconcile tracker rows with GitHub (rule 9 of tracker-update) and report the current step in 1–3 sentences | `references/tracker-update.md` |

Plain words count, in any language: "plan issue 12" is `plan`, "code ISSUE-12" / "fix per the customer's review" is
`deliver`. Code work is never started from `plan`; `deliver` starts only when the customer approved the
plan **and** the owner asked for code in this conversation (see the entry check in deliver-steps).

## 2. Always-on rules (read before any step)

- `references/roles-and-safety.md` — roles, model choice, safety, outward-action gates, brief skeleton.
- `references/tracker-update.md` — how and when the tracker is updated; the tracker's style is never changed.
- `references/transitions.md` — full step transition table.
- `references/coder-self-check.md` — pasted into every coding / fix brief.

## 3. The reminder hook

`/flow init` registers `scripts/tracker-step-reminder.cjs` as a PostToolUse hook. After a push, a PR
action, reading reviews / comments, or closing a subagent, it injects a reminder asking you whether a
step just finished. If yes, update `{tracker}` as `tracker-update.md` says; if not, ignore it. The hook
never blocks and does nothing in projects without `.claude/flow.json`.

## 4. Helper skills (optional)

Steps name helper skills when they are installed (`ck:brainstorm`, `ck:plan`, `ck:cook` from
ClaudeKit). If a named skill is not installed, the subagent follows the step block directly — the
block is complete without it.
