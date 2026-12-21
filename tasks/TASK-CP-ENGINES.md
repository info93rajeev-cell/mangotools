# CP-2, CP-3, CP-4, CP-9: engines (Codex)

Read `AGENTS.md`, `engines/estimate/AGENTS.md` and `TASK-CP-MASTER-PLAN.md`. Copy the layout of
`engines/estimate/src/operations/seller-unit-economics`. Decimal strings through `@mangotools/engine-numeric`.
No Date, no floats for money. Keep exact values and round each output once, half up. Typed errors with the exact
input path. Add tests, export from `engines/estimate/src/index.ts`, and register the way existing operations are.
One PR each, in this order.

## CP-2 `estimate.site.schedule@1`
Convert `docs/construction-planner/site-stage-template.yaml` into a typed constant in the engine holding ids, phase,
each, days, after and hold. Hindi/English text and checks are UI strings and stay out of the engine. Add a test that
the constant matches the YAML.

Input: `{ storeys: 1..60, overrides?: {[id]: days}, actuals?: {[id]: { startDay?, finishDay? }}, today?: day }`.
Days are integer offsets from the project start. Item id: `design`, or `columns@0` for floor stages.
A finish is exclusive: start 0 with 21 days finishes at 21.
Start = the largest (predecessor finish + wait), or 0.

Output: `{ items: [{ id, templateId, floor?, phase, hold, baselineStart, baselineFinish, forecastStart,
forecastFinish, waitingFor: [ids], critical }], baselineTotalDays, forecastTotalDays, delayDays }`.
- Baseline uses durations and overrides only.
- Forecast uses an actual finish where given. A started stage finishes at the later of start + days and `today`.
  A stage not started cannot start before `today`.
- `critical` = zero slack in the forecast.
- Unknown override/actual ids, negative or fractional days, and finish before start are errors.

Expected baseline (computed independently from the YAML):
- 1 storey: 26 items, 200 days. `slab-concrete@0` 106–107, `prop-removal@0` 121–122, `outside-paint` 172–179,
  `final-handover` 195–200.
- 2 storeys: 38 items, 220 days. `columns@1` 110–115, `prop-removal@1` 141–142, `outside-plaster` 161–171,
  `fittings@1` 211–215, `final-handover` 215–220.
- 3 storeys: 50 items, 240 days.

## CP-3 `estimate.site.ledger@1`
Input mirrors `SiteManagement`: workers, attendance (flat list of `{date, workerId, …mark}`), workerPayments,
materials, expenses, optional `totalBudget`, optional inclusive `from`/`to`. ISO dates compare as text.
Do not import runtime types.

Rules
- Day wage: present = dailyWage, half = half of it, absent = 0. Overtime = hours × overtimeRatePerHour. Hours without a
  rate add nothing and return a warning naming the worker and date. Never assume double rate.
- Worker balance = earned − paid (wages and advances). Negative means advance outstanding.
- Material is grouped by material + unit. In hand = received − used − returned − wasted. Below zero returns a warning.
- Total cost = labour earned + material received amounts + expenses. Worker payments are cash, **not** a second cost.
- Missing `paidAmount` means unpaid. Paid more than the bill is an error. A received material without an amount is
  counted as 0 with a warning.
- Payable = total cost − cash paid. Budget: remaining and percent used (2 decimals); over budget is allowed, with a warning.
- With `from`/`to`, costs and attendance cover the period; also return worker balance and stock to date.

Worked example (new fixture)
- Ram, 900/day: present, half, present with 2 overtime hours at 150. Earned 900 + 450 + 1200 = **2550.00**.
  Paid 1000 wage + 2000 advance, so balance **−450.00**.
- Sita, 600/day: present, absent. Earned **600.00**, paid 0, balance **600.00**.
- Cement: received 50 bags for 20400.50, paid 10000; used 18, wasted 1. In hand **31**.
- Expense: equipment 3500, paid in full.
- Labour 3150.00, material 20400.50, expense 3500.00, **total 27050.50**. Cash paid 3000 + 10000 + 3500 = **16500.00**.
  Payable **10550.50**. Budget 100000: remaining **72949.50**, used **27.05%**.

## CP-4 `estimate.home.plan@1`
Input `{ builtUpAreaSqFtPerFloor, storeys, totalBudget?, rates?: {[material]: price per unit} }`. Total area = area × storeys.
Low/high per sq ft of total area:

| Material | Unit | Low | High |
|---|---|---:|---:|
| cement | 50 kg bag | 0.35 | 0.50 |
| steel | kg | 3.0 | 4.5 |
| sand | cft | 1.2 | 2.2 |
| aggregate | cft | 1.2 | 2.0 |
| bricks | nos | 5 | 10 |

Output: ranges, cost range only for materials with a user rate, and the budget split by phase shares from the YAML
(the last non-zero phase takes the rounding remainder so the sum is exact). Always return the warning
"first budget talk only; not an order quantity".
Example: 1,000 sq ft × 2 storeys gives cement 700–1000 bags and steel 6000–9000 kg. Budget 5000000 splits
foundation 750000, structure 1250000, walls 1000000, finishing 2000000.

## CP-9 `civil.construction.planner@2` (after CP-4 is merged)
Lane: engine-civil. Version 1 and all its fixtures stay untouched. Version 2 is one new operation that adds:
- **#386** Reject bad diameter, count, cover ≥ half the dimension, spacing ≤ 0, non-positive dimensions and missing method
  factors, with typed paths. Spacing larger than the clear dimension is a warning.
- **#387** `mainBarsRunAlong: 'length' | 'width'` is required on slabs. Version 1 behaves as `width`.
- **#426** Hanger ends: `straight | l-both | u-both`, with an explicit leg length for bent ends.
- **#427** Optional lap count and lap length per bar group, both explicit. Add to cutting length and weight, and show separately.
- **#428** Optional explicit dowel group on columns: count, diameter, length, bend and leg.
- **#429** Always return the note "Curtailed bars are not modelled; enter them as separate bar groups."

#385 (source sheet) is runtime and UI work, not engine.
For Method A bends with legs, use only formulas you can read in IS 2502:1963 and cite by table. If you cannot read
the table, return a typed "unsupported for Method A" error for that shape and say so in the PR. Do not recall it from memory.
These are software decisions by Claude under Rajeev's delegation. They are not a licensed engineer's approval, so version
2 stays behind the "independent engineer review required" notice.
