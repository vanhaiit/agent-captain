# /cap:plan — PLANNING (steps 0–7)

You are the **main agent**. You orchestrate; subagents do the step work. Load `.claude/cap.json`
(see `{plugin_root}/references/core.md`) and read `{plugin_root}/references/roles-and-safety.md` first — roles, model choice,
safety, outward-action gates and the brief skeleton live there and bind every step. Tracker rules:
`{plugin_root}/references/tracker-update.md`. Full transition table: `{plugin_root}/references/transitions.md`.

## Why the plan half is strict

The approver approves the plan before any code. A plan with an unsourced fact or a question the code
could have answered costs an approver round; a plan that changes silently after approval breaks trust.
So every fact carries a source, answerable questions are answered before the approver sees them, an
independent agent re-derives the risky points, the owner reads a summary before saying yes, and nothing
is posted without the owner's yes.

## Running the loop

1. **Find where the issue is.** Read the issue thread (`gh issue view <n> --comments`; for a `LOCAL-<n>` item,
   its `issue.md` in the plan dir), the plan dir
   under `{plans_dir}/` if any, and the issue's row in the tracker. Pick the
   current step from the transition table. Tell the owner in one line: issue, current step, next step.
2. **Mark the tracker**: current step `run` with title "<Step>: ⏳ <what / agent name>".
3. **Spawn one plain subagent** for that step with the brief skeleton, pasting the step block below
   verbatim. Pick the model per MODEL. Validate (step 3) continues the planning subagent with
   SendMessage; Verify (step 4) must be a different subagent.
4. **On its result**: read the Status block and report file; spot-check one or two of its claims against
   the source before trusting it. Set the step `ok`, next step `run`. Stop the subagent.
5. **Gates**: step 5 ends with the summary and a plain question ("start coding now?"), no approval dialog;
   posting the plan on the issue is asked in a dialog with the full comment text in the preview. At step 6
   wait for {approver} when one approves on GitHub. When the owner says something mid-way, forward it to the subagent that needs it at once.
6. **Leave** this skill when step 6 is done and the owner says yes to coding (or asks for code) →
   `/cap:deliver`. With
   `autoDeliver: true`, go to `/cap:deliver` as soon as you see the approval (the owner's yes at step 5 when
   approver.self or a LOCAL item, or the approval read from the issue by `/cap:plan` / `/cap:status`); tell the owner in
   one line that delivery started. Nothing runs in the background to watch for it. Until then,
   report to the owner in 1–3 sentences per step; long detail goes in the report file.

Only two steps may be skipped: Brainstorm when the direction is clear, and Verify for small, low-risk work.
Research and Validate always run, however small the change; "tiny change" or "no open questions" is not a
reason to skip them. Mark a skipped step `na` in the tracker and say why in the title.

## Slots and engines

Steps 0 (slot `clarify`), 1 and 7 (slot `plan`) run the engine chosen in `.claude/cap.json` `engines`
(default `builtin`); see `{plugin_root}/references/slot-contracts.md`. Step 3 Validate may still invoke
`ck:plan` with `validate` when installed. Research, Verify, Review plan and Planned are core steps with no engine.

## Step blocks

Paste the relevant block verbatim into the subagent brief.

