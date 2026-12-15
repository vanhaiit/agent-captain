# /cap:deliver — DELIVERY (steps 8–12)

You are the **main agent**. You orchestrate; subagents do the step work. Load `.claude/cap.json`
(see `{plugin_root}/references/core.md`) and read `{plugin_root}/references/roles-and-safety.md` first — roles, model choice,
safety, outward-action gates and the brief skeleton bind every step. Tracker rules:
`{plugin_root}/references/tracker-update.md`. Transitions: `{plugin_root}/references/transitions.md`.

## Entry check

Start only when both hold: the plan is approved (step 6), and either the owner said yes to "start coding
now?" (step 5, 6 or 7), asked for code on this item in this conversation, or `autoDeliver` is `true` in `.claude/cap.json`. "Follow the steps" or a step list is not a request to code. If the requirement
changed since the plan, run `/cap:plan` step 7 Update plan first.

**Exception — PR already in approver review.** If the PR is open and {approver} has requested changes, start
at step 10 Fix (step 12 ON_FAIL) even when the issue has no approved plan (e.g. work started before this
workflow). The owner asking to fix the review counts as the request to code. Leave the earlier tracker
cells as they are; do not back-fill them. If {approver} asks for new work rather than fixes, update or write the
plan first (`/cap:plan` step 7), then code.

## Why the order is fixed

QA effort spent on defects a review would catch is wasted, and every approver round costs the owner
hours. So: code → review → fix → re-review until no finding → only then independent QA → only then push
(asked first unless autoPR is true). QA never runs in parallel with any review or fix, not even a doc-only one. The coder
self-checks before handing off so review finds little.

## Branch-sync PR

A PR that only merges one long-lived branch into another (for example `dev` → a feature branch) and adds
no new work has no plan steps (0–7): no plan, no approver plan approval.

1. A coding subagent merges in its own worktree and commits locally.
2. A reviewer (a different agent) checks every conflict resolution against both sides.
3. QA runs only when a conflict needed hand-written code (not just choosing a side), and only on that part.
4. Push and PR create / update follow the normal gate (asked unless `autoPR`); merge is asked every time.

## Slots and engines

Steps 8 (slot `code`) and 9 (slot `review`) run the engine chosen in `.claude/cap.json` `engines` (default
`builtin`); see `{plugin_root}/references/slot-contracts.md`. Steps 8 and 10 always follow
`{plugin_root}/references/coder-self-check.md`. Fix, QA and PR are core steps with no engine.

## Running the loop

1. **Find where the PR is**: plan dir, worktree, `gh pr view <n> --comments`, CI, tracker row. Tell the
   owner in one line: PR, current step, next step.
2. **Tracker**: current step `run`, title "<Step>: ⏳ <what / agent name>".
3. **Spawn one plain subagent** per step with the brief skeleton and the step block verbatim. Coder and
   fixer: opus, own worktree. Reviewer: opus, read-only, a different agent from the coder. QA: sonnet,
   a third agent. When `{qa_checklist}` is set, include it in every reviewer and QA
   brief with a PASS / FAIL / N/A line per section.
4. **On each result**: re-run or spot-check the key evidence yourself before believing it (QA findings
   especially). Set the step `ok` / next `run`, count fix rounds, stop the subagent.
5. **Gates**: every outward action is yours and needs the owner's yes in an AskUserQuestion dialog with
   a preview of exactly what will be pushed / posted — except the PR push / PR create / update when autoPR is true.

## Step blocks

