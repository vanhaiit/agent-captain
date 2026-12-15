# Workflow spec v2 — tracker update rules

Applies to every element of the tracker: issue rows, PR cards, step cells, work items, next steps, Due,
status, notes, counters and timestamps.

**FILE**: `{tracker}` from `.claude/cap.json` (edit in place).

**No tracker yet**: `/cap:init` creates it (see `setup.md`).

**New issue row**: copy the sample `<tr class="irow …">…</tr>` from
`{plugin_root}/assets/tracker-template.html`, replace its `{{…}}` placeholders (issue number, title, work
items, status, next step, times; `{{PROJECT_DIR}}` = project root, `{{SESSION_ID}}` = this session id),
insert it in the issue table and recompute the header counters. Never invent markup for a row.

1. **TRIGGER**: update whenever a fact the tracker shows changes, whoever changed it: a step you finish,
   a subagent result, an approver comment or decision, a review, a merge / close / deploy, a new PR or
   issue, a date that moves. Never wait to be asked. When a step ends, set it to `ok` and the next step
   to `run` (its title says what and which agent).
2. **SOURCE**: read the current fact from its source right before writing (GitHub via gh, the code, the
   approver's comment, the server); write only what you read, with the source and time in the title /
   note. Never copy a state from memory or an old note.
3. **ALL PLACES**: a fact is changed everywhere it is shown or nowhere. Before editing, search the file
   for the issue / PR number and list every place it appears (each card copy — every PR card exists
   twice, `td.ip` and `td.ifull` — step cells, counters, badges, row class, status line, next step, Due,
   data-text, notes, "Updated" stamps). Update every one; a derived value (counter, badge, status) is
   recomputed, not edited by hand.
4. **VOCABULARY**: use only the states, classes, labels and marks already defined in the legend and in
   REFERENCE below. If none fits, stop and ask the owner; never invent a label, class or colour.
5. **STRUCTURE**: change content, never layout. Copy the markup of a sibling element of the same kind,
   change only text, state class and title; replace a whole element, never part of it; add no inline
   style, CSS, wrapper, column or section; keep the existing order rules of each list or table; row
   `<div>` count must balance. Write PR-<n> / ISSUE-<n>, never a bare #<n>; tracker prose uses
   {lang_tracker}.
6. **SCOPE**: touch only the rows of the issue / PR of your task (unless the owner asks for a
   tracker-wide change). Bound every regex to one card.
7. **CONCURRENCY**: other sessions edit this file. Re-read it right before writing; make bounded
   replacements on your row only; never write back a copy read earlier; on a conflict, re-read and redo.
8. **VERIFY**: after editing: every place from rule 3 shows the same fact; the change matches the source
   again; the row's tags balance; the diff touches only the intended lines; open the page and check
   nothing is out of place.
9. **RECONCILE**: at the start of a session and before any status report, compare the rows you own with
   their sources (GitHub states, reviews, CI, merges) and fix any drift, following rules 2–8. `LOCAL-<n>`
   rows (no GitHub issue) are skipped: they have no GitHub state to compare.
10. **UNSURE**: if the source is unclear or two sources disagree, write nothing for that fact and ask the
    owner.

11. **ENGINE**: for a slot step (0, 1, 7, 8, 9) run by a skill other than `builtin`, put the skill id in the
    step's `title`, e.g. "Plan: ⏳ ck:plan" / "Plan: ✅ ck:plan". Nothing else in the template changes.

## REFERENCE (current vocabulary; rule 4)

```text
step cell (card)  : <i class="sg STATE" title="<Step>: <mark> <short note>">  (mark: ✅ done, ⏳ running / waiting, ➖ not applicable)
step cell (detail): <div class="stg STATE"><i class="sg STATE"></i><span><Step></span></div>
STATE     : ok = finished; run = being worked on now (blinks); wait = not started or waiting on others;
            bad = approver requested changes; na = skipped / not applicable
PR step   : ok only when {approver} approved or the PR is merged; wait = waiting for review / re-review;
            bad = changes requested and no new push yet; na = closed without merge
PR card   : class pm mg (merged) | op (open) | cl (closed) | np (no PR yet, "No PR yet")
PR badge  : pm-s mg "Merged" (detail drawer: "Merged dd/mm") | good "Approved" | bad "Changes" | warn "Review" | cl "Closed"
CI cell   : pm-ci ok "✓" | bad | run (running) | na; title "CI ... · fetched dd/mm HH:MM"
PR order  : merged PRs by merge time (old → new), then open PRs by stack order, then closed PRs
issue row : irow st-open | st-wait | st-nopr | st-closed with the matching badge b-*; counter "x/y PRs merged" (closed PRs not counted)
```

change round: when {approver} requests changes on a PR, the card title says "{approver} round n" (n = round
            number); Fix → run, Code review / QA / PR → wait until the round is pushed and replied

13-cell order: Brainstorm (optional), Plan, Research, Validate, Verify, Review plan, Planned, Update plan,
Code, Code review, Fix, QA, PR.
