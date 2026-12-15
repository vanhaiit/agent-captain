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
**slots** where you plug in a skill you already have; the rest is the fixed core.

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

## Contributing

To add a new skill, create a subdirectory with a `SKILL.md` file — the installer auto-discovers it:

```
agent-skill/
├── lcp/
│   └── SKILL.md
├── cap/               ← plugin (not installed by install.js; see "Plugin: cap")
│   ├── .claude-plugin/plugin.json
│   ├── skills/        ← init, create, plan, deliver, tracker, status
│   ├── references/    ← core rules, step files, setup, tracker rules, slot contracts
│   ├── engines/       ← builtin.md + adapter.md per slot
│   ├── scripts/       ← cap-init.cjs, scan-installed-skills.cjs, tracker-step-reminder.cjs
│   ├── hooks/hooks.json
│   └── assets/        ← tracker-template.html
├── my-new-skill/
│   └── SKILL.md       ← auto-discovered on next install
└── install.js
```
