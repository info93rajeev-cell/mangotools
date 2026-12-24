# engines/civil

Civil and quantity-survey calculations. Phase 1 starts with concrete volume. All measurements are
decimal strings via `engines/numeric`, and — unlike `engines/image` — this engine needs no exception
to the platform's engine-purity or determinism rules: every operation is plain arithmetic, fully
Node-native (`runtimes: ['worker', 'node']`), and a full member of the cross-browser determinism suite
from its first version.

| Operation | Purpose |
|---|---|
| `civil.concrete.quantity@1` | Concrete volume (m³ and ft³) for a rectangular slab, beam, column or footing, from dimensions, member count and wastage % |
| `civil.excavation.volume@1` | Excavation bank volume, optional bulking and estimated truck loads from rectangular dimensions |
| `civil.brickwork.quantity@1` | Brickwork volume method with mortar allowance, wastage and whole-brick purchasing quantity |
| `civil.plaster.quantity@1` | Plaster area and application volume with the original density/bag-size estimating model |
| `civil.tile.quantity@1` | Tile count for a rectangular floor or wall, with wastage % and an optional boxes-required calculation |
| `civil.paint.quantity@1` | Paint litres for a rectangular wall, ceiling or surface, from dimensions, opening deduction, coats, coverage per litre and wastage % |
| `civil.concrete.quantity@2` | Net geometric volume (rectangular members or circular columns), editable overage → order volume (m³/ft³/yd³), optional bags from a stated yield |
| `civil.excavation.volume@2` | Rectangular or circular bank volume shown on its own, optional editable swell → loose volume, optional truck loads from a user-supplied usable truck volume |
| `civil.brickwork.quantity@2` | Face-area brick count: net wall area (repeatable openings) ÷ ((brick length + joint) × (brick height + joint)) × skins, + wastage, rounded up |
| `civil.plaster.quantity@2` | Net area (repeatable openings) × thickness = application volume, + wastage, optional bags only from the product's own yield or coverage |
| `civil.tile.quantity@2` | Net area (dimensions or direct area, repeatable deductions) ÷ tile face area, + wastage once, rounded up; boxes by pieces or coverage |
| `civil.paint.quantity@2` | Room walls (± ceiling), a surface or a uniformly pitched rectangular roof, repeatable openings, coats, coverage in m²/L or ft²/US gal, + wastage; optional whole containers |

The `@1` operations stay registered unchanged (their golden fixtures remain truth); every tool preset now
runs the `@2` operation. Shared `@2` building blocks live in `src/lib/`: `openings.ts` (repeatable
width × height × quantity rows with an optional semantic door/window/other type), `present.ts`
(per-result-type display precision and whole-unit `ceilWhole`), `quantities.ts` (exact unit
conversions and single-division allowance ratios),
`notices.ts` (notice severities) and `units-v2.ts` (exact constants).

Error messages for every code are in `src/errors.ts`. Golden fixtures live next to each operation in
`src/operations/<operation>/fixtures/` and run through `tests/unit/engine-fixtures.test.ts`.

This engine calculates **quantities only**. It never adds cost, price, currency, material-split
(cement/sand/aggregate), reinforcement, mix-design or structural-adequacy logic — see
`tasks/TASK-006A-QUANTITY-SURVEY-CIVIL-TOOLS-PLANNER.md` for the roadmap of what is deliberately kept
out of this wave.

**Naming note versus the TASK-006A plan:** the plan's own §6 error table used operation-scoped codes
(`CIVIL_CONCRETE_...`) as a placeholder, flagged there as "to be finalized during implementation... matching
every existing engine's pattern." Every existing engine (`LOGISTICS_`, `IMAGE_`, `PDF_`, `ESTIMATE_`) uses
one engine-wide prefix rather than a per-operation one, so this engine's codes are `CIVIL_...`, matching
that established convention exactly (this engine has one operation today; a future civil operation shares
the same prefix, exactly as `logistics.cbm.compute@1` and `logistics.pallet.fit@1` already do).

