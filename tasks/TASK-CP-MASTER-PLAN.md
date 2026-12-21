# Construction Planner: from quantity tool to complete home-building manager

Owner: Rajeev. Architecture and review: Claude. Date: 22 Dec 2026.
Builders: Codex (engines), Antigravity (UI). Read `AGENTS.md` first. This file does not override it.

## Purpose, in Rajeev's words
A person building a house, or an engineer hired to build it, uploads the drawings and instructions, gets a
step-by-step plan from foundation digging to handover, and runs the work from it: progress, material,
labour, attendance and expenses.

Two users, one project:
- **Owner (घर मालिक):** not technical, may have put life savings into the plot. Needs plain Hindi or English,
  one next step, and warnings before money or safety is lost.
- **Engineer (इंजीनियर):** needs everything in 0.2.9 (drawings, members, BBS, revisions) plus the site records.

## What exists and what was missing
0.2.9 covers drawings, four member types, concrete, rebar, BBS, revisions and backup. It has no build
plan, stage progress, materials, labour, attendance or expenses. Those are this work.

## Decisions
1. **Site data** is `project.site` (`packages/runtime/src/construction-planner/site-types.ts`, schema v3).
   Totals are always computed by an engine, never stored.
2. **AI may read drawings, the user confirms** (Rajeev, 22 Dec 2026). AI proposes values from a sheet the user chose to send;
   nothing enters the plan until the user confirms it. Manual entry always stays. See `TASK-CP-ACCESS-AND-AI.md`.
   CP-5 to CP-8 do not include this.
3. **Free saves a little, paid saves everything** (Rajeev, 22 Dec 2026). Limits are in `TASK-CP-ACCESS-AND-AI.md`. Until someone
   can buy, saving stays open for everyone. Do not build a paywall, a price, a fake lock, login or payment in CP-5 to CP-8.
4. **No invented rates.** Prices and wages are typed by the user. Quantity thumb rules are shown as ranges.
5. **The app never approves.** Stripping time, bar checks and hold points are confirmed by the user, who
   types the engineer's name.
6. `civil.construction.planner@1` and every existing fixture stay frozen.

## Order
| Step | Lane | Builder | File |
|---|---|---|---|
| CP-1 site storage (#438) | runtime | Claude | PR #439 |
| CP-2 schedule, CP-3 ledger, CP-4 home plan | engine-estimate | Codex | `TASK-CP-ENGINES.md` |
| CP-5 to CP-8 owner and engineer screens | ui | Antigravity | `TASK-CP-SCREENS.md` |
| CP-9 civil planner v2 (#385–#388) | engine-civil | Codex, after CP-4 | `TASK-CP-ENGINES.md` |
| CP-11 to CP-14 access limits, AI reader, login | mixed | not assigned | `TASK-CP-ACCESS-AND-AI.md` |
| CP-10 Hindi guide, 0.3.0 release | docs, tools | after review | — |

## Working together without collisions
- Both builders use their own git worktree outside the main checkout, branched from `origin/main`:
  `git worktree add E:\Tools\cp-codex -b <branch> origin/main` and `E:\Tools\cp-antigravity`.
  **Never touch `E:\Tools\mangotools` itself.** It has unfinished work on another branch.
- One PR per CP number. Open the issue first. Say in the PR what was run and what was not.
- Do not merge. Claude reviews the diff and the tests, then merges.
- If a contract here is wrong or unclear, comment on the PR and continue with the parts it does not affect.

## Safety wording
Allowed: "planning estimate", "check with your engineer". Never: "safe", "approved", "guaranteed", "code
compliant". Every plan and estimate screen shows: "यह योजना का अनुमान है। ढाँचे से जुड़ा हर फ़ैसला अपने साइट इंजीनियर से जाँचें।" /
"This is a planning estimate. Check every structural decision with your site engineer."

## Sources behind the template
- Prop removal default of 14 days: IS 456:2000 clause 11.3.1 gives minimum times for ordinary Portland cement:
  slab props 7 days up to 4.5 m span and 14 days above; beam props 14 days up to 6 m and 21 days above.
  A framed house has beams, so 14 is the default. Other cements, cold weather, longer beams and cantilevers
  need more. The UI must refuse fewer than 14 days here unless an engineer's name is entered.
  An amendment to this clause has been reported and was not checked against the BIS text.
- Task durations are planner's assumptions. The template gives 200 days for one storey and 220 for two with no
  delays. Published guides put real construction at 8–18 months, so the UI must call it "बिना रुकावट का सबसे तेज़ अनुमान".
- Phase budget shares (15/25/20/40) and material ranges come from published Indian homeowner guides that
  disagree with each other. They are for a first budget talk, never for ordering.
