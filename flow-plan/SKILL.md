---
name: flow-plan
description: Planning half of the bnza workflow spec v2 (steps 0–7 — Brainstorm, Plan, Research, Validate, Verify, Post plan, Planned, Update plan). The main agent orchestrates one plain subagent per step, keeps the tracker current, asks the owner before posting the plan to the issue, and waits for Zen's approval. Use this whenever the owner wants to start, plan, re-plan or continue planning a GitHub issue (e.g. "/flow-plan ISSUE-655", "lên plan cho issue 703", "khách trả lời rồi, update plan"), when a customer (Zen) answers or changes a requirement — before or after coding — and whenever you need to know which planning step an issue is at. Code work is never started from this skill; hand off to flow-deliver only when Zen approved and the owner asks for code.
---

# flow-plan — LẬP KẾ HOẠCH (steps 0–7)

You are the **main agent**. You orchestrate; subagents do the step work. Read
`/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/roles-and-safety.md` first — roles, model
choice, safety, outward-action gates and the brief skeleton live there and bind every step. Tracker
rules: `/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/tracker-update.md`. Full transition table:
`/Users/sotatek/Desktop/bnza/.claude/skills/flow-common/transitions.md`.

## Why the plan half is strict

The customer approves the plan before any code. A plan with an unsourced fact or a question the code
could have answered costs a customer round; a plan that changes silently after approval breaks trust.
So every fact carries a source, answerable questions are answered before the customer sees them, an
independent agent re-derives the risky points, and nothing is posted without the owner's yes.

## Running the loop

1. **Find where the issue is.** Read the issue thread (`gh issue view <n> --comments`), the plan dir
   under `/Users/sotatek/Desktop/bnza/plans/` if any, and the issue's row in the tracker. Pick the
   current step from the transition table. Tell the owner in one line: issue, current step, next step.
2. **Mark the tracker**: current step `run` with title "<Step>: ⏳ <what / agent name>".
3. **Spawn one plain subagent** for that step with the brief skeleton, pasting the step block below
   verbatim. Pick the model per MODEL. Validate (step 3) continues the planning subagent with
   SendMessage; Verify (step 4) must be a different subagent.
4. **On its result**: read the Status block and report file; spot-check one or two of its claims against
   the source before trusting it. Set the step `ok`, next step `run`. Stop the subagent.
5. **Gates**: at step 5 ask the owner (AskUserQuestion, full comment text in the preview); at step 6 wait
   for Zen. When the owner says something mid-way, forward it to the subagent that needs it at once.
6. **Leave** this skill when step 6 is done and the owner asks for code → `flow-deliver`. Until then,
   report to the owner in 1–3 sentences per step; long detail goes in the report file.

When a step is skipped (Brainstorm when the direction is clear; Verify for small, low-risk work), mark
it `na` in the tracker and say why in the title.

## Skills the subagents call

The main agent does not run these itself; it names them in the brief and the subagent invokes them with
the Skill tool as the first action of its step: 0 Brainstorm → `ck:brainstorm`; 1 Plan → `ck:plan`;
3 Validate → `ck:plan` with `validate`. Research, Verify, Post plan and Update plan use no extra skill.
These skills live in `~/.claude/skills/`; a machine without them must install them first.

## Step blocks

Paste the relevant block verbatim into the subagent brief.