**Category note:** `taxonomy/categories.yaml` already had an empty `construction` category scaffolded
since the platform's first foundation commit (TASK-001) — the TASK-006A plan did not find it and assumed
a brand-new category was needed. This wave fills that pre-existing `construction` slot (matching exactly
how the `pdf` and `media` categories were filled by their own waves) and renames its display name to
"Civil & Construction," the name the founder approved, rather than creating a second, duplicate category.

## Planner v2 (internal, independent engineer review required)

Use the existing confirmed member fields and an explicit slab `mainBarsRunAlong` (length or width).
Spacing is checked across the run on the clear perpendicular axis. Large spacing warns.
The diameter list comes from the engine's existing nominal weight table. Method A requires a
confirmed k. Method B links require a positive measured hook length. No automatic curtailment.
Existing projects stay on v1. The new result includes group keys, notes and indexed working steps.

### Member ends in v2

Beams require `hangerEnds` (straight, l-both or u-both). Use the confirmed
`topBarEndHookLengthMm` for each bent end. Columns optionally accept a `dowels` group
with confirmed count, diameterMm, lengthMm, bend (straight, l or u), and legMm.
Use zero leg for straight dowels. A dowel count is per column. Use overall outside
measurements. Site-practice L and U ends denote a 90° bend and a 180° return respectively,
using the existing project convention of 2d and 4d deductions per end.

