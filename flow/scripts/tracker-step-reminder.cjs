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
  if (/\bgh\s+issue\s+comment\b/.test(c)) return 'gh issue comment';
  if (/\bgh\s+(pr|issue)\s+view\b[^|;&]*--comments\b/.test(c)
    || /\bgh\s+pr\s+view\b[^|;&]*\b(reviews|reviewDecision|comments)\b/.test(c)
    || /\bgh\s+api\b[^|;&]*\/(reviews|comments)\b/.test(c)) {
    return 'đọc review/comment trên GitHub';
  }
  return null;
}

function reminder(event, cfg) {
  const tracker = cfg.tracker || 'plans/tracker/work-status.html';
  const customer = (cfg.customer && cfg.customer.name) || 'khách';
  return [
    `[flow tracker reminder] Vừa có sự kiện: ${event}.`,
    `Hãy xét: đây có phải vừa xong một bước (research, plan, code, review, sửa, QA, PR, reply khách...) của ISSUE/PR đang làm, hoặc ${customer} vừa request change không?`,
    `- Nếu ĐÚNG: cập nhật ${tracker} ngay, theo references/tracker-update.md của skill flow:`,
    '  • Chỉ sửa hàng (tr.irow) của issue mình, gồm cả thẻ và phần chi tiết; không đụng hàng issue khác.',
    '  • Bước vừa xong → ok (hoặc bad), bước kế tiếp → run; cập nhật title, text trạng thái và bước tiếp theo.',
    `  • ${customer} request change → mở vòng ${customer} n: Sửa → run; Code review, QA, PR → wait.`,
    '  • Thẻ PR có 2 bản (td.ip và td.ifull): sửa cả hai.',
    '  • Giữ style/format: chép markup phần tử bên cạnh, chỉ đổi text/trạng thái/title; không thêm CSS hay style inline; số <div> mở/đóng cân bằng.',
    '- Nếu KHÔNG phải xong một bước: bỏ qua, không cần sửa tracker.',
  ].join('\n');
}

function main(input) {
  if (input.hook_event_name !== 'PostToolUse' || input.agent_id) return;
  const cfg = loadConfig(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd());
  if (!cfg) return;

  let event = null;
  if (input.tool_name === 'Bash') event = bashEvent(input.tool_input && input.tool_input.command);
  else if (input.tool_name === 'TaskStop' && !/local_bash/.test(JSON.stringify(input.tool_response || ''))) {
    event = 'vừa đóng subagent sau khi nhận kết quả'; // stopping a background shell is not a step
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
