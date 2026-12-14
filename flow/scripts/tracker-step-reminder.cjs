#!/usr/bin/env node
// PostToolUse hook of the `flow` skill: after a workflow event, remind the main agent to decide whether a
// step just finished and, if so, to update the project's tracker in its own style.
// It never blocks and never reads the tracker. Projects without .claude/flow.json are ignored.
//
// Events:
//   Bash     - git push; gh pr create/edit/merge/comment/review/ready/close; gh issue comment;
//              reading reviews or comments (gh pr/issue view --comments, gh pr view reviews/reviewDecision, gh api .../reviews|comments)
//   TaskStop - the main agent closed a subagent; the workflow does that only after the subagent's result arrived
//              (named subagents report by message, which raises no hook event in the main session)
// Tool calls made inside a subagent (input has agent_id) are ignored: only the main agent edits the tracker.
'use strict';

const fs = require('fs');
const path = require('path');

/** Read .claude/flow.json from the project root; null when the project does not use the flow skill. */
function loadConfig(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(projectDir, '.claude', 'flow.json'), 'utf8'));
  } catch (_) {
    return null;
  }
}

/** Return a short event label for a Bash command, or null when it is not a workflow event. */
function bashEvent(cmd) {
  const c = String(cmd || '');
  if (/\bgit\s+push\b/.test(c)) return 'git push';
  const pr = c.match(/\bgh\s+pr\s+(create|edit|merge|comment|review|ready|close)\b/);
  if (pr) return `gh pr ${pr[1]}`;
  const iss = c.match(/\bgh\s+issue\s+(create|comment|close)\b/);
  if (iss) return `gh issue ${iss[1]}`;
  if (/\bgh\s+(pr|issue)\s+view\b[^|;&]*--comments\b/.test(c)
    || /\bgh\s+pr\s+view\b[^|;&]*\b(reviews|reviewDecision|comments)\b/.test(c)
    || /\bgh\s+api\b[^|;&]*\/(reviews|comments)\b/.test(c)) {
    return 'read reviews/comments on GitHub';
  }
  return null;
}

function reminder(event, cfg) {
  const tracker = cfg.tracker || '.claude/flow/work-status.html';
  const a = cfg.approver || {};
  const approver = a.self ? 'you (the approver)' : (a.name || 'the approver');
  return [
    `[flow tracker reminder] Event: ${event}.`,
    `Check: did this just finish a step (research, plan, code, review, fix, QA, PR, approver reply...) of the ISSUE/PR in progress, or did ${approver} just request changes?`,
    `- If YES: update ${tracker} now, following references/tracker-update.md of the flow skill:`,
    '  • Edit only your own issue row (tr.irow), cards and details included; never touch other issues\' rows.',
    '  • Finished step → ok (or bad), next step → run; update the title, status text and next step.',
    `  • ${approver} requested changes → open round "${approver} round n": Fix → run; Code review, QA, PR → wait.`,
    '  • Each PR card exists twice (td.ip and td.ifull): edit both.',
    '  • Keep style/format: copy a sibling element\'s markup, change only text/state/title; no new CSS or inline style; <div> open/close counts must balance.',
    '- If NO step finished: ignore this, no tracker change needed.',
  ].join('\n');
}

function main(input) {
  if (input.hook_event_name !== 'PostToolUse' || input.agent_id) return;
  const cfg = loadConfig(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
  if (!cfg) return;

  let event = null;
  if (input.tool_name === 'Bash') event = bashEvent(input.tool_input && input.tool_input.command);
  else if (input.tool_name === 'TaskStop' && !/local_bash/.test(JSON.stringify(input.tool_response || ''))) {
    event = 'a subagent was stopped after returning its result'; // stopping a background shell is not a step
  }
  if (!event) return;

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: reminder(event, cfg) },
  }));
}

let raw = '';
process.stdin.on('data', (d) => { raw += d; });
process.stdin.on('end', () => {
  try { main(JSON.parse(raw || '{}')); } catch (_) { /* a reminder must never break the session */ }
  process.exit(0);
});
