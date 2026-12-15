# /cap:create — open a new issue (GitHub or local)

Turns the owner's description into an issue — on GitHub in `{repo}`, or a `LOCAL-<n>` item when the owner
chooses not to use GitHub — adds its tracker row, then offers to plan it.
Load `.claude/cap.json` first (see `{plugin_root}/references/core.md`); the SAFETY and OUTWARD rules of `roles-and-safety.md` apply.

## Steps

1. **Understand the request.** Read what the owner wrote and, when it names code, a screen or an existing
   issue / PR, look at it (read-only) so the issue states facts, not guesses. Search open issues
   (`gh issue list -R {repo} --search "<keywords>" --state open`) and say so if one already covers it.
2. **Ask only what is missing.** If the goal or the done criteria cannot be inferred, ask the owner in one
   AskUserQuestion dialog (at most 3 questions). Do not ask what the code or the thread already answers.
3. **Draft the issue** in `{lang_approver}`:

   ```markdown
   ## Problem
   <what is wrong or missing, who is affected; facts with sources (file:line, link)>

   ## Expected
   <the behaviour wanted when this is done>

   ## Acceptance criteria
   - [ ] <checkable criterion>
   - [ ] <checkable criterion>

   ## Out of scope
   <what this issue does not cover, if anything>
   ```

   Title: short and specific, no issue number. Labels / assignee: only ones that already exist in the repo
   and that the owner asked for.
4. **Gate.** Show the full title and body in an AskUserQuestion dialog (preview) with the options: Create on
   GitHub · Keep local (no GitHub issue) · Edit. Create nothing until the owner chooses; apply the owner's
   edits and show it again if they change it.
5. **Create** (main agent only):
   - Create on GitHub: `gh issue create -R {repo} --title "<title>" --body-file <draft>`; delete the draft
     file afterwards. Do not mention {approver} here — the plan post does that.
   - Keep local: the item gets id `LOCAL-<n>` (next number not used in the tracker); save the issue text as
     `{plans_dir}/<yymmdd-hhmm>-local-<n>-<slug>/issue.md`. No plan is posted for it later; delivery still opens
     a PR on GitHub (without a linked issue); `/cap:status` skips it.
6. **Tracker**: add the issue row (id `ISSUE-<n>` or `LOCAL-<n>`) as `tracker-update.md` says (new issue row), all 13 cells `wait`, status
   "No PR yet", next step "Plan".
7. **Offer the plan**: ask the owner (AskUserQuestion) whether to start `/cap:plan ISSUE-<n>` (or `LOCAL-<n>`) now. Yes →
   go to `plan-steps.md`; no → stop and report the issue link in one line.