[IS 2502:1963](https://www.cracindia.in/admin/uploads/IS-2502.pdf), Fig. 1B, Table III A,
Table V A and cl. 5.1.1 support straight bars and a single right-angle dowel with measured
outside legs and internal radius k × diameter. Table III allowances do not specify arbitrary
physical legs. Custom two-ended hangers and U dowels return CIVIL_UNSUPPORTED_METHOD_A.
Confirm the measurement basis and all details independently with the engineer.

### Optional laps in v2

Supply confirmed positive `count` and `lengthMm` per bar in `laps[group]`. Omit a group
to leave its cut unchanged. Footings use bottomMeshX and bottomMeshY, columns use main,
ties and optional dowels, beams use top, bottom and stirrups, slabs use main and distribution.
Do not combine main-bar laps with the ambiguous legacy column lap/extension field.

The BBS row's `lap` reports the physical lap length and weight over all instances separately.
`specifiedWeightChangeKg` includes the effect of rounding the complete cut (IS 2502:1963
cl. 5.1.1 for Method A). The row total already includes the lap. Do not add it again.
No splice placement, required length or structural suitability is inferred.

## Drawing marks

`civil.drawing.part-tags@1` takes positive pageWidth and pageHeight, items (text and a top-left
x, y, width, height box in page fractions) and optional gridLabels to exclude by name.
Positions are page coordinates, not building measurements. Supply one item per label.
Results are unconfirmed proposals in input order, including repeated marks. V and ST need a
kind check. Ignored entries refer to zero-based input indices. The table check looks for
aligned nearby rows with different marks and numbers to the right. Sheet numbers use a
lower-right title block heuristic. Check unusual layouts manually. No OCR or file access.
The test house samples use pdf.js 6.5.438 getTextContent on page 1, nonblank items, scale 1,
x = transform[4] / page width, y = 1 − (transform[5] + height) / page height, and fractional
width and height rounded with the positions to seven places.

`civil.drawing.grid-layout@1` uses the same page fractions as part-tags. Positions start at the first numbered or lettered label even on reversed drawings. Millimetres are decimal strings. Correct labels with corrections.lines or supply corrections.spacing by axis, from, to and distanceMm. Missing distances remain null. Check ready and issues before confirming. A common page scale is checked within 1% for text alignment only. No dimension is inferred from pixels.

`civil.building.part-boxes@1` reads a confirmed grid, accepted page boxes, member sizes and levels in whole mm strings. The first label is the origin. Footing depth is to the underside from plinth. Floor top is the column base and beam top is an absolute elevation. The slab top is one storey above the base. Column width runs along x. Supply previously placed column boxes as supports when working sheet by sheet. Crossing marks must be within 22% of the adjacent bay. Ambiguous supports, sizes or placements require review. A beam uses the clear distance between column faces and reports differences from the written length. Output boxes use the whole-number BuildBox format.

`civil.drawing.schedule@1` reads aligned Mark and schedule headings in PDF page fractions. It returns printed cells with page boxes, scope and named decimal strings. Unreadable cells stay missing and conflicting sizes require review. No drawing geometry supplies a measurement.

`civil.drawing.rooms@1` uses printed sizes and confirmed grid bays. Supply thickness, floor elevation and storey height in whole mm. Assign opening offsets from the lower grid coordinate and sill above floor. A missing or inconsistent size stays unresolved. No model length comes from page coordinates.

`civil.building.room-parts@1` takes confirmed room boxes, storey heights, wall segments and explicit choices. Result boxes are schematic markers only. Do not use them for measurement, specifications or quantities. Optional facts are typed by the user.

### `civil.drawing.dxf-entities@1`

Read ASCII DXF model space as decimal drawing coordinates. Confirm one known length even when the written dimension matches `$INSUNITS`. Save DWG and binary drawings as ASCII DXF first. Limits include 8 Mi characters, 300,000 pairs, 512 layers, 20,000 expanded entities, 80,000 points and 12 nested inserts. Layer 0 inherits the insertion layer. Unsupported shapes including bulged polylines, arrays and elliptically scaled arcs are reported for review. No drawing text is executed.

### `civil.building.dxf-plan@1`

One file per floor. First read layer suggestions. Supply the reviewed mapping, plan rectangle, known length, explicit base and heights before generating any boxes. Optional window overrides and a confirmed rectangular slab with overhang are separate inputs. Orthogonal wall faces 40–600 mm apart enclose spaces. Flood the exterior before naming rooms, report shared regions and unpaired lines, and keep the model unconfirmed. Window outlines must span the faces and door swings must have a wall-aligned endpoint. Review stair runs only on section layers. Limits per area include 800 wall lines, 120 walls and 500 labels. Unread locations in the model review are in millimetres.

## Changelog
- Room work accepts a second circuit of one kind (`n`), outside kinds, more facts and rooms without a box. Old inputs give the same parts.
- DXF — build reviewable floor geometry from mapped layers (#513).
- DXF — read bounded ASCII DXF model space (#513).
- CP-17 — Schematic room work (#511).
- CP-17 — Read architectural rooms and openings (#505).
- CP-17 — Read printed structural schedules for review (#505).
- CP-17 — Place accepted structural marks on a checked grid (#498).
- CP-17 — Read written grid spacing from plan text (#498).
- CP-17 — Suggest part marks from CAD PDF text and flag schedule rows (#489).
- CP-9c — added explicit per-group laps and their length, weight and rounding impact.
- CP-9b — added measured hanger ends and a separate optional column dowel group.
- CP-9a — added `civil.construction.planner@2` validation and slab direction without changing v1.
- Construction Planner provenance (#431, civil package 0.1.1) records the package version and a
  SHA-256 fingerprint of calculation-reference source files on successful worker results.
  The reference fingerprint is checked by the provenance test. Quantity outputs are unchanged.
- 0.12.2 — `civil.tile.quantity@2` accepts optional `decimalPlaces` metadata (`2`, `3` or `4`)
  for wastage input scale and decimal result presentation. Exact tile, area, wastage and box
  calculations are unchanged; whole tile/box counts and legacy formatting without the metadata are preserved.
- 0.12.1 — `civil.plaster.quantity@2` accepts optional `decimalPlaces` metadata (`2`, `3` or `4`)
  for wastage input scale and decimal result presentation. Exact area, volume, wastage and bag
  calculations are unchanged; whole bag counts and legacy formatting without the metadata are preserved.
- 0.12.0 — `civil.paint.quantity@2` adds a rectangular Roof mode using
  `length × width ÷ cos(pitch) × quantity`, with a validated 0°–89° pitch. It also accepts optional
  `decimalPlaces` metadata (`2`, `3` or `4`) for wastage input scale and decimal result presentation.
  Existing Room walls and Single surface formulas and legacy formatting remain unchanged when the
  metadata is absent.
- 0.11.0 — `civil.excavation.volume@2` adds Circular pit / shaft geometry using
  `π × (diameter² ÷ 4) × depth × quantity`. Existing rectangular pit, trench and footing inputs retain
  their original formula and outputs; swell, truck loads and decimal presentation share the same exact
  downstream calculation path.
- 0.10.0 — `civil.excavation.volume@2` accepts optional `decimalPlaces` metadata (`2`, `3` or `4`)
  from the Excavation preset. It controls the swell percentage's accepted input scale and decimal
  volume presentation only; exact bank/loose-volume arithmetic and whole truck-load calculation are
  unchanged. Omitting the field keeps the historical engine validation and presentation contract.
- 0.9.0 — `civil.concrete.quantity@2` accepts optional `decimalPlaces` metadata (`2`, `3` or `4`)
  from the Concrete preset. It controls the overage percentage's accepted input scale and decimal
  quantity presentation only; exact arithmetic and formulas are unchanged. Omitting the field keeps
  the historical engine validation and per-result presentation contract.
- 0.8.0 — Civil `@2` opening rows accept and preserve an optional semantic `type` of `door`,
  `window` or `other`. Untyped historical rows remain valid and generic. The metadata does not alter
  the existing width × height × quantity deduction, and no `@1` contract changes.
- 0.7.0 — `@2` of all six operations (civil reconciliation pass). Purchase quantities (bricks, tiles,
  bags, boxes, containers, truck loads) are whole numbers rounded up from one exact division, so an
  exactly whole quantity is never pushed up by intermediate rounding. Results use result-type precision
  (areas 2 dp, m³ 3 dp, ft³/yd³/litres/gallons 2 dp, calculated counts 2 dp) instead of one global
  `params.decimals`; `@2` operations take no display params. Imperial outputs use exact divisions by
  0.09290304 m²/ft², 0.028316846592 m³/ft³ and 0.764554857984 m³/yd³ instead of the rounded
  multipliers used in `@1`. Measurements accept up to 12 decimal places so UI unit conversions stay
  exact enough. Every notice carries a `severity` detail: `assumption` (editable estimating/product
  assumptions that shaped the result), `info` (the standing estimation-aid wording, still on every
  result) or none (a real warning). Brickwork switches from the volume method (which added the joint to
  the wall-thickness direction too and over-counted single-skin walls) to the face-area method with an
  explicit number of skins. Tile applies wastage once to the unrounded base count instead of rounding
  twice. Plaster never assumes a density or bag size. No new dependencies.
- 0.6.0 — `civil.paint.quantity@1` added (TASK-006G). Unlike every other operation in this engine,
  area/coverage/litres math stays entirely in the selected input unit's own squared form rather than
  normalizing to metres first, because coverage per litre is only meaningful in the unit it was entered
  in (a metric-only conversion would silently corrupt a feet-based coverage figure). The metre
  conversion table is kept solely for the soft unrealistic-dimension sanity check. Paint litres are
  displayed rounded to 2 decimal places, half-up — chosen over an upward-rounding scheme because paint,
  unlike whole tiles or boxes, is typically purchasable and measurable in fractional litre amounts.
- 0.5.0 — `civil.tile.quantity@1` added (TASK-006F). Base tile count is the surface-to-tile area
  ratio rounded up; total tiles is that already-rounded base count × (1 + wastage%), rounded up again
  — the platform's documented choice between the two possible rounding orders, picked so every number
  in the result is one a user could recompute by hand from the number before it. Tiles per box is
  genuinely optional: left blank, the boxes-required output is simply absent rather than defaulted.
- 0.1.0 — first operation, `civil.concrete.quantity@1` (TASK-006B).
