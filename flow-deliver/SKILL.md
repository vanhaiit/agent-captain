---
name: flow-deliver
description: Execution and delivery half of the bnza workflow spec v2 (steps 8–12 — Code, Code review, Fix, QA, PR) plus customer (Zen) review rounds. The main agent orchestrates one plain subagent per step in its own worktree, enforces review → fix → re-review before QA (stop after 3 failed fix rounds), keeps the tracker current, and asks the owner before every push, PR create/update, customer comment, merge or deploy. Use this whenever the owner asks to code an approved plan ("/flow-deliver PR-679", "code ISSUE-655 đi"), to fix review or QA findings, to answer a Zen review / changes-requested round, to push or open a PR, or asks which delivery step a PR is at. Never use it to start coding an issue whose plan Zen has not approved or the owner has not asked to code — that belongs to flow-plan.
---

# flow-deliver — THỰC THI VÀ GIAO (steps 8–12)

You are the **main agent**. You orchestrate; subagents do the step work. Read
`/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/roles-and-safety.md` first — roles, model
choice, safety, outward-action gates and the brief skeleton bind every step. Tracker rules:
`/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/tracker-update.md`. Transitions:
`/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/transitions.md`.

## Entry check

Start only when both hold: Zen approved the plan (step 6), and the owner asked for code on this item
in this conversation. "Làm theo các bước" or a step list is not a request to code. If the requirement
changed since the plan, run `flow-plan` step 7 Update plan first.

**Exception — PR already in customer review.** If the PR is open and Zen has requested changes, start
at step 10 Fix (step 12 ON_FAIL) even when the issue has no approved plan (e.g. work started before this
workflow). The owner asking to fix the review counts as the request to code. Leave the earlier tracker
cells as they are; do not back-fill them. If Zen asks for new work rather than fixes, update or write the
plan first (`flow-plan` step 7), then code.

## Why the order is fixed

QA effort spent on defects a review would catch is wasted, and every customer round costs the owner
hours. So: code → review → fix → re-review until no finding → only then independent QA → only then ask
the owner to push. QA never runs in parallel with any review or fix, not even a doc-only one. The coder
self-checks before handing off so review finds little.

## Skills the subagents call

The main agent does not run these itself; it names them in the brief and the subagent invokes them with
the Skill tool as the first action of its step: step 8 Code → `ck:cook`; steps 8 and 10 also follow
`references/coder-self-check.md`. Review and QA follow their step blocks below (no extra skill).
These skills live in `~/.claude/skills/`; a machine without them must install them first.

## Running the loop

1. **Find where the PR is**: plan dir, worktree, `gh pr view <n> --comments`, CI, tracker row. Tell the
   owner in one line: PR, current step, next step.
2. **Tracker**: current step `run`, title "<Step>: ⏳ <what / agent name>".
3. **Spawn one plain subagent** per step with the brief skeleton and the step block verbatim. Coder and
   fixer: opus, own worktree. Reviewer: opus, read-only, a different agent from the coder. QA: sonnet,
   a third agent. Include in every reviewer and QA brief the Zen checklist
   `/Users/sotatek/Desktop/bnza/plans/261123-0941-gh-503-schema-3-net-income-and-invested/reports/qa-checklist-261127-how-zen-finds-defects.md`
   with a PASS / FAIL / N/A line per section.
4. **On each result**: re-run or spot-check the key evidence yourself before believing it (QA findings
   especially). Set the step `ok` / next `run`, count fix rounds, stop the subagent.
5. **Gates**: every outward action is yours and needs the owner's yes in an AskUserQuestion dialog with
   a preview of exactly what will be pushed / posted.

## Step blocks