```text
[STEP 8] Code
  ACTOR   : a coding subagent (one per PR, own worktree)
  ENGINE  : slot `code` — run the engine set in `.claude/cap.json` `engines.code` (default `builtin`) as
            `{plugin_root}/references/slot-contracts.md` says; with `builtin`, paste `{plugin_root}/engines/code/builtin.md`;
            with a skill, paste `{plugin_root}/engines/code/adapter.md`.
            Whatever the engine: work only after Planned and the owner's request (or autoDeliver), commit locally only, no
            Claude trailer or link, and return the coder-self-check report.
  GATE    : only after Planned and when the owner asks (or autoDeliver is true)
  WORKTREE: before the work starts, decide whether doing it in the shared checkout would affect anything else
            (another session or agent working there, uncommitted changes, a different branch, parallel work). If it
            would, create a separate worktree under {worktrees_dir}/<slug> before handing the work over; keep local agent state (e.g. .claude/agent-memory) out of commits; never share a
            checkout between agents working at the same time. When the work is done (PR merged or closed, or the
            temporary task finished), clean up what is no longer needed (worktree, branch, scratch), asking the owner first.
  NEXT    : 9 Code review

[STEP 9] Code review
  ACTOR   : a separate subagent (read-only)
  ENGINE  : slot `review` — run the engine set in `.claude/cap.json` `engines.review` (default `builtin`) as
            `{plugin_root}/references/slot-contracts.md` says; with `builtin`, paste `{plugin_root}/engines/review/builtin.md`;
            with a skill, paste `{plugin_root}/engines/review/adapter.md`.
            Whatever the engine: a separate, read-only agent that gets the code and the plan, not the coder's conclusions.
  NEXT    : 11 QA, only when the review passes fully (no finding left)
  ON_FAIL : finding: go to 10 Fix

[STEP 10] Fix
  ACTOR   : the coding subagent (never the reviewer)
  DO      : fix exactly the review findings, nothing more; map every changed hunk to a finding. Re-run
            references/coder-self-check.md on the new commits. After fixing, Code review checks again; repeat Fix → Code review
            until the review passes fully; only then does the Code review cell turn ✅ and the work move to QA.
  NEXT    : 9 Code review (re-check)
  ON_FAIL : after 3 attempts still failing: STOP and hand to the owner

[STEP 11] QA
  ACTOR   : a separate QA subagent (not the coder, not the reviewer)
  DO      : always Independent QA. Run only the tests of the changed code and the related code, not the full suite
            unless asked; break the code on purpose to see whether the tests catch it. The main agent re-runs and
            verifies every finding before reporting it to the owner.
  NOT CI  : CI only re-runs the tests that already exist; a green CI is not QA evidence and is never quoted as a QA
            result. QA proves the change does what the plan and the approver asked, and that some test would fail if it did not.
  CHECKS  : 1. List every acceptance criterion of the plan / approver request; mark each PASS / FAIL / N/A with evidence (test, command, output).
            2. Anchor the test run on the edited files; add temporary tests for cases nothing covers.
            3. Mutation: remove or invert each guard / branch the change adds or touches; a mutant no test catches is a FAIL (missing test).
            4. Project QA checklist ({qa_checklist}) when configured; otherwise at least: concurrency, cost at real scale, extreme parameters, deploy state and order.
            5. Kill leftover test processes and remove heavy scratch output when done.
  REPORT  : table criterion → PASS / FAIL / N/A → evidence; mutants caught / survived; then Status, Summary, Concerns.
  NEXT    : 12 PR
  ON_FAIL : failure: go to 10 Fix, then 9 Code review until it passes fully, then 11 QA again

[STEP 12] PR
  ACTOR   : subagents prepare (coding subagent: commits in the worktree; a subagent drafts the PR body and comments);
            the main agent asks the owner, then pushes, opens / updates the PR, posts comments or merges itself after
            the owner's yes; {approver} reviews and approves
  DO      : when QA passes, ask the owner whether to push and open the PR (AskUserQuestion). With autoPR: true, push the
            PR branch and open / update the PR without asking, then send the owner the PR link and a one-line summary. {approver} reviews and approves,
            then merge with the repo's merge method. Deploy follows each branch's process (CI/CD may run it on merge).
  GATE    : push, PR create / update (unless autoPR), a comment to the approver, a merge and a deploy: ask the owner every time; {approver} approves before merge
  APPROVER: before asking for review, CI must be green; rewrite the PR description every round. Every comment to the
            approver is drafted first, approved by the owner, then posted in {lang_approver} with @{approver_handle}; claims only
            what was proven; polite, factual tone. approver.self: no review request and no mention — the owner
            reviews in chat or on GitHub; PR replies are posted only if the owner wants them.
  MERGE   : merge only after {approver} approves AND the owner asks for that merge (the repo's merge method).
            Deploying is never done by an agent unless the owner asks for that deploy; production deploys follow the project's own process.
  NEXT    : DONE
  ON_FAIL : {approver} requests changes: 10 Fix, 9 Code review until it passes fully, 11 QA, then push (ask the owner first unless
            autoPR) and ask before posting the reply; if the requirement changed, go to `/cap:plan` step 7 Update plan first
```

## Answering an approver review round

Apply on every round (lessons from past rounds):

1. Fix the class, not only the line the approver pointed at: list and fix every place of the same kind,
   and say so. But anything beyond the approver's findings that is a different issue goes to a
   follow-up note, never into the round.
2. Before pushing, run one extra reviewer that gets only the PR (code, description, docs) and its goal,
   NOT the approver list; it looks for leaks, bypasses, unproven statements and places where the
   description or docs disagree with the code.
3. Rewrite the PR description every round, and re-read every touched document end to end, not only the
   diff.
4. Never write a claim you have not proven (in code messages, docs, PR text or comments); if unsure,
   write it neutrally.
5. A known risk is either fixed or stated to the approver with a recommendation; never only noted in a
   doc.
6. Every new value an operator must substitute gets a validation step.

Reply format to {approver} (default; `{comment_style}` overrides it when set): a table of their points, then
Problem / Fix / Test bullets per point, evidence in `<details>`; the detail lives in the PR body.

## Reporting to the owner

One to three sentences per step: what finished, the verdict, what runs next. Status tables carry CI, QA
and current-step columns and list only live blockers. Long evidence goes in the report file; give its
path.
