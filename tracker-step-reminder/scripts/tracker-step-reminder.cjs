#!/usr/bin/env node
// Tracker step reminder for the bnza repo (owner decision 2026-12-13).
// The hook only catches events and asks the main agent to decide whether a workflow step just
// finished; it never blocks and never inspects the tracker. The agent does the update itself.
//
// Events:
//   PostToolUse (Bash)  - git push, gh pr create/edit/merge/comment/review/ready,
//                         reading PR/issue reviews or comments (gh pr view, gh issue view, gh api .../reviews|comments)
//   PostToolUse (TaskStop) - the main agent closed a subagent, which it does only after the result arrived
//                         (named subagents run in their own pane and report by message, so no other event reaches this session)
// Tool calls made inside a subagent (input has agent_id) are ignored: only the main agent edits the tracker.
'use strict';

const TRACKER = 'plans/tracker/work-status.html';

const REMINDER = (event) => [
  `[tracker-step-reminder] Vừa có sự kiện: ${event}.`,
  'Hãy xét: đây có phải vừa xong một bước (research, plan, code, review, sửa, QA, PR, reply khách...) của ISSUE/PR đang làm, hoặc khách vừa request change không?',
  `- Nếu ĐÚNG: cập nhật ${TRACKER} ngay:`,
  '  • Chỉ sửa hàng (tr.irow) của issue mình, gồm cả thẻ và phần chi tiết; không đụng hàng issue khác.',
  '  • Bước vừa xong → ok (hoặc fail), bước kế tiếp → run, cập nhật title, text trạng thái và bước tiếp theo.',
  '  • Khách request change → mở vòng Zen n: Sửa → run; Code review, QA, PR → wait.',
  '  • Thẻ PR có 2 bản (td.ip và td.ifull): sửa cả hai.',
  '  • Giữ style/format: chép markup phần tử bên cạnh, chỉ đổi text/trạng thái/title; không thêm CSS hay style inline; số <div> mở/đóng cân bằng.',
  '- Nếu KHÔNG phải xong một bước: bỏ qua, không cần sửa tracker.',
].join('\n');

/** Return a short event label for a Bash command, or null when it is not a tracked event. */
function bashEvent(cmd) {
  const c = String(cmd || '');
  if (/\bgit\s+push\b/.test(c)) return 'git push';
  const pr = c.match(/\bgh\s+pr\s+(create|edit|merge|comment|review|ready|close)\b/);
  if (pr) return `gh pr ${pr[1]}`;
  if (/\bgh\s+(pr|issue)\s+view\b[^|;&]*--comments\b/.test(c) || /\bgh\s+pr\s+view\b[^|;&]*\b(reviews|reviewDecision|comments)\b/.test(c)) {
    return 'đọc review/comment trên GitHub';
  }
  if (/\bgh\s+api\b[^|;&]*\/(reviews|comments)\b/.test(c)) return 'đọc review/comment trên GitHub';
  if (/\bgh\s+issue\s+comment\b/.test(c)) return 'gh issue comment';
  return null;
}


function emitContext(eventName, text) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: eventName, additionalContext: text } }));
}

function main(input) {
  if (input.hook_event_name !== 'PostToolUse' || input.agent_id) return; // only the main agent's own tool calls

  const events = [];
  const tool = input.tool_name;
  if (tool === 'Bash') {
    const e = bashEvent(input.tool_input && input.tool_input.command);
    if (e) events.push(e);
  } else if (tool === 'TaskStop') {
    // Workflow rule: the main agent stops a subagent only after its result has arrived.
    events.push('vừa đóng subagent sau khi nhận kết quả');
  }
  if (events.length) emitContext('PostToolUse', REMINDER([...new Set(events)].join('; ')));
}

let raw = '';
process.stdin.on('data', (d) => { raw += d; });
process.stdin.on('end', () => {
  try { main(JSON.parse(raw || '{}')); } catch (_) { /* never break the session */ }
  process.exit(0);
});