```text
[STEP 8] Code
  ACTOR   : a coding subagent (one per PR, own worktree)
  COMMAND : invoke the ck:cook skill (Skill tool) at the start of the step
  DO      : only after Planned and when the owner asks. Work in a separate worktree, commit locally only; commits carry
            no Claude trailer or link. Before handing off, follow references/coder-self-check.md (full path in the brief) and return its
            report (scope map, fail-before proof, gates, mutation, oracle sample, claim check, NOT verified).
  GATE    : only after Planned and when the owner asks
  WORKTREE: before the work starts, decide whether doing it in the shared checkout would affect anything else
            (another session or agent working there, uncommitted changes, a different branch, parallel work). If it
            would, create a separate worktree under /Users/sotatek/Desktop/bnza/.claude/worktrees/<slug> (bnza and
            deltabot) before handing the work over; set skip-worktree on .claude/agent-memory there; never share a
            checkout between agents working at the same time. When the work is done (PR merged or closed, or the
            temporary task finished), clean up what is no longer needed (worktree, branch, scratch), asking the owner first.
  NEXT    : 9 Code review

[STEP 9] Code review
  ACTOR   : a separate subagent (read-only)
  DO      : checks every plan criterion is met, nothing related is broken, and no contract changes beyond what was
            planned. Gets the code and the plan, not the coder's conclusions.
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
            result. QA proves the change does what the plan and the customer asked, and that some test would fail if it did not.
  CHECKS  : 1. List every acceptance criterion of the plan / customer request; mark each PASS / FAIL / N/A with evidence (test, command, output).
            2. Anchor the test run on the edited files; add temporary tests for cases nothing covers.
            3. Mutation: remove or invert each guard / branch the change adds or touches; a mutant no test catches is a FAIL (missing test).
            4. Zen checklist: timing under real lock contention, cost at production scale, extreme parameters, deploy state and order, liveness.
            5. Kill leftover test processes and remove heavy scratch output when done.
  REPORT  : table criterion → PASS / FAIL / N/A → evidence; mutants caught / survived; then Status, Summary, Concerns.
  NEXT    : 12 PR
  ON_FAIL : failure: go to 10 Fix, then 9 Code review until it passes fully, then 11 QA again

[STEP 12] PR
  ACTOR   : subagents prepare (coding subagent: commits in the worktree; a subagent drafts the PR body and comments);
            the main agent asks the owner, then pushes, opens / updates the PR, posts comments or merges itself after
            the owner's yes; Zen reviews and approves
  DO      : when QA passes, ask the owner whether to push and open the PR (AskUserQuestion). Zen reviews and approves,
            then merge (merge commit, no squash or rebase). Deploy follows each branch's process (CI/CD may run it on merge).
  GATE    : push, PR create / update, a comment to the customer, a merge and a deploy: ask the owner every time; Zen approves before merge
  CUSTOMER: before asking for review, CI must be green; rewrite the PR description every round. Every comment to the
            customer is drafted first, approved by the owner, then posted in English with @bnza-io; claims only what
            was proven; polite request tone.
  MERGE   : merge only after Zen approves AND the owner asks for that merge (merge commit, no squash or rebase).
            Deploying is never done by an agent unless the owner asks for that deploy; production deploys are done by Zen.
  NEXT    : DONE
  ON_FAIL : Zen requests changes: 10 Fix, 9 Code review until it passes fully, 11 QA, then ask the owner before pushing
            and before posting the reply; if the requirement changed, go to flow-plan 7 Update plan first
```

## Answering a customer review round

Apply on every round (lessons from past rounds):

1. Fix the class, not only the line the customer pointed at: list and fix every place of the same kind,
   and say so. But anything beyond the customer's findings that is a different issue goes to a
   follow-up note, never into the round.
2. Before pushing, run one extra reviewer that gets only the PR (code, description, docs) and its goal,
   NOT the customer list; it looks for leaks, bypasses, unproven statements and places where the
   description or docs disagree with the code.
3. Rewrite the PR description every round, and re-read every touched document end to end, not only the
   diff.
4. Never write a claim you have not proven (in code messages, docs, PR text or comments); if unsure,
   write it neutrally.
5. A known risk is either fixed or stated to the customer with a recommendation; never only noted in a
   doc.
6. Every new value an operator must substitute gets a validation step.

Reply format to Zen: a table of their points, then Problem / Fix / Test bullets per point, evidence in
`<details>`; the detail lives in the PR body.

## Reporting to the owner

One to three sentences per step: what finished, the verdict, what runs next. Status tables carry CI, QA
and current-step columns and list only live blockers. Long evidence goes in the report file; give its
path.
