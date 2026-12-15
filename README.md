# Agent Skills

A collection of Claude Code skills and plugins for AI-assisted development workflows.

## Plugins

| Plugin | Commands | Description |
|--------|----------|-------------|
| [cap](./cap/.claude-plugin/plugin.json) | `/cap:init`, `/cap:create`, `/cap:plan`, `/cap:deliver`, `/cap:tracker`, `/cap:status` | Issue → plan → code → review → QA → PR workflow with an HTML tracker; plan, code and review steps run a skill you pick in `/cap:init`. Install and usage: [Plugin: cap](#plugin-cap) |

## Skills

| Skill | Command | Description |
|-------|---------|-------------|
| [lcp](./lcp/SKILL.md) | `/lcp:bootstrap` | Bootstrap Layered Context Protocol (LCP) for new or existing projects |
| [flow](./flow/SKILL.md) | `/flow` | Issue → plan → code → review → QA → PR workflow with an approver approval loop, an HTML progress tracker and a tracker reminder hook (older, skill-only version of `cap`) |

---

## Installation

### Prerequisites

- [Claude Code CLI](https://claude.ai/code) installed
- Node.js ≥ 16

### Install

```bash
# All skills
npx github:Sotatek-Haile/agent-skill

# Specific skill
npx github:Sotatek-Haile/agent-skill lcp

# List available skills
npx github:Sotatek-Haile/agent-skill --list
```

### Update

```bash
# All skills
npx --yes github:Sotatek-Haile/agent-skill

# Specific skill
npx --yes github:Sotatek-Haile/agent-skill lcp
```

> `--yes` forces npx to re-fetch from GitHub instead of using local cache.

### Uninstall

```bash
# All skills
npx github:Sotatek-Haile/agent-skill uninstall

# Specific skill
npx github:Sotatek-Haile/agent-skill uninstall lcp
```

---

## Skill: `lcp:bootstrap`

Bootstrap the **Layered Context Protocol (LCP)** — a structured wiki system that helps Claude understand your codebase deeply across sessions.

### Usage

Run without arguments to start the interactive wizard:

```
/lcp:bootstrap
```

Wizard questions:

| # | Question | Options |
|---|----------|---------|
| Q1 | What would you like to do? | Bootstrap / Validate |
| Q2 | What type of project? | Fullstack / BE only / FE only |
| Q3 | Run spec-kit after setup? | Yes / No |
| Q4 | Do you have a requirements file? | Yes (enter path) / No (auto-detect) |
| Q5 | Do you have a WBS file? *(if Q4 = Yes)* | Yes (enter path) / No |

### What it generates

```
.claude/hooks/context-injector.cjs   ← auto-injects context into every prompt
.claude/settings.json                ← hook configuration
.claude/manifest.json                ← LCP layer manifest

wiki/global/project-overview.md      ← domain & business context
wiki/global/architecture.md          ← technical architecture reference
wiki/global/ai-context/L1-always/    ← always-injected context (concise)
wiki/global/ai-context/L2-domain/    ← domain context (BE / FE / DB / style...)
wiki/global/ai-context/L3-reference/ ← on-demand reference index

packages/contracts/api/              ← JSON Schema API contracts
CLAUDE.md                            ← updated with LCP instructions
```

### After bootstrap

1. Review generated files in `wiki/` and `packages/contracts/`
2. Commit:
   ```bash
   git add .claude wiki packages/contracts CLAUDE.md
   git commit -m "feat(ai-tooling): init LCP context protocol"
   ```
3. Open a **new Claude session** — context injection will be active from the first prompt

---

## Plugin: `cap`

Issue-to-merge workflow (spec v2) as a Claude Code plugin: planning steps 0–7, delivery steps 8–12, an HTML
work-status tracker, and a dialog before every push, PR, approver comment, merge or deploy. Four steps are
**slots** where you plug in a skill you already have; the rest is the fixed core. The `flow` skill below is
the older, skill-only version.

Diagram of the whole flow (steps, slots, dialogs, hard rules): [cap/docs/overview.html](./cap/docs/overview.html)
(download and open it in a browser; click a step for its rules).

### Install

```
/plugin marketplace add Sotatek-Haile/agent-skill
/plugin install cap --marketplace Sotatek-Haile/agent-skill
```

The reminder hook ships with the plugin (nothing is written to your settings) and does nothing in projects
without `.claude/cap.json`.

### Commands

| Command | What it does |
|---|---|
| `/cap:init` | Set a project up in dialogs: approver, tracker, languages, auto PR / deliver, project files, and one skill per slot. Converts an old `.claude/flow.json`. |
| `/cap:create "<description>"` | Draft an issue; create it on GitHub or keep it local (`LOCAL-<n>`); add its tracker row. |
| `/cap:plan ISSUE-<n>` / `LOCAL-<n>` | Steps 0–7. After the plan (or a plan update) is done, cap replies with a summary and asks "start coding now?" — answer in chat; with `autoDeliver` your ok starts coding at once. When the approver approves on GitHub, cap asks the same. |
| `/cap:deliver ISSUE-<n>` / `PR-<n>` | Steps 8–12: code → review → fix → QA → PR. |
| `/cap:tracker` | Open the tracker (`.claude/cap/work-status.html`). |
| `/cap:status [ISSUE-<n>]` | Reconcile the tracker with GitHub and report the current step. |

### Settings (`.claude/cap.json`)

Everything is set by `/cap:init`; run it again to change an answer. Keys: `approver` (`self: true` when you
approve your own plans), `tracker`, `plansDir`, `worktreesDir`, `autoDeliver`, `autoPR`, `qaChecklist`,
`projectRules`, `commentStyle`, `lang`, `engines`, `schemaVersion`.

### Slots and how `/cap:init` picks skills

| Slot | Step(s) |
|---|---|
| `clarify` | 0 Brainstorm |
| `plan` | 1 Plan, 7 Update plan |
| `code` | 8 Code |
| `review` | 9 Code review |

`/cap:init` scans the skills and commands installed on the machine (user, project and plugins) and, per slot,
offers up to three whose name or description matches the slot (`brainstorm` / `clarify` / `specify`, `plan`,
`implement` / `cook` / `execute`, `review`), plus `builtin`; type any other skill under "Other". `builtin`
runs the step text shipped with the plugin. A chosen skill only works inside its step: it never pushes,
opens a PR, comments or merges, and its output must meet `cap/references/slot-contracts.md`. If it is not
installed when the step starts, cap warns and runs `builtin`.

## Skill: `flow`

A 13-step workflow for working GitHub issues with an approver — a customer, a lead, or you — who approves plans and PRs.
Claude acts as the **main agent**: it runs one subagent per step, keeps an HTML progress tracker up to
date, and asks you before every push, PR (unless `autoPR`), approver comment, merge or deploy.

```
Planning  (/flow plan)    0 Brainstorm → 1 Plan → 2 Research → 3 Validate → 4 Verify → 5 Post plan → 6 Planned ⇄ 7 Update plan
Delivery  (/flow deliver) 8 Code → 9 Code review ⇄ 10 Fix → 11 QA → 12 PR ⇄ approver change rounds → merge
```

### Requirements

- Claude Code, Node.js ≥ 16, `git`, and the GitHub CLI logged in (`gh auth login`) with access to the project repo
- Optional: ClaudeKit skills `ck:brainstorm`, `ck:plan`, `ck:cook` — used when installed, skipped otherwise
- This repo is private: you need read access to `Sotatek-Haile/agent-skill`

### 1. Install the skill (once per machine)

```bash
npx github:Sotatek-Haile/agent-skill flow
```

This copies `flow/` to `~/.claude/skills/flow`. Update later with `npx --yes github:Sotatek-Haile/agent-skill flow`.

### 2. Set up a project (once per project)

Open Claude Code at the project root and run:

```
/flow init
```

Claude reads what it can (repo, existing tracker / checklist files, an existing reminder hook) and asks the
rest in up to three pick-an-option dialogs — no config to read or edit:

1. **Project**: who approves (someone else — name and GitHub login — or you), new or existing tracker,
   chat / tracker language.
2. **Automation**: auto PR, auto deliver, language of comments to the approver.
3. **Customisation**: QA checklist, project rules, comment style — none, an existing file, or a starter
   file to fill; and, if found, whether to remove a project's own reminder hook.

It then runs `scripts/flow-init.cjs`, writes the remaining answers into `.claude/flow.json`, and shows the
result. Run `/flow init` again to change any answer. Together they create or change:

| Creates / changes | Purpose |
|---|---|
| `.claude/flow.json` | Project config (names, paths, languages) read by the skill and the hook |
| `.claude/flow/work-status.html` | Progress tracker (`/flow tracker` opens it in a browser); created only if missing |
| `.claude/flow/qa-checklist.md`, `project-rules.md`, `comment-style.md` | Starter files, only for the customisation answers "Create a starter file"; fill them in |
| `.claude/settings.local.json` | Adds the tracker reminder hook (PostToolUse, `Bash\|TaskStop`); other settings kept |
| `.git/info/exclude` | Ignores `.claude/worktrees/`, `.claude/settings.local.json` and the tracker locally |
| `.claude/settings.local.json` (only if you chose "Remove it") | The project's own tracker reminder hook is removed |

Then start a **new** Claude Code session so the hook loads. Without Claude, the same setup is:

```bash
node ~/.claude/skills/flow/scripts/flow-init.cjs --project shop --repo acme/shop-api \
  [--approver-name Alice --approver-github alice-gh] [--tracker .claude/flow/work-status.html] [--auto-deliver] [--auto-pr]
# no --approver-* flags = you approve your own plans and PRs
# re-run with --force to change settings: only the flags you give change, the rest of flow.json is kept
# --approver-self (with --force) switches the approver back to you
```

`.claude/flow.json` example (re-run `/flow init` or edit it any time):

```json
{
  "project": "shop",
  "repo": "acme/shop-api",
  "approver": { "name": "Alice", "github": "alice-gh", "self": false },
  "tracker": ".claude/flow/work-status.html",
  "plansDir": "plans",
  "worktreesDir": ".claude/worktrees",
  "autoDeliver": false,
  "autoPR": false,
  "qaChecklist": null,
  "projectRules": null,
  "commentStyle": null,
  "lang": { "chat": "en", "tracker": "en", "approver": "en" }
}
```

`autoDeliver: true` (or `--auto-deliver` at init) starts coding by itself once a plan is approved —
detected when Claude reads the issue or you approve in chat; pushes and PRs follow `autoPR`; merges are still asked.
`autoPR: true` (or `--auto-pr`) pushes the PR branch and opens / updates the PR by itself once QA
passes; approver comments, merge and deploy are still asked.
`qaChecklist` may point to a project file with review / QA checks; every reviewer and QA brief then
includes it. `projectRules` may point to a project file with the project's own rules (test / mutation
commands, invariants, known flaky tests, conventions); it is read before every step and named in every
brief, adds to the skill and never weakens its gates or safety rules. `commentStyle` may point to a file with your own format and tone for plan comments and review
replies; otherwise the default in the skill is used.

### 3. Use it

| You say | What happens |
|---|---|
| `/flow create "login fails on Safari"` (or "open an issue for …") | Claude drafts the issue (problem, expected, acceptance criteria), creates it after your yes, adds its tracker row, asks whether to plan it now |
| `/flow plan ISSUE-12` (or "plan issue 12") | Steps 0–7: plan with sources, research, validate, independent verify; Claude shows the plan comment and posts it only after your yes; waits for the approver's approval |
| "the approver answered, update plan ISSUE-12" | Step 7: plan updated before any code |
| `/flow deliver ISSUE-12` (or "code ISSUE-12") | Steps 8–12 in a separate worktree: code → review → fix until no finding → independent QA → push / PR (asked unless `autoPR`) |
| "check the approver's comments on PR-34" | If the approver requested changes: a change round (fix → review → QA → push, asked unless `autoPR`; reply asked); the tracker opens "&lt;approver&gt; round n" |
| "sync dev into feature-x" (a PR that only merges one long-lived branch into another) | Branch-sync PR: merge in a worktree → review of every conflict → QA only on hand-written conflict code → push / PR (asked unless `autoPR`); no plan steps |
| `/flow status` | Tracker rows reconciled with GitHub; one-line state per item |
| `/flow tracker` (or "open the tracker") | The tracker opens in your default browser; nothing is changed |

Rules that always hold: production is read-only; nothing is pushed, posted, merged or deployed
without your yes for that action (except PR pushes when `autoPR` is on); subagents never push or post.

### Tracker reminder hook

After `git push`, `gh pr create/edit/merge/comment/review/ready/close`, `gh issue create/comment/close`, reading PR /
issue reviews or comments, or closing a subagent, the hook adds a short reminder (~150 tokens) asking
Claude whether a step just finished and, if so, to update the tracker in its existing style (own issue
row only, card + detail, both PR card copies, no new CSS). It never blocks, never reads the tracker,
and does nothing in projects without `.claude/flow.json`.

### Uninstall

- Project: remove the `tracker-step-reminder.cjs` entry from `.claude/settings.local.json` and delete `.claude/flow.json` (the tracker in `.claude/flow/` stays).
- Machine: `npx github:Sotatek-Haile/agent-skill uninstall flow`

---

## Contributing

To add a new skill, create a subdirectory with a `SKILL.md` file — the installer auto-discovers it:

```
agent-skill/
├── lcp/
│   └── SKILL.md
├── flow/
│   ├── SKILL.md
│   ├── references/   ← step files, setup, tracker rules
│   ├── scripts/      ← flow-init.cjs, tracker-step-reminder.cjs
│   └── assets/       ← tracker-template.html
├── my-new-skill/
│   └── SKILL.md       ← auto-discovered on next install
└── install.js
```
