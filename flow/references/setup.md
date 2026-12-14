# /flow init — set a project up

Run from the project root (a git repo with a GitHub remote). Collect every value with the AskUserQuestion
dialog — the owner picks options instead of reading or editing config. Write nothing before the owner has
answered.

## 1. Read what you can first

- repo: `gh repo view --json nameWithOwner -q .nameWithOwner`; project: the repo folder name.
- An existing `.claude/flow.json`: pre-select its values in the dialogs (a re-run changes only what the
  owner changes).
- An existing tracker-like HTML file (e.g. under `plans/` or `.claude/flow/`), existing checklist / rules /
  comment-style files the project already has, and the chat language of this conversation.
- `.claude/settings.local.json`: a PostToolUse hook whose command contains `tracker-step-reminder` but is
  not this skill's script (a project's own reminder hook).

## 2. Ask in dialogs (at most 4 questions per dialog)

Put the recommended option first with "(Recommended)"; the dialog always offers "Other" for free text
(a name, a login, a path). Mention pre-filled values in the option text.

**Dialog 1 — project**

| Question | Options |
|---|---|
| Who approves plans and PRs? | Someone else (a customer / lead) · Me (the owner) |
| Approver's name and GitHub login (only if someone else) | pre-filled guesses from recent PR reviewers, or Other: `Name / login` |
| Tracker file | Create a new one at `.claude/flow/work-status.html` · Use the existing `<path found>` (never overwritten) |
| Languages (chat · tracker) | English · the conversation's language · Other |

**Dialog 2 — automation and approver language**

| Question | Options |
|---|---|
| Auto PR: push the PR branch and open / update the PR by itself once QA passes? | No, ask every time (Recommended) · Yes |
| Auto deliver: start coding by itself once a plan is approved? | No, only when I ask (Recommended) · Yes |
| Language of comments to the approver | English · same as chat · Other |

**Dialog 3 — project customisation** (each key may stay empty)

| Question | Options |
|---|---|
| QA checklist (`qaChecklist`) — extra checks for every reviewer / QA brief | None · Use `<path found>` · Create a starter file `.claude/flow/qa-checklist.md` |
| Project rules (`projectRules`) — commands, invariants, flaky tests, conventions | None · Use `<path found>` · Create a starter file `.claude/flow/project-rules.md` |
| Comment style (`commentStyle`) — format and tone of plan comments and review replies | Skill default · Use `<path found>` · Create a starter file `.claude/flow/comment-style.md` |
| Own reminder hook found (only when §1 found one) | Remove it, keep only the skill's hook (Recommended) · Keep both (reminded twice) |

## 3. Apply the answers

1. Run the init script with the dialog 1–2 answers:

   ```bash
   node ~/.claude/skills/flow/scripts/flow-init.cjs \
     --project "<project>" --repo "<owner/name>" \
     [--approver-name "<name>" --approver-github "<login>" | --approver-self] \
     [--tracker <path>] [--auto-deliver] [--auto-pr] [--force]
   ```

   Without the approver flags the owner is the approver. Add `--force` on a re-run so changed answers are
   applied; it changes only the keys the flags give and keeps every other key. The script is idempotent
   and never overwrites an existing tracker. It:
   1. writes `.claude/flow.json`;
   2. creates the tracker from `assets/tracker-template.html` if it does not exist;
   3. registers the reminder hook in `.claude/settings.local.json` (PostToolUse, matcher `Bash|TaskStop`),
      keeping every existing setting; the hook points at the installed skill, so updating the skill
      updates the hook and it does nothing in projects without `.claude/flow.json`;
   4. adds `{worktrees_dir}`, `.claude/settings.local.json` and the tracker to `.git/info/exclude`.
2. Write the remaining answers into `.claude/flow.json` (keep it valid JSON, touch only these keys):
   `lang.chat`, `lang.tracker`, `lang.approver` (language codes such as `en`, `vi`), `qaChecklist`,
   `projectRules`, `commentStyle` (project-relative path, or `null`).
3. For each "Create a starter file" answer, write a short skeleton with headings only and tell the owner to
   fill it:
   - `qa-checklist.md`: `## 1. <check>` sections, each ending with "Result: PASS / FAIL / N/A + evidence".
   - `project-rules.md`: `## Commands` (typecheck, tests, mutation, oracle), `## Invariants`,
     `## Known flaky tests`, `## Conventions`. Rules there add to the skill and never weaken its gates.
   - `comment-style.md`: `## Plan comment`, `## Review reply`, `## Tone`.
4. "Remove it" for an own reminder hook: delete only that hook entry from `.claude/settings.local.json`.
5. Show the final `.claude/flow.json` and the list of files written.

## 4. Finish

- Add to the project `CLAUDE.md` (create a short section if missing): `Workflow: /flow (config
  .claude/flow.json). Tracker: <tracker path>.`
- Tell the owner: the hook loads in new Claude Code sessions (or after reviewing it in `/hooks`); the
  tracker opens in a browser straight from the file; every answer can be changed by running `/flow init`
  again.
- First issue: `/flow create "<description>"` for a new one, or `/flow plan ISSUE-<n>` for an existing one;
  either adds its tracker row.