```text
[STEP 0] Brainstorm
  ACTOR   : a subagent (optional step); the main agent decides whether to run it
  ENGINE  : slot `clarify` — run the engine set in `.claude/cap.json` `engines.clarify` (default `builtin`) as
            `{plugin_root}/references/slot-contracts.md` says; with `builtin`, paste `{plugin_root}/engines/clarify/builtin.md`;
            with a skill, paste `{plugin_root}/engines/clarify/adapter.md`.
  NEXT    : 1 Plan (with the chosen direction)
  ON_FAIL : the decision belongs to the approver: do not decide internally, post 2-3 options with a recommendation and wait

[STEP 1] Plan
  ACTOR   : a subagent
  ENGINE  : slot `plan` — run the engine set in `.claude/cap.json` `engines.plan` (default `builtin`) as
            `{plugin_root}/references/slot-contracts.md` says; with `builtin`, paste `{plugin_root}/engines/plan/builtin.md`;
            with a skill, paste `{plugin_root}/engines/plan/adapter.md`.
  NEXT    : 2 Research

[STEP 2] Research
  ACTOR   : a subagent (may use read-only search subagents); never skipped
  DO      : find the answers to the questions in the new plan (code, spec, data, threads); when an answer is found,
            update the plan at once: remove the question and cite the source. Keep only the questions the approver
            really has to decide, each with a recommendation. Do this before Validate and Verify so every new point is checked.
  NEXT    : 3 Validate
  ON_FAIL : a question the sources cannot answer stays in the plan for the approver, with a recommendation

[STEP 3] Validate
  ACTOR   : the subagent that wrote the plan (continued with SendMessage); never skipped
  COMMAND : invoke the ck:plan skill with args "validate <plan dir>" (Skill tool), if installed
  DO      : the agent that wrote the plan checks every point against the code itself, fixes wrong citations and
            unmatched points; writes a Validation Log (points checked, correct, fixed).
  NEXT    : 4 Verify
  ON_FAIL : wrong citation or unmatched point: fix it in the plan, record it in the Validation Log

[STEP 4] Verify
  ACTOR   : a separate subagent (independent; does not trust the previous agent)
  DO      : re-derive the important and risky points from the source; write temporary unit tests as proof when
            needed (never added to the repo, kept only in the plan); fix the plan and record the result.
            Give this agent the raw sources, not the planner's conclusions. May be skipped for small, low-risk work.
  NEXT    : 5 Review plan
  ON_FAIL : plan is wrong: fix the plan and record the result

[STEP 5] Review plan
  ACTOR   : the main agent (a planning subagent drafts the issue comment when one is posted)
  DO      : do not open plan.md for the owner (no `open` / `xdg-open` / `start`); finish every other tool call, then
            end the reply with a short summary (goal, phases, risks, open questions) and the plan.md path, and one plain
            question in {lang_chat} — no approval dialog:
            - approver.self, or a LOCAL item: "The plan is ready. Shall I start coding now?" (autoDeliver true:
              "Reply ok to approve; coding starts right away.")
            - an approver on GitHub: "Post the plan on the issue for {approver}?" — posting is an outward action, so
              it is asked in the AskUserQuestion dialog with the full comment text in the preview.
            Posting (approver on GitHub only): the subagent writes the plan-comment draft (a draft file under
            plans/<issue>/reports/ is allowed). Format: overview table + Problem → Plan per item + one A/B decision
            table for open questions; sources in <details>; short; in {lang_approver}; polite, factual tone; no DRAFT
            title. This is the default format: when `{comment_style}` is set, follow that file instead. Post after the
            owner's yes with a mention of {approver} (@{approver_handle}); delete the draft file once the post succeeded.
  GATE    : nothing is approved or posted until the owner answers; no answer = wait
  NEXT    : owner says yes / ok / code → 6 Planned done → 8 Code (`/cap:deliver`) · owner approves but says later →
            6 Planned done, stop until the owner asks for code · plan posted → 6 Planned (wait for {approver})
  ON_FAIL : the owner asks for changes → 1 Plan with the changes, then 2 Research → 3 Validate → 4 Verify → 5 Review
            plan again

[STEP 6] Planned
  ACTOR   : {approver}
  DO      : approver.self, or a LOCAL item: done by the owner's yes at step 5. Otherwise done when {approver} approves
            the plan on the issue: when `/cap:plan` or `/cap:status` reads that approval, the reply says so and asks
            "{approver} approved the plan. Shall I start coding now?" (autoDeliver true: say coding started, in one line).
  GATE    : the plan is approved (owner's yes at step 5, or {approver} on the issue)
  NEXT    : 8 Code — `/cap:deliver` — when the owner says yes, or at once when autoDeliver is true
  ON_FAIL : {approver} answers or requests a change (or the owner answers on their behalf): go to 7 Update plan

[STEP 7] Update plan
  ACTOR   : a subagent
  ENGINE  : slot `plan` — run the engine set in `.claude/cap.json` `engines.plan` (default `builtin`) as
            `{plugin_root}/references/slot-contracts.md` says; with `builtin`, paste the step 7 part of `{plugin_root}/engines/plan/builtin.md`;
            with a skill, paste `{plugin_root}/engines/plan/adapter.md`.
  APPROVAL: no second approval is needed after an update (owner rule). Ask again only when the update
            conflicts with an earlier decision or does not make sense; then post the conflict with options and wait.
            When the owner answers on the approver's behalf in chat, treat the question as decided.
  REPORT  : end the reply with a short summary of what changed and the plan.md path, then "Shall I start coding
            now?" (autoDeliver true: coding starts right away; say so in one line)
  NEXT    : back to where it came from: 8 Code (from Planned or PR review) after the owner's yes or with autoDeliver;
            not before the update is finished
```

## Scope discipline

Plan only the agreed scope. Questions to the approver are only those that break a product invariant (money,
data integrity, security, anything the spec calls a hard rule) or that the spec cannot settle; decide the rest from
the spec and record it. When the project has a spec, it is the reference, not the issue text — when they
differ, follow the spec and say so in the plan.
