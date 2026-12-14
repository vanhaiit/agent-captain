# /flow init — set a project up

Run from the project root (a git repo with a GitHub remote). Ask the owner before writing anything.

## 1. Collect the values

Ask the owner with AskUserQuestion (at most 4 questions per dialog, so use two; pre-fill what you can read yourself):

| Value | How to pre-fill | Note |
|---|---|---|
| project | repo folder name | short display name in the tracker title |
| repo | `gh repo view --json nameWithOwner -q .nameWithOwner` | `owner/name` |
| approver | — | who approves plans and PRs: someone else (a customer, a lead) or **the owner** |
| approver name, GitHub login | — | only when the approver is someone else; login without `@`, mentioned in comments |
| tracker path | `.claude/flow/work-status.html` | relative to the project root |
| auto PR | no | push the PR branch and open / update the PR by itself once QA passes (comments, merge, deploy still asked) |
| auto deliver | no | start `/flow deliver` by itself once a plan is approved (pushes and PRs follow auto PR) |

Defaults that need no question: `plansDir: "plans"`, `worktreesDir: ".claude/worktrees"`,
`qaChecklist: null`, `projectRules: null`, `commentStyle: null`, `lang: {chat: "en", tracker: "en", approver: "en"}`. Tell the owner they can edit
`.claude/flow.json` later.

## 2. Run the init script

```bash
node ~/.claude/skills/flow/scripts/flow-init.cjs \
  --project "<project>" --repo "<owner/name>" \
  [--approver-name "<name>" --approver-github "<login>" | --approver-self] \
  [--tracker .claude/flow/work-status.html] [--auto-deliver] [--auto-pr]
```

Without the approver flags the owner is the approver (`"approver": {"name": "owner", "github": null, "self": true}`).

It is idempotent and never overwrites existing files. On an existing `.claude/flow.json`, flags are ignored
unless `--force` is given; `--force` then changes only the keys the flags give (`--approver-self` switches the
approver back to the owner) and keeps every other key:

1. writes `.claude/flow.json`;
2. creates the tracker from `assets/tracker-template.html` if it does not exist (project name, repo and
   time filled in, no issue rows yet);
3. registers the reminder hook in `.claude/settings.local.json` (PostToolUse, matcher `Bash|TaskStop`),
   keeping every existing setting;
4. adds `{worktrees_dir}`, `.claude/settings.local.json` and the tracker to `.git/info/exclude`.

The hook command points at the installed skill (`node "<home>/.claude/skills/flow/scripts/tracker-step-reminder.cjs"`),
so updating the skill updates the hook; it does nothing in projects without `.claude/flow.json`.

## 3. Finish

- Add to the project `CLAUDE.md` (create a short section if missing): `Workflow: /flow (config
  .claude/flow.json). Tracker: <tracker path>.`
- Tell the owner: the hook loads in new Claude Code sessions (or after reviewing it in `/hooks`); the
  tracker opens in a browser straight from the file.
- First issue: `/flow create "<description>"` for a new one, or `/flow plan ISSUE-<n>` for an existing one;
  either adds its tracker row.