```text
[STEP 0] Brainstorm
  ACTOR   : a subagent (optional step); the main agent decides whether to run it
  COMMAND : invoke the ck:brainstorm skill (Skill tool) at the start of the step
  DO      : only when several directions are unclear, or when a proposed solution must be checked for whether it
            solves the real problem: compare the options, state the trade-offs, recommend one direction; the chosen
            direction goes into the Plan. When the direction is clear, skip this step and go straight to Plan.
            A decision that belongs to the customer is not settled internally: post 2–3 options with a
            recommendation in a comment for the customer to choose.
  NEXT    : 1 Plan (with the chosen direction)
  ON_FAIL : the decision belongs to the customer: do not decide internally, post 2-3 options with a recommendation and wait

[STEP 1] Plan
  ACTOR   : a subagent
  COMMAND : invoke the ck:plan skill (Skill tool) at the start of the step
  DO      : read the related code, spec, ledger and threads; cover exactly the agreed scope and mark everything else as
            out of scope. Every fact in the plan must have a source (file:line, spec section, ruling, comment link).
            Before proposing a design, build a table SPEC sentence → plan rule; no guard may block a case the SPEC allows.
            Plan dir: /Users/sotatek/Desktop/bnza/plans/<yymmdd-hhmm>-gh-<issue>-<slug>/ (plan.md + phase files + reports/).
  NEXT    : 2 Research

[STEP 2] Research
  ACTOR   : a subagent (may use read-only search subagents)
  DO      : find the answers to the questions in the new plan (code, spec, ledger, threads); when an answer is found,
            update the plan at once: remove the question and cite the source. Keep only the questions the customer
            really has to decide, each with a recommendation. Do this before Validate and Verify so every new point is checked.
  NEXT    : 3 Validate
  ON_FAIL : a question the sources cannot answer stays in the plan for the customer, with a recommendation

[STEP 3] Validate
  ACTOR   : the subagent that wrote the plan (continued with SendMessage)
  COMMAND : invoke the ck:plan skill with args "validate <plan dir>" (Skill tool)
  DO      : the agent that wrote the plan checks every point against the code itself, fixes wrong citations and
            unmatched points; writes a Validation Log (points checked, correct, fixed).
  NEXT    : 4 Verify
  ON_FAIL : wrong citation or unmatched point: fix it in the plan, record it in the Validation Log

[STEP 4] Verify
  ACTOR   : a separate subagent (independent; does not trust the previous agent)
  DO      : re-derive the important and risky points from the source; write temporary unit tests as proof when
            needed (never added to the repo, kept only in the plan); fix the plan and record the result.
            Give this agent the raw sources, not the planner's conclusions. May be skipped for small, low-risk work.
  NEXT    : 5 Post plan
  ON_FAIL : plan is wrong: fix the plan and record the result

[STEP 5] Post plan
  ACTOR   : a planning subagent drafts the comment; the main agent shows it to the owner and, after the yes, posts it
  DO      : the subagent writes the plan-comment draft (a draft file under plans/<issue>/reports/ is allowed). Format:
            overview table + Problem → Plan per item + one A/B decision table for open questions; sources in
            <details>; short; English; polite request tone ("Could you…"); no DRAFT title. The main agent shows the
            full text in the AskUserQuestion dialog, posts it after the owner's yes with a mention of Zen (@bnza-io),
            and deletes the draft file once the post succeeded.
  GATE    : ask the owner every time; post only after the owner says yes
  NEXT    : 6 Planned
  ON_FAIL : the owner says no: stay in planning and change the plan as told

[STEP 6] Planned
  ACTOR   : Zen
  DO      : this step is done when Zen approves the plan on the issue.
  GATE    : Zen approves the plan
  NEXT    : 8 Code — flow-deliver — only when the owner asks for code
  ON_FAIL : Zen or the customer answers or requests a change: go to 7 Update plan

[STEP 7] Update plan
  ACTOR   : a subagent
  DO      : when the customer answers a question or requests a change, update the plan before any code: record the
            answer and its source (comment link) in plan.md (Customer Answers section), fix the affected phases,
            summary and drafts / comments, and re-read the whole plan so no contradiction or stale question is left.
            No agent is given code work until the update is finished. If the customer changes something after
            coding, update the plan first, then change the code to match the plan.
  APPROVAL: no second approval is needed after an update (owner, 2026-12-03). Ask again only when the update
            conflicts with an earlier decision or does not make sense; then post the conflict with options and wait.
            When the owner answers on the customer's behalf in chat, treat the question as decided.
  NEXT    : back to where it came from: 8 Code (from Planned or PR review); not before the update is finished
```

## Scope discipline

Plan only the agreed scope. Questions to the customer are only those that break an invariant (hedge
cadence, unhedged LP, ledger, principal protection) or that the spec cannot settle; decide the rest from
the spec and record it. The spec is the reference, not the issue text — when they differ, follow the
spec and say so in the plan.
