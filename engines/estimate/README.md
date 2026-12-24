# engines/estimate

Pricing, tax and profitability calculations. All money is decimal strings via `engines/numeric`.

| Operation | Purpose |
|---|---|
| `estimate.site.schedule@1` | Baseline, progress forecast and critical stages for 1–60 storeys |
| `estimate.tax.gst@1` | Add or remove GST; CGST + SGST (intra-state) or IGST (inter-state) |
| `estimate.pricing.margin@1` | Solve cost, price, profit, margin % and markup % from two known values |
| `estimate.site.member-progress@1` | Completed pieces and remaining concrete and steel by member, stage and project |
| `estimate.site.ledger@1` | Period earnings, stock, cost and cash with balances through the end date |
| `estimate.seller.profitability@1` | Calculate seller economic profit, cash settlement, margin and markup from resolved costs |
| `estimate.seller.unit-economics@1` | Profit, margin, payout, monthly totals, break-even and target prices for one product from price, GST, costs, fees and returns |
| `estimate.home.plan@1` | Early material ranges, optional user-priced costs and phase allocations |
| `estimate.marketplace.manual-profitability@1` | Estimate order profit, settlement, ROI and break-even from manually entered marketplace fee lines, slabs, taxes and scenarios |

## Home plan changelog
- CP-4 — Added home planning ranges over all storeys. Quantities retain decimal precision. Only priced materials include cost. Optional phase budgets use the final non-zero share for the rounding remainder. Always show the planning warning.

## Member progress

Pass `members` with unique memberId, optional stageId, count and total concreteM3 and steelKg
as decimal strings. Each row in `done` supplies memberId and a positive count for that entry.
Counts accept whole numbers or digit strings. Omit entries for work that has not started.

The operation returns `members`, `stages` (first-seen order), `overall` and `working`.
Each result row has integer count, done and remaining, percent to two places, and
concreteDoneM3, concreteRemainingM3, steelDoneKg and steelRemainingKg to three places.
Missing stage IDs use `unassigned`. Excess work is capped per member, with a warning
pointing to its first excess entry. An empty project shows 0.00 percent.

Each member's completed quantity uses its full-precision total and the completed fraction.
Remaining quantity is the difference from its rounded total. Stage and project quantities
sum the displayed member amounts. Percentages use the combined piece counts.

## Order checks

`estimate.site.part-guards@1` takes confirmed parts with id, kind, level, roomIds and
stepsDone (the length of the ordered LM-1 log). Results follow input order. nextStep is
null when finished. openGuards lists the checks still needed for that step.

The overhead slab belongs to the room's level as in the CP-17 prototype. Masonry needs
all covering slabs deshuttered. Plaster needs conduits and boxes fixed and pipes tested.
Floor base and tile need the pipe test. For each assigned room, unrecorded services
produce a not-recorded note. Pending services still block work. Unlocated pending work
can affect any room on the level. A room without a slab stays open
when the level has other slabs. A level with no slab recorded gets a not-recorded note.
Before starting or casting a beam or slab, all columns in its storey must be cast.
A level with no column recorded (a load-bearing house) gets a not-recorded note.
heldUpBy names the recorded parts behind each open check.
Only the calling app can record an engineer's name and reason for an override.
Prop removal cannot be overridden. Supply finishedPropRemovalLevels only for
levels whose prop removal stage is finished in the site schedule (#473).

## Changelog
- `estimate.site.schedule@1` accepts `tradePlan` (wiring stage and trade order). `estimate.site.part-guards@1` accepts `tradeChecks` and `openWetLevels` and knows outside plumbing kinds. Old inputs are unchanged.
- Site review fixes: `estimate.site.ledger@1` accepts optional `materials[].laterCredits` (money taken off a bill for returned goods) and `ignoreAbsentOvertime`. Omission keeps the old results; fixtures unchanged.
- CP-17 — added order checks for build parts (#489).
- CP-15 — added `estimate.site.member-progress@1` for drawing-linked progress (#466).
- #444 — `estimate.site.schedule@1` accepts `waitOverrides` by expanded item ID. A nonnegative integer replaces every incoming wait for that item in baseline, forecast, waiting lists and slack. Omission keeps the template waits. Hold confirmation stays with the engineer.
- CP-2 — Added site scheduling with exclusive finishes. Waiting lists include unfinished predecessors and pending waits for unstarted items. A finish alone caps the inferred start at that finish. Actual dates anchor the forecast. Delay is floored at zero.
- 0.4.0 — added `estimate.seller.unit-economics@1`: the Seller Profitability Calculator's maths in decimal strings, with closed-form break-even and target prices. Existing operations and fixtures unchanged.
- 0.3.1 — `estimate.pricing.margin@1` gains optional `extraCost`, `quantity` and `gstPercent` inputs and nullable `profitTotal` / `priceWithGst` outputs. Without them the output is unchanged; all existing fixtures pass unchanged.
- 0.3.2 — `estimate.marketplace.manual-profitability@1`: fixtures 023–024 (registered seller claiming fee GST as ITC, and not claiming it). No code change.
- 0.3.0 — added `estimate.marketplace.manual-profitability@1` (TASK-008L): manual fee lines, finite price/weight slabs, product and fee GST, TCS/TDS, outcome scenarios and closed-form break-even. Existing operations unchanged.
- 0.2.0 — added deterministic seller profitability calculations (TASK-008B).
- 0.1.0 — first two operations (TASK-001). `ESTIMATE_MARKUP_OUT_OF_RANGE` added for markups of −100 % or less.
- CP-3 — Added site ledger. Both date bounds are inclusive. Earnings use each mark’s saved wage. Worker balance and material movements cover the period, while balanceToDate and inHand include earlier rows. Unpriced overtime names and dates are joined by warning path from unpricedOvertime, never logged. Budget figures use period cost and zero budget has no percentage.
