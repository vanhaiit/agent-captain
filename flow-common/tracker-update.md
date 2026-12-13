# Workflow spec v2 — tracker update rules

Applies to every element of the tracker: issue rows, PR cards, step cells, work items, next steps, Due,
status, notes, counters and timestamps.

**FILE**: the project's tracker path, stated in the project `CLAUDE.md` ("Tracker step status" →
`File:`). For bnza: `/Users/sotatek/Desktop/bnza/plans/tracker/work-status.html` (edit in place; the old
path `plans/reports/tracker-work-status-261026-1600-report-v2.html` is a symlink to it).

**New project / no tracker yet**: copy `assets/tracker-template.html` (next to this file) to
`plans/tracker/work-status.html`, replace the `{{…}}` placeholders (project name, owner/repo, first
issue row, Updated stamp, counters), add one row per issue by copying the sample row, and write the path
into the project `CLAUDE.md`. The template holds layout, CSS, diagram and legend only — no project data.
Ask the owner before creating it.

1. **TRIGGER**: update whenever a fact the tracker shows changes, whoever changed it: a step you finish,
   a subagent result, a customer comment or decision, a review, a merge / close / deploy, a new PR or
   issue, a date that moves. Never wait to be asked. When a step ends, set it to `ok` and the next step
   to `run` (its title says what and which agent).
2. **SOURCE**: read the current fact from its source right before writing (GitHub via gh, the code, the
   customer's comment, the server); write only what you read, with the source and time in the title /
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
   `<div>` count must balance. Write PR-<n> / ISSUE-<n>, never a bare #<n>; tracker prose stays in
   Vietnamese.
6. **SCOPE**: touch only the rows of the issue / PR of your task (unless the owner asks for a
   tracker-wide change). Bound every regex to one card.
7. **CONCURRENCY**: other sessions edit this file. Re-read it right before writing; make bounded
   replacements on your row only; never write back a copy read earlier; on a conflict, re-read and redo.
8. **VERIFY**: after editing: every place from rule 3 shows the same fact; the change matches the source
   again; the row's tags balance; the diff touches only the intended lines; open the page and check
   nothing is out of place.
9. **RECONCILE**: at the start of a session and before any status report, compare the rows you own with
   their sources (GitHub states, reviews, CI, merges) and fix any drift, following rules 2–8.
10. **UNSURE**: if the source is unclear or two sources disagree, write nothing for that fact and ask the
    owner.

## REFERENCE (current vocabulary; rule 4)

```text
step cell (card)  : <i class="sg STATE" title="<Step>: <mark> <short note>">  (mark: ✅ done, ⏳ running / waiting, ➖ not applicable)
step cell (detail): <div class="stg STATE"><i class="sg STATE"></i><span><Step></span></div>
STATE     : ok = finished; run = being worked on now (blinks); wait = not started or waiting on others;
            bad = customer requested changes; na = skipped / not applicable
PR step   : ok only when Zen approved or the PR is merged; wait = waiting for review / re-review;
            bad = changes requested and no new push yet; na = closed without merge
PR card   : class pm mg (merged) | op (open) | cl (closed) | np (no PR yet, "Chưa có PR")
PR badge  : pm-s mg "Merged" (detail drawer: "Merged dd/mm") | good "Approved" | bad "Changes" | warn "Review" | cl "Closed"
CI cell   : pm-ci ok "✓" | bad | run (running) | na; title "CI ... · lấy lúc dd/mm HH:MM ICT"
PR order  : merged PRs by merge time (old → new), then open PRs by stack order, then closed PRs
issue row : irow st-open | st-wait | st-nopr | st-closed with the matching badge b-*; counter "x/y PR đã merge" (closed PRs not counted)
```

13-cell order: Brainstorm (optional), Plan, Research, Validate, Verify, Post plan, Planned, Update plan,
Code, Code review, Sửa, QA, PR.
