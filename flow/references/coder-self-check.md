# Coder self-check (steps 8 Code and 10 Fix)

Run this before any handoff from coding to review. The main agent pastes this file's path into every coding / fix brief: `{skill_dir}/references/coder-self-check.md`. The goal is that the reviewer and QA find nothing
you could have found yourself.

## Why this exists

Long review loops (10+ rounds on one PR) mostly find defects the coder could have caught in minutes:
a null-vs-0 count, a flaky timing test, a mutation baseline that changed silently, a guard no test
watched, a PR-body claim nobody had run. Each round costs the owner hours of waiting. A green suite is
not evidence; a failing-then-passing test, a killed mutant and a run oracle are.

## 0. Setup

- Work in your own worktree (`{worktrees_dir}/<slug>`) when anyone else may
  touch the shared checkout.
- Note the base commit: `BASE=$(git merge-base HEAD origin/<target-branch>)`.
- For base-commit runs, create a second worktree at `$BASE`. Never `git checkout`, `git stash` or
  `git reset` files in your working tree to get the base — one agent wiped its own uncommitted edits
  that way. `git archive` exports have no `.git`, so tools that need git break there.
- Shell is zsh: it does not word-split `$FILES`. Run multi-path commands as `bash -c '...'` or use arrays.

## 1. Scope map

List each requirement or review finding (use the reviewer's own numbering). Then map every hunk of
`git diff $BASE` to one of them, or to a defect your own fix introduced.

- A hunk that maps to nothing: revert it, or move it to the "out of scope" list in the report.
- In a client ({customer}) round, anything beyond the client's findings goes to the report, never into the
  commit, even when it looks like the same class. An extra "while I'm here" fix once cost 4 loops.
- Shared-module change: prove it is inert for other callers (their tests unchanged and green).

## 2. Fail-before / pass-after

Every new or changed test that claims to catch the bug must fail on `$BASE` and pass on HEAD.

- Copy the test files into the base worktree and run them there; record the failing assertion.
- A test that passes on base guards nothing — fix the fixture (complete events, real on-chain order)
  until it flips.
- If the current value is wrong by design (known gap), mark it "current gap" and keep a separate
  expected-value test.

## 3. Fast gates

Run the narrowest first, then the package.

Use the project's own commands (project `CLAUDE.md`, `package.json`, `Makefile`, CI workflow):
typecheck / lint of the touched package, then the touched test files, then the package's test suite.
Examples: `pnpm --filter <pkg> lint` + `pnpm --filter <pkg> exec vitest run <files>`;
`python -m pytest <files> -q`; `go test ./<pkg>/...`.

Any red outside your diff: go to step 8 before calling it pre-existing.

## 4. Mutation sweep

Every guard in every module you touched — new and old — must have a test that fails when it is broken.

- Both directions: remove the guard (too loose) and make it unconditional (too strict). Also flip
  comparisons, shift boundaries by one, drop a key part, double a written value on the writer side.
- Cover every new condition, quote and boundary, not a sample. A reviewer who tries the two mutants
  nobody tried will reject the PR.
- If the project has a mutation runner in CI, run its exact command on the groups anchored on your
  edited files, and compare the mutant count with the committed baseline. If it differs, explain why or
  fix it; update the baseline only when the change is intended and say so in the report.
- A kill that comes from a flaky test is not a kill. Rerun it; report it separately.
- No runner — mutate by hand in the scratch worktree, one mutant per run, and list each with its
  killing test.

## 5. Oracle sample (value / reconstruction code)

If the change computes or reconstructs money values, records, sizes, schedules or other derived
numbers:

- Run the feature's oracle / reference test (if the project has one) on a small sample, about
  10 seeds, before handoff. The full run belongs to final QA, not to you.
- No oracle exists and the logic depends on event order: write a brute-force all-orders check for the
  touched function. Finding the whole class at once beats one edge case per review round.
- Port exhaustion (`EADDRNOTAVAIL`, many `TIME_WAIT`): lower concurrency, rerun the dropped seeds, and
  report the exact seed list run. Silent missing seeds are a false PASS.
- If the PR has a stop rule (e.g. only a wrong number blocks; null/unknown is a documented known
  limit), classify results by it.

## 6. Claim check

For each sentence you wrote in code comments, docs, runbooks or the PR body, ask: what experiment would
prove this sentence false? Run it.

- "exactly once" → two concurrent callers, not a sequential walk.
- "bounded" / "capped" → measure the aggregate over the real loop at production scale (real counts, real time span).
- "frozen" → write rows after the freeze point, including back-filled ones, before and after the timer.
- "same as API/push" → compare both paths for every state.
- Re-read the whole touched doc, not only the diff: stale versions, verification sections, pinned
  fixtures. Do not state as fact what awaits a customer decision.

## 7. QA checklist and own-diff read

- When `{qa_checklist}` is set in `.claude/flow.json`, apply it to the changed code: one
  PASS / FAIL / N/A line per section, with evidence.
- Read your own diff line by line for: SQL clause order and `ORDER BY`, null vs 0, off-by-one
  boundaries, absolute words in docs ("always", "never", "all"), and tests that depend on wall-clock
  time (`SECONDS`, `sleep`, timing thresholds) — those flake under load; use fake clocks or events.

## 8. Flake triage

Before calling any failure pre-existing or flaky:

1. Rerun it alone, 3 times.
2. Run it in the base worktree.
3. Label it: REGRESSION (fails only on HEAD), PRE_EXISTING (fails on base too), FLAKE (intermittent on
   both). Tests that depend on timing, locks or parallelism are the usual suspects.

Never ship a flake as "unknown cause, leaning safe"; if your diff touches the area, find the cause.

## 9. Hygiene

- Kill your own finished or hung processes by PID (never `pkill` by name — other agents run too).
- Delete scratch (probe copies, logs, temp worktrees you created).
- Commit locally only. Never push, open or update a PR — the owner approves each push.
- Never commit local agent state (e.g. `.claude/agent-memory`, `.claude/flow.json` stays if the team shares it).

## 10. Handoff report

Send this to the parent agent (SendMessage). If you have no parent — you are the main session — print it
instead; do not message yourself.

```text
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Summary: <1-2 sentences>
Commit: <sha> on <branch> (local, not pushed)

Scope map: <finding id> -> <files/hunks>   (one line each)
Fail-before: <test> fails on <BASE short sha>: <assertion>   (one line each)
Gates: tsc <ok/fail>; tests <passed>/<total> (<command>)
Mutation: <group> <killed>/<total>, baseline <match | changed: why>; flaky kills: <list or none>
Oracle: <seeds run> -> OK <n> / UNKNOWN <n> / WRONG <n>; dropped seeds: <none | list rerun>
Claims checked: <claim> -> <experiment> -> <result>
QA checklist: 1 PASS, 2 N/A, ... (evidence in <report path>)
Flakes: <test> PRE_EXISTING|FLAKE (evidence)
NOT verified: <what you did not check and why>
Out of scope (not fixed): <item> — <evidence>
```

The "NOT verified" line is mandatory. An honest gap lets the reviewer aim; a hidden one becomes the
next round. Put long tables and logs in a report under `{plans_dir}/reports/` and give its path.
