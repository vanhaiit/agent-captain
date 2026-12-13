---
name: tracker-step-reminder
description: Install or explain the tracker step reminder hook — a PostToolUse hook that, after a workflow event (git push, gh pr create/edit/merge/comment, reading PR/issue reviews or comments, closing a subagent with TaskStop), asks the main agent to decide whether a workflow step just finished and, if so, to update the work-status tracker HTML in the project's own style. Use when the owner asks to set up, check, change or remove this hook in a project.
---

# tracker-step-reminder

A reminder hook, not a guard. It only catches events and injects one reminder into the main agent's
context; it never blocks and never reads the tracker. The agent decides whether a step finished and
does the update itself.

## Events

| Tool | Event |
|---|---|
| `Bash` | `git push`; `gh pr create/edit/merge/comment/review/ready/close`; `gh issue comment`; reading reviews or comments (`gh pr view … --comments/reviews/reviewDecision`, `gh issue view … --comments`, `gh api …/reviews|comments`) |
| `TaskStop` | The main agent closed a subagent. Named subagents run in their own pane and report by message, so no hook event reaches the main session when their result arrives; the workflow closes a subagent only after its result arrived, so `TaskStop` stands in for "subagent finished". |

Tool calls made inside a subagent (`agent_id` in the hook input) are ignored: only the main agent edits
the tracker. Cost: no tokens when no event; about 150 tokens per event.

## Reminder text

The agent is asked: was this the end of a step (research, plan, code, review, fix, QA, PR, customer
reply) of the ISSUE/PR in hand, or a customer change request? If yes, update the tracker now — only the
issue's own row (card and detail), finished step → `ok`/`fail`, next step → `run`, change request →
open "vòng Zen n" (Sửa → run; Code review, QA, PR → wait), both PR card copies (`td.ip`, `td.ifull`),
same style (copy sibling markup, no new CSS or inline style, balanced `<div>`). If not, ignore it.

Edit the `REMINDER` text and `TRACKER` path in `scripts/tracker-step-reminder.cjs` for another project.

## Install in a project

1. Copy the script: `mkdir -p .claude/hooks && cp ~/.claude/skills/tracker-step-reminder/scripts/tracker-step-reminder.cjs .claude/hooks/`
2. Add to `.claude/settings.local.json` (merge into an existing `hooks` object; use an absolute path):

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Bash|TaskStop",
        "hooks": [
          { "type": "command", "command": "node /ABSOLUTE/PATH/TO/PROJECT/.claude/hooks/tracker-step-reminder.cjs", "timeout": 10 }
        ]
      }
    ]
  }
}
```

3. Check: run a read-only `gh pr view <n> --json reviewDecision` in Claude Code; the reminder should
   appear as hook context. `ls` must not trigger it.

## Limits

- If the main agent never closes a finished subagent, that step gets no reminder.
- Any command whose text contains `git push` triggers it (harmless: the agent ignores it).
- The hook does not check that the update is correct or in scope; the reminder text carries the rules.
