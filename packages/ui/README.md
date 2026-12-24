## Construction Planner #513, DXF review

Upload one ASCII DXF per floor. Select the plan area, confirm scale and vertical sizes, check the room and opening review and save to 3D. Window overrides are available after the first review. A different floor layout cannot overwrite recorded work. Sample rooms have separate Hindi labels. Older combined labels are recognised only for exact sample IDs and names.

# @mangotools/ui

Shared UI primitives, discovery/layout components and tool archetypes. UI reaches operations
through runtime; UI code and tests do not import engines directly.

## Construction Planner change #505
Read a structural schedule in Drawings. Check printed cells, enter the missing site notes and select slab directions. For repeated floors enter the total number of copies for the chosen marks. For a matching “this floor” row, add the floor to the existing count. Changed details default to a separate part. Replacing the count is explicit. Check the short direction, source revision and before/after concrete and steel totals before saving. Replacement uses the reviewed inputs, including any floor multiplier, without carrying forward extra bends or laps. Only values taken directly from the PDF are tagged as PDF suggestions.

## Construction Planner change #498

Accept the structural marks on the PDF and save members with matching marks. Select the sheet level, open Place in 3D and read the written grid. Enter missing distances and heights in whole millimetres relative to plinth. Place footings and columns on their respective levels before reviewing beam and slab sheets with the same grid origin. Review clear span differences before saving. Only the confirmed positions are replaced. Unplaced parts, history and schedules are unchanged.

## Construction Planner change #475

New calculations use planner v2. Pick the slab direction and beam end condition from the drawing. Stored v1 results remain visible until a new revision is saved. Copying a member requires a new mark or explicit duplicate confirmation. Laps are entered per bar group. Method A records the drawing angle separately from the fixed rectangular link allowance. A question mark on a sketch means the engineer must supply that dimension before bending. Print and CSV include member details, linked sheet revisions and saved questions.

## Manual-profitability fee adapter core

`src/toolkit/amazonManualProfitabilityInput.ts` exports
`amazonManualProfitabilityInput(preset, values): Result<ToolRequest>` using the existing
resolved-preset and readonly runtime form-value types. It reuses `buildRequest` for scalar
inputs, params and missing fields, then creates new fee/weight objects. No shared result
or form object is modified. Money/rates/weights remain strings; no calculations or conversions.

Only the five contract-selected fee groups are composed, in referral/closing/weight-handling/
pick-pack/other-service order. Off groups and inactive fields are omitted. GST treatment and
scenario applicability are explicit; there are no numeric marketplace defaults.

Empty required controls, unselected enums, empty active slab lists and no selected scenarios
produce `missing[]` (no scenarios points to the group's `ApplySale` field). Unsupported enums,
invalid flag types, malformed JSON/non-object rows, wrong cell types and incomplete row cells
produce `INVALID_INPUT` with a form-field/row path and no financial values in details.
Strict row decoding is local: the shared codec's fallback/defaulting would conceal invalid
input. Unknown row keys are stripped; no rows are dropped/truncated. Bounds, numeric limits,
precision, overlap and fee calculation remain engine-owned.

Seller costs, TCS/TDS, settlement deductions/credits and the five controlled adjustments
are also shaped from explicit form values. Blank amounts are omitted; explicit zero is
preserved. Withholding bases and adjustment effects/applicability are never inferred.
Ordinary items keep sale/return/RTO/cancellation order; adjustments exclude sale and keep
return/RTO/cancellation order. Empty required controls use `missing[]`; unsupported controls
use `INVALID_INPUT`. Financial validation and unsigned amount rules remain engine-owned.

ToolIsland supplies this adapter to the existing runtime `prepareRequest` hook only for
exact preset id `estimate/amazon.manual-profitability`. Other ids, including those using
the same operation, retain generic preparation. That exact id also selects a bounded result
view: profit is primary, estimated settlement prominent, ratios/break-even compact, and
the fee table and supporting totals closed initially. Values come only from engine output;
null metrics show unavailable/indeterminate text and break-even reasons use engine warnings.
The 20-row fee table uses responsive two-column rows with native table headers. Real-operation/
browser integration remains PR 6C evidence. No production preset, tool or page is added here.

## Changelog

- Construction Planner shows saved engine and reference data versions in the print report and
  revision history and appends both versions to each BBS CSV data row. Legacy calculations keep
  their unrecorded status, and empty revisions show that no calculation has been saved.

- Logistics studios (CBM, Volumetric Weight, Pallet Loading, Container Loading): in single-column
  layouts (phone and tablet) the visualization / reference-image panel now comes first, above the
  input cards. Results and actions stay below the inputs. CSS `order` only; desktop unchanged.
- Visual v2 rolled out to the other data studios (Base64, URL, CSV→JSON, JSON→CSV, Timestamp):
  - Line icons replace the entity emoji in card titles, option cards and buttons.
  - Chips are real pills; Encode/Decode is a segmented control (`aria-pressed`).
  - Summary tiles are white cards with a coloured top accent and bold figures.
  - The side column is wide enough that figures no longer clip.
- JSON Formatter look & feel:
  - Reference sizes, weight and depth are restored instead of squeezing the studio into the window: roomy tree rows with bold pills, strings and booleans in soft pills, a yellow root icon, 30px coloured summary icons and 20px figures, roomier data types with thicker bars, heavier icon strokes and deeper card shadows.
  - Search steps with ‹ ›. Wide screens scale by width only (the page may scroll).
- Phone landscape: the sticky site header slides away while scrolling down and returns on scroll up (`SiteHeader.astro`). It stays while its menu or search is in use. Civil result tiles use two columns from 701 to 1000px so numbers no longer break mid-digit.
- Full screen mode for every tool: `FullscreenToggle.astro` sits next to Guide in `ToolHeader`. It puts the tool page (`[data-fullscreen-root]`) into browser full screen, so the mobile browser bars disappear in landscape. It stays hidden where the Fullscreen API is unavailable (e.g. iPhone Safari). Touch tap targets for Guide and Full screen are 44px. Guard: `tests/e2e/fullscreen.spec.ts`.
- Data studios, reference layout:
  - The info sections (Disclaimer, How to use, Method, FAQ, Related tools…) open from pills in the action row (`DataStudioInfoPills.tsx`). The page's strip below only shows the open section.
  - Work-area heights follow content (the old 480px floor is removed); the summary column, tree rows and code lines are tightened.
  - Wide screens scale up only as far as the studio still fits the screen height.
- JSON Formatter:
  - Search works. Keys and values are highlighted in the tree, collapsed nodes open when they hold a hit, ↑/↓ and Enter / Shift+Enter step through hits, the count shows "n of m" and an invalid regex is reported (`jsonSearch.ts`, unit and e2e tests).
  - Input and output now share the width equally, and the summary column gets about 42% of the output.
  - Above about 1585px the working area scales up in proportion (max 1.3×) so it fills wide screens like the reference.
- Full-width tool pages and density pass:
  - Tool pages span the whole screen on every laptop size (`PageContainer` tool width has no cap; studio max-widths removed in tax, business, jpg-to-pdf, pallet, volumetric and civil).
  - JSON studio is tuned to the reference at about 1536px: page actions share the title line, controls are smaller but heavier, tree values are plain, tabs are separate buttons, data-type percentages sit above thicker bars, validation figures are bold and option cards follow reference proportions.
- Design tokens v2 (light theme):
  - The palette moves from warm stone to cool navy/slate: page `#f4f7fb`, ink `#0b1736`, muted `#475569`, border `#dbe4f0`. New `--color-primary` and `--shadow-card` tokens; success and accent text are darkened for ≥4.5:1 on the tinted page.
  - JSON editor: syntax colours via an escaped overlay (`jsonSyntaxHighlight.ts`, unit-tested). The existing "Highlight syntax" option now actually works.
  - Arrays start collapsed. The editor and tree share one compact height. Cards have shadows on the tinted page.
- Visual upgrade v2, piloted on JSON Formatter (Rajeev's reference):
  - Lucide line icons replace emoji in the JSON studio, the shared data-studio action bar and the shared How to use / Method / FAQ / Related strip.
  - Tool H1 is 40px/800 and card titles 18px/750; buttons are 38–44px with icon and text.
  - The active output tab is a solid blue pill, and tree keys are colour-coded pills by value type.
  - Structure summary and data types use coloured icons.
  - New icons are registered in `icons/icons.ts` (lucide-static is already a dependency).
- Layout integrity pass (PR #233 review):
  - Data studio option cards no longer use a percentage `min-height`. On phones it made each card as tall as all four together and pushed them over the footer.
  - The PDF studio grows with its content instead of a fixed viewport height. This stops PDF to Word's last card being clipped and the PDF Split options card being covered.
  - Studio title blocks no longer repeat the page H1 and summary, so each tool page has one `<h1>`.
  - The PDF drop zone wraps on phones so "Choose PDF" stays visible.
  - Shared bottom-strip labels wrap at 740px landscape.
  - Photo Size Reducer stretches its panels on phones and starts empty.
  - New guard: `tests/e2e/tool-layout-integrity.spec.ts`.
- Universal Tax: rate-finder titles wrap instead of forcing one line. The nowrap title had no
  `min-width: 0`, so its min-content width stretched the page to 412px on 320–375px phones and
  pushed fixed-position toasts off-screen. New e2e guard: `tests/e2e/gst-mobile-overflow.spec.ts`.

- #198: add bounded result tables for the two merged Survey operations using ScrollableItemTable.
  Callers provide `survey.section.*` / `survey.column.*` strings and existing engine check labels.
  Quantities use three-place display, with exact raw values retained in cell titles; opaque labels,
  unavailable values and tiny nonzero closure remain distinct. Existing WorkingSteps stays separate.
  Test-only browser interception exercises actual public Survey exports, not a shipped tool/route.
  Archetype-C activation, request/error focus and publication are a separate bounded follow-up.

- #195: add bounded, unactivated Survey form bindings for existing Rise & Fall and raw Traverse.
  Preserve decimal strings, binary64 geometry, blank row indices and opaque labels; samples reuse
  existing UI-only state handling. No engine imports or arithmetic in UI. Workbench rendering,
  archetype C activation and tool publication are separate prerequisites, not shipped here.

- File tools now honor the existing `ui.collapseNotices: true` opt-in using the shared,
  closed Important notes disclosure. Notices are preserved; errors and default/false tools
  keep their existing visible alert behavior (#189).

- File tools enforce existing preset required-number rules before worker dispatch. A missing
  active numeric field returns `INVALID_INPUT` with its field path; optional blanks and explicit
  zero/false remain unchanged. Existing engine-specific text validation/messages are retained (#189).

- Shared header: below 360 px, place the full wordmark above navigation/actions and
  anchor the Tools dropdown within the viewport. Existing controls, focus space and
  wider layouts are retained without horizontal overflow clipping.
- TASK-008L saved-preset hydration: render an empty, storage-free initial list on server
  and client, then refresh through the existing preset store after mount so persisted
  options enable the native selector. Storage, load and reset semantics are unchanged.
- TASK-008L production prerequisites: exact-preset configuration notices near Amazon results;
  canonical errors resolve through emitted fee/adjustment ids to existing form/row controls,
  reopening only the owning disclosure and focusing correction without changing financial values.
- TASK-008L collapse fix: configured financial values survive section collapse/expand;
  the adapter projects only the five disclosure switches open for request building,
  without changing form state, financial defaults or generic runtime visibility rules.
- TASK-008L PR 6A2c: added bounded profit/settlement/metrics, nullable warning reasons,
  fee table and detailed breakdown; existing working disclosure reused, other presets unchanged.
- TASK-008L PR 6A2b2: added exact-id ToolIsland activation through the existing runtime
  preparation hook and focused wiring/lifecycle tests; no result presentation or public tool.
- TASK-008L PR 6A2b1: added seller costs, withholding, settlement and scenario-adjustment
  shaping with pure tests and an advanced fixture; no activation or result presentation.
- TASK-008L PR 6A2a: added pure fee/slab/resolved-weight adapter core and focused tests.
  Phase-1 private packages use documentation records; changesets are not configured.

## CBM shipment workspace (#212)

The lazy `logistics/cbm-shipment` UI supports ordered package rows, exact shipment/cost worker calls,
optional weight coverage, dimensional views, composition and current-only copy/print. It remains
inactive until tools issue #213 binds that preset. The legacy `logistics/cbm` renderer is unchanged.
Descriptions stay in browser memory and are stripped from numeric worker payloads. Shipment and cost
revisions reject late responses, including after disabling cost or disposing the controller.
No import, placement, persistence or new dependency. Support content remains in the page's existing
full-width collapsed area.

## CBM founder reference composition (#219)

The approved founder image is the visual contract for the active CBM workbench, and the approved
Container Loading screenshot is its sibling-family reference. Import Excel / CSV, Download Template
and "Try sample" are not in the approved design and are not rendered; the worksheet opens with the
preset sample already filled in. The frozen controller and model are not edited: worksheet-wide
operations in `cbmWorksheetActions.ts` (one dimension or weight unit for all cartons, duplicate,
reorder, spreadsheet paste) use only its public, stale-safe methods.

- `cbmPage.module.css` + `useCbmPageChrome.ts`: CBM-only page presentation, scoped with
  `body:has([data-cbm-workspace])` so no other page changes: the reference palette (`--cbm-*`), a
  1320 px workspace, title scale and the "Runs on your device" badge moved into the site header
  (restored when the workspace unmounts).
- Below the workspace the page keeps the shared tool-page strip and the global `SiteFooter`,
  exactly as every tool page renders them. The approved common strip (`ToolContent.astro`, with the
  Image Studio section icons) shows five shortcuts on every tool page: Disclaimer, How to use,
  Method, FAQ and Related tools. Worked example and References, required for T1/T2 tools, are
  rendered in full inside Method (`section#worked-example`, `section#references`); a tool without a
  Method section keeps them as their own disclosures.
  `CbmSectionLinks.tsx` draws the workspace's FAQ and Related tools cards as links that open and
  scroll to those shared sections, so their content exists once.
- `CbmQuickActions.tsx`: 3D visualization, Unit conversion and Print / Save PDF beside the page
  title on desktop (rendered into the shared title row); an icon row with a More menu (Copy
  Summary) on phones.
- `CbmPackageWorksheet.tsx` / `CbmPackageRow.tsx`: "Shipment Cartons" table (handle and row
  number, Description / SKU, L / W / H in the worksheet unit, Qty, weight and unit, Total CBM,
  delete) and phone summary cards. The handle selects a row (`Select Carton N`, `aria-pressed`) and
  reorders it by drag or Alt + arrow keys; Duplicate selected copies the selection, else the active
  row. Pasting a tab-separated block (`cbmPaste.ts`) fills rows from the focused cell; nothing is
  uploaded and descriptions never reach the engine.
- `CbmOptionsPanel.tsx`: collapsible Units & Display Options. `CbmCostPanel.tsx`: the blue cost
  panel; amounts show grouped while not being edited, the controller keeps the raw text.
- `CbmShipmentVisualization.tsx` / `cbmVisualGeometry.ts` / `cbmVisualShapes.ts`: the active
  carton drawn as a fixed, decorative 2 × 2 × 2 stack on a pallet from the reference viewpoint; the
  stack's outer size follows that carton's L : W : H and the arrows carry its own dimensions. It
  never depends on quantity and never represents a container or a loading plan.
- Results: KPI row, load composition (hidden on phones, as in the reference), the yellow cost result
  with Estimated Total strongest, and Print / Save PDF beside Copy Summary. Money shows whole
  amounts without paise (`₹ 2,12,600`) and packed weight without trailing zeros (`8,340 kg`).
- Stable test hooks: `data-cbm-actions`, `data-cbm-views`, `data-cbm-total-row`, `data-cost-total`,
  `data-cbm-cards`, `data-cbm-section-link`.

## CBM section ownership preparation (#220)

The #220 refactor and ownership-hardening amendment change boundaries only. Existing rendering,
state, wording, calculations, copy and print remain unchanged. #219 visual work is not included.

| Owner | Components | Section-internal styles (desktop and mobile) |
| --- | --- | --- |
| A: shell | `CbmShipmentLayout.tsx` | `cbmWorkspace.module.css` |
| A: worksheet | `CbmPackageWorksheet.tsx` | `cbmWorksheet.module.css` |
| A: inputs/notes | `CbmOptionsPanel.tsx`, `CbmCostPanel.tsx`, `CbmNotesPanel.tsx` | `cbmInputs.module.css` |
| B: visualization | `CbmShipmentVisualization.tsx` / `CbmVisualizationPanel` | `cbmVisual.module.css` |
| B: outputs | `CbmShipmentResults.tsx`, `CbmCostResult.tsx`, `CbmOutputActions.tsx` / `CbmPrintReport` | `cbmResults.module.css` |

### Placement and width — Workstream A

`CbmShipmentLayout` passes shell-owned `className` placement classes to existing section roots.
`cbmWorkspace.module.css` alone owns cross-section order: `worksheetSlot`, `optionsSlot`,
`costInputsSlot`, `notesSlot`, `visualizationSlot`, `resultsSlot`, `costResultSlot`,
`outputActionsSlot` and `outputFeedbackSlot`. Results forwards its class to both existing summary
and composition roots; actions forwards `feedbackClassName` to the existing status paragraph.
No extra wrappers are needed. Keep forwarding these placement props without redefining their order
inside section CSS. Sections own internal layouts, responsive presentation and touch styling only.
Current order is preserved; founder mobile ordering belongs to #219, not #220.

A owns column structure, cross-section placement and the screen-workspace print hide rule.
`cbmWorkspace.module.css` is A-owned: B must not edit it. The future #219 right-column target is
approximately 420–440 px at a 1366 px viewport where compatible with the full page. #220 does not
change current widths; B requests width/placement adjustments from A.

### Stable integration and frozen/shared files

`CbmVisualizationPanel` accepts `packages`; summary and cost result accept `state`; output actions
accept `summary` and `enabled`. Each section also accepts the shell placement class. Cost result owns
its always-present slot; visualization owns package/view selection; output actions own copy feedback.
`CbmPrintReport` accepts `summary` and stays outside the screen workspace.

Preserve `data-cbm-workspace`, `data-cbm-total`, `data-package-row`, labels, region names and control
IDs. Both workstreams freeze `cbmShipmentController.ts`, `cbmShipmentModel.ts`, `useCbmShipment.ts`,
`cbmComposition.ts`, `cbmShipmentCopy.ts`, `DynamicCbmShipmentLayout.tsx` and `ToolIsland.tsx`.
Existing functional/activation/privacy tests and engine/preset/manifest/privacy contracts stay frozen.
Coordinate shared-contract changes before editing; the ownership rules in this README remain fixed.

### Strings

`cbmStrings.ts` is frozen/shared legacy wording. No wording changes in #220.
A may create `cbmWorksheetStrings.ts`; B may create `cbmResultStrings.ts` for later section-owned copy.
Neither future string file is created by this preparation.

### Tests

A owns existing `tests/e2e/cbm-compact.spec.ts`.
B owns new `tests/e2e/cbm-results.spec.ts` and new Workstream-B-specific unit tests.
B must not modify `cbm-compact.spec.ts`: report any B presentation change that invalidates an
assertion there, and A makes that adjustment on its own branch. Do not move or rewrite existing
tests in #220. Any later test-path edits must remain within their explicitly approved issue scope.

### Icons

`packages/ui/src/icons/icons.ts` is reserved for A if later CBM icons are needed.
B uses existing icons or requests an icon from A; B must not edit the registry concurrently.
No icons are added in #220.

### Screenshot artifacts

Parallel A/B PRs must not both regenerate committed CBM baseline screenshots. Both may capture
untracked/review screenshots for the founder. If standard tests regenerate tracked artifacts,
restore those generated changes before committing a parallel PR. The SECOND integration/
reconciliation PR regenerates canonical `tests/artifacts/screenshots/cbm-calculator-*.png` artifacts
only after both workstreams are combined.

### Print and copy — Workstream B

`CbmOutputActions.tsx` is B-owned, including `CbmPrintReport` presentation. Print functionality and
copy content remain frozen unless #219 explicitly requires presentation-only changes. The shell's
screen hide rule stays A-owned; preserve the report's placement outside that hidden workspace.

PR #225 sample-load fix: Resize and Format Converter reuse Crop’s user-interaction ref guard so delayed automatic Jaipur samples cannot replace uploads. Manual Try Sample and untouched initial demo loading remain available; browser regressions cover both studios.

PR #225 CI follow-up: Image Studio hints use the accessible accent-text token; green download actions retain white text on a contrast-safe green in both themes. Shared Crop decode tests target the source canvas image, retaining the live thumbnail. The generated catalog includes Background Remover (36 listed tools, 45 indexable sitemap pages). Axe rules remain unchanged.

The same CI follow-up refreshes the legacy Crop test flow (Crop Image, then download) without changing fixture values, includes Background Remover in Media/network coverage, and retains the percent unit on Compress’s accessible primary result.

### CBM composition keyboard access — PR #229

The scrollable Load Composition legend retains its list semantics and is labelled by its heading.
Keyboard users can tab to it, scroll with arrow keys, and see the shared focus ring.

## Container Loading workspace (#226)

The lazy `logistics/container-load` renderer provides the locked founder workspace: ordered package
rows, supported container/rotation/stack/payload controls, actual placement blocks, selected-container
allocation, shipment-wide loading details and current-only copy/print. The separate cost operation
uses only a complete placement’s actual container count. Revisions and abort signals reject late
placement/cost responses. Descriptions stay in browser memory and are omitted from engine requests.

The active `logistics/container` preset/legacy fit renderer, tool manifest, content and privacy
classification remain unchanged. Activation requires a separate tools-lane preset/manifest/privacy
inventory review. No import/template controls, palletization, dependency, live rates or FX are added.
Named nominal capacities are references only; geometry/utilization use the unchanged engine defaults
or user-specified custom dimensions. Partial weight does not establish full payload compliance.

The 3D/top/front/side viewer projects actual rectangular blocks, not a photographic loading scene.
It expands block grids into actual package positions and caps drawing at 250 packages per selected
container with a visible notice; reported totals include every package. Exact selected-container volumes/shares derive from the engine block coordinates and
sizes. The planner’s optimization, securing, door-access and weight-distribution limitations remain
visible in Notes. Units/values in the mockup never override engine results.

Local UI review (not a published tool route): import `startContainerPreview` from
`tests/support/container-workspace-preview.ts` with tsx and call it (default port 4350).
`tests/e2e/container-workspace.spec.ts` starts its own isolated real-worker preview per test worker.
Phase-1 private-package change record: dedicated Container Loading UI implementation, #226.

#226 presentation follow-up: the dedicated Container Loading workspace now uses the founder's light logistics palette independent of OS theme, a larger blue container cutaway over the engine placements, icon KPI cards and yellow/outlined output actions. Browser checks cover dark OS preference while retaining the light workspace. Tool activation remains a separate tools-lane change.

#226 reference reconstruction: measured desktop column proportions and responsive card hierarchy; frontal container skin with open doors, corrugated steel, carton tape and crate wood rendered around the actual placement coordinates. Mobile uses compact numbered package cards and collapsed allocation/details/constraint disclosures. Existing site search and theme controls frame the local test preview. No engine, activation, privacy or import changes.

#226 locked-reference correction: `container-reference-sample.png` is a direct crop (726,236)–(1244,443) of the founder-supplied “BeyondTheAI Container Loading Calculator UI 21-10-26.jpeg”. No replacement illustration was generated. Only the untouched numeric sample uses it; a visible sample label separates it from calculated results, and edits or the calculated-placement control show the real placement renderer. The model, controller and engine arithmetic are unchanged.

`SharedToolBottom` owns the reusable five-pill Logistics disclosure strip. `SiteFooterContent` serves only the local workspace preview. The production `SiteFooter.astro` and the common tool-page shortcut system remain exactly as merged in #229; this change does not alter CBM activation or add a second production footer. Desktop controls retain reference scale and the page scrolls naturally at a 768px viewport; no shrink-to-fit or blank-height reservation remains. The footer follows the completed supporting panels and disclosure strip.


### Food Planner corrections — PR #311 (2026-11-09)

Continues the approved Antigravity five-screen implementation. Desktop and mobile now share
consolidated requirements, entered prices and pantry amounts, shopping checkmarks and real
engine-generated task completion. Pantry amounts reduce the buy quantity before cost estimation;
quantity edits are absolute requirements in the displayed unit and remain active for the session.
Cost totals use engine decimal results, with integer-paise allocation between dishes. Shared
ingredients follow recipe quantity weights; extra ingredients are split equally. Money rounding
remainders are retained so the dish totals reconcile with the menu total. Serving quantities are
labelled as servings rather than invented finished weights.

All five tabs fit 360–430 px screens. Duplicate visible headers, clipped optional-cost inputs,
static stock/cost/progress figures and unrelated prepared-dish ingredient thumbnails are corrected.
Schedule sorting, pending filtering, completion and additional session tasks are interactive;
additional tasks use the entered times and do not claim automatic kitchen-capacity allocation.
The engine still estimates preparation/cooking phases; empty stages are hidden. Reference recipe
coverage and source/prototype labels remain unchanged. Custom recipe authoring and custom
ingredient categories are outside the existing schema contract; the UI states this limitation.

No engine/schema changes or dependencies. Regression tests cover exact cost allocation and timeline
mapping; browser tests cover the connected stock/price/purchase/task flow and all five views at
360/390/430/1600 px. Screenshots are saved as test artifacts.

### Food Planner reference completion follow-up (9 November 2026)
Portrait reference widths (941/952 px) now use the dedicated mobile views. Reference comparisons capture the ten original viewport sizes alongside the existing 360/390/430/1600 responsive checks. Navy panels, table density, grouped mobile setup, course badges, wide portrait summaries and cost details follow the approved composition. Related tools remains a working disclosure even when no other food tool exists.
My Recipes supports up to ten session recipes using catalog ingredients, entered base servings, timings and original instructions. These are personal unverified recipes, not additions to the source-checked catalog. Editing or deleting updates the shared engine selection; the recipe gallery reports real base servings rather than multiplying by five. Duplicate inert favorite overlays were removed.
Inventory CSV can be pasted or opened from a local file, validated atomically, exported with catalog IDs/base units, and re-imported. Custom category labels reach ingredients and shopping; stock values use exact pack-based arithmetic and preserve zero prices. Malformed/duplicate/unknown rows are rejected before updates. Nothing is uploaded or persisted across reloads. Existing recipe verification labels, engine fixtures and schedule estimation limits remain unchanged.

The final portrait pass uses compact ingredient price/stock columns, a More menu for additional categories and a single action row. Mobile shopping groups canonical aisles into the five approved presentation groups without changing the underlying engine data. In Stock filters actual pantry coverage, including fully stocked zero-buy lines; shopping-list checkmarks remain separate. The mobile other-cost summary opens a real editor instead of showing all entry fields by default.

Schedule task details and readiness bars keep recipe names on a separate visible line at portrait widths; reference viewport checks guard against flex compression hiding those labels.

#317 Food Planner visual density follow-up: at the approved 1672×941 desktop viewport, the content now matches the reference inset and starts the gallery below Plan Setup. The My Recipes control sits in the gallery heading instead of consuming a separate row; recipe images/cards and menu summary use reference-sized desktop proportions. Shopping quick actions share one row, and the optional nearby grocery lookup opens on demand. Personal recipes, shopping prices and engine outputs are unchanged. Browser checks cover the desktop geometry and the nearby lookup, plus all five desktop and portrait views.

### Food Planner recipe detail follow-up — issue #321

The existing recipe gallery now opens a native dialog on desktop and mobile for the eight
populated recipes. It shows their image provenance, verification status, ingredient amounts
scaled to the plan's serving count, original cooking steps, and available published references.
The gallery separately reports ready recipes and the ten awaiting-trial entries; pending entries
remain disabled and have no invented quantities or images. Existing selection, calculations,
and session-only data behavior are unchanged.

### Food Planner pending recipe images — issue #323

The ten awaiting-data gallery entries now have distinct, locally optimized food illustrations.
Their alt text and image provenance identify the visuals as AI-generated, and the cards continue
to disable adding recipes until documented quantities and instructions are available. The image
change does not alter ingredients, calculations, verification status or engine behavior.

### Food Planner festival sweets — issue #325

Gulab Jamun, Kaju Katli and Rice Kheer now have source-checked batch quantities,
ingredient records, instructions and published references. They are selectable in
the existing menu and use the shared ingredient, shopping, cost and schedule flows.
Their illustrations remain marked as AI-generated. Planning conversions and
unpriced optional ingredients are disclosed in the recipe details; these batches
have not been kitchen-tested. Seven illustrated recipes still await source-backed
quantities and remain disabled.

### Food Planner comprehensive festival sweet recipes — issue #327

All six Festival Sweets (Besan Ladoo, Gulab Jamun, Kaju Katli, Rice Kheer, Crispy Jalebi, and Rasgulla) now feature comprehensive, step-by-step culinary instructions designed for beginners who have never prepared these sweets before. Steps detail chronological phases with exact visual and sensory transition cues (such as low-flame roasting until ghee releases, the water-splash technique for danedar grain, soft-ball plate test, half-string and one-string syrup consistency, rolling without hairline cracks, and rolling-boil swelling for spongy chenna).

Crispy Jalebi and Rasgulla have been fully sourced with documented batch measures, ingredients (including lemon for curdling and syrup protection), and published references from Veg Recipes of India and Hebbars Kitchen. RecipeDetailDialog now surfaces ingredient prep notes (`item.note`) alongside scaled quantities, and highlights cooking phases for improved legibility. All six sweets retain honest AI-illustration disclosures. Five illustrated recipes remain awaiting trials and disabled.

### Food Planner deep culinary recipes, chef notes, video tutorials, and full 18-dish catalog — issue #330

All 18 recipes in the Food Planner catalog are now fully sourced, verified, and operational with in-depth culinary guidance suitable for beginners:
- Complete instruction sets featuring chronological phase tags `[Phase Title]`, exact heat levels, visual/sensory indicators (aroma release, color transition, crackling, surface oil separation, doneness tests), and essential timing.
- Chef's Secrets & Practical Tips (`proTips`) covering troubleshooting, resting periods, emulsion stability, and crispness retention.
- Direct link to authoritative video tutorials (`videoUrl`, e.g. YouTube masterclasses by Chef Ranveer Brar, Sanjeev Kapoor, Hebbar's Kitchen, etc.) and dual publisher source attributions.
- Occasion / Event classifications (`events: ['diwali', 'wedding', 'festival', ...]`) and country/region codes (`countries: ['IN', 'US', 'GB']`).
- Promoted all 5 previously pending dishes (`samosa`, `paneer-tikka`, `pakoda`, `chana-masala`, `masala-chai`) with vector ingredient icons (`kabuli-chana.svg`, `tea-leaves.svg`), verified unit dimensions, and local reference pricing.
- 0 recipes awaiting trials; all 18 recipes are ready and selectable across desktop and mobile workflows.

## Construction project UI lifecycle

Issue #360 connects new/open/sample projects to durable local storage. Project overview fields hydrate from the saved model; queued edits use the latest committed version. The sample is explicitly labelled and empty projects do not show example totals. Drawings require selected PDF/image content and retain the real filename/type/bytes. Backup restoration is awaited before reporting success; metadata-only imports remain pending until files are reattached. Save errors remain visible and block silently successful backups.

Changelog: real Construction Planner project lifecycle, drawing intake and runtime backup integration. No new dependency or engine changes.

Construction drawing viewer (#364): Drawings & Scope now loads actual stored PDF/image bytes, renders PDF pages through the existing same-origin PDF worker, and supports page/zoom controls. Missing files stay explicit. Preview scale is not a measurement scale; no CAD extraction or engineering approval is implied. Worker and image URL resources are released when switching files.

Construction member inputs (#365): manual footing/column/beam/slab forms call the existing validated worker operation. Explicit input confirmation and method/factor selection precede calculation. Edits and removals append immutable revisions; persisted totals survive reload. No structural sizing, engineering certification, engine formula or fixture changes. Validation: pnpm verify passed 188 files / 3041 tests; known footing manually checked in browser (1.2 m³, 39.294 kg) and reopened successfully.


Construction saved reports (#368): all supported BBS fields and shape dimensions, diameter/member/grade totals, quoted CSV with formula protection, current saved quantities in print output, and immutable revision input/quantity comparison. Results are planning quantities requiring engineer review. No new engine math or dependencies.

Construction user acceptance (#373): existing sheet identities can receive reattached PDF/image bytes; failed metadata saves restore prior bytes. Setup shortcuts choose the requested member type. Portion labels explicitly do not filter project quantities; planner UI no longer promises structural design, DWG import or approval. Drawing preview is keyboard-scrollable. Browser scenarios now cover serious accessibility checks on functional tabs and narrow-screen selection.

Atomic drawing integration (#378): PlannerSession passes optional drawing bytes through its serialized version-aware project save. Attach/reattach now commit metadata and files together, without separate writes or destructive rollbacks. File reads also guard against an active-project switch. Existing stale-conflict and exact-byte recovery tests remain in force.

Member draft continuity (#378, refined size M): the unsaved member form remains mounted while the user consults Drawings or another planner tab. Switching project/explicit member shortcut resets the draft. The form clearly states it is saved only after calculation; no new persisted draft shape was introduced. Both-theme regression first reproduced the previous loss.

Construction member correction (#390): constrained grade/bar-size choices retain legacy values with review notices. Required fields identify/focus errors; spacing, cover and high-count review warnings do not invent values or change engine rejection rules. Editing preserves member order, clears stale messages and retains the chosen type/method for the next entry.

Construction display (#383): quantities use string-only half-up presentation rounding (three decimals, whole millimetres), with original values retained in data-value/title. BBS CSV uses the same display precision. Dates use en-IN in the current browser timezone. Persisted engine outputs and fixtures are unchanged.

Construction BBS downloads (#409): CSV names use the same Unicode project slug and local date as backups and include the selected revision.

Construction BBS readability (#392): screen tables omit internal IDs, preserve full CSV identities and use sticky bar marks with horizontal scrolling. Phones use labelled cards. Revision comments name additions, edits, removals and count changes.

Construction report labels (#408): BBS shape dimensions use the same labels on screen and in print. Revision comparisons use member form labels and display quantity units in the row heading. Mobile cards show the bar mark as the title.

Construction print report (#394): isolated A4 landscape output with at least 8pt BBS, repeated headings, unsplit rows, page counters, saved revision/method context and blank review signatures. The header displays “Not recorded for this revision” for unstored engine and reference data versions.

Construction sample integrity (#396): samples calculate through the normal worker/save path before loading finishes. Drawing categories retain sample metadata; Uploaded is shown only after stored bytes are confirmed, while missing files remain explicit references.

Construction project/backup presentation (#398): explicit create/open-backup start state, disabled setup hint and saved status only for an active project. Backup / Restore defaults to including drawings, shows serialized backup size and exports dated filenames that identify drawing content. Existing design tokens/primitives style working controls.

Construction drawing workflow (#400): 500% visual zoom with bounded raster memory, fit controls, Ctrl-wheel and pointer panning. Wide screens can show drawings beside the existing mounted member draft. Multiple files retain individual sheet fields and commit atomically; the existing 15MB/file and 25MB serialized-bundle limits are checked before saving.

Construction responsiveness (#402): regression covers Backup / Restore → Escape → Sample Project five times with an existing sample and five times in a fresh profile. On the deployed correction-7 preview all ten responded within three seconds; the reported freeze was not reproduced, so no speculative UI fix was applied. Timing attachments distinguish responsiveness from background calculation completion.

## Construction Planner #505, repeated floors

Choose floors when accepting marks and again when placing the sheet. Footings are accepted once. Enter plinth above ground, storey height and foundation depth below ground. Model elevations remain relative to plinth. Saving positions remembers the defaults and individual overrides. Changing defaults does not move earlier placements until reconfirmed.

## Construction Planner #505, rooms
In Drawings open Rooms, walls and openings on the architectural PDF. Confirm the same origin as the structural plan, floor and heights. Heights use saved defaults and overrides or consistent placed columns. If they disagree, check the values before entering them. Enter wall thickness from a written source. Check one box per room. Review grid coordinates, assign openings to walls by offset from the lower coordinate and sill above floor, and leave unknown locations blank. Confirmed wall segments are shared. Existing positions on that floor are linked to the intersected bays. Unplaced work can be assigned explicitly. Use Choose room in 3D progress to see related work and the existing order checks. The importer supports a single rectangular room per bay and uniform walls. A-01 does not specify opening positions or thickness.

## Construction Planner #511, room work

After confirming rooms, open Add the other work of this room in Drawings. Select work and optionally type details. Repeat on explicitly selected rooms on other floors. Review removals before saving. The schematic markers have no measured routes or quantities. Recorded steps stay attached to retained parts. Order checks still come from estimate.site.part-guards@1.

## Construction Planner #511, step photos

Camera and gallery files are decoded in this browser and redrawn as JPEG, long side at most 1600 px. Original file names and metadata are discarded. Expand a history thumbnail to see the picture. Removing a photographed step asks for confirmation. Choose a backup with attachments to keep the pictures.

## Construction Planner, animated guide

`tour/` holds a six-scene guide for each role. It opens once after a role is chosen (`construction-tour-v1:<role>` in localStorage) and again from the menu. It loads only when opened. The clock lives in `tourState.ts`; hold and continue pause every drawing in the stage. With reduced motion it waits for the person. When a screen in the planner changes, change its scene and caption too.
## Construction Planner #524 · extra work

Signed changes affect the contract and any entered budget once, on approval. They never record cash spending. Preserve the original agreement, dates and decision. Correct an approved entry by proposing another change.

## Construction Planner #524 · contractor stages

Agreements hold integer paise as strings. A recorded payment is a single contractor expense using the existing decimal rupee fields, with an agreement link and any early reason. The first linked stage categorises it. No duplicate expense is created for other linked stages. Open faults advise waiting without changing the due state.

## Construction Planner #524 · choices and receipts

Materials supports typed decision dates and lead days before a planned stage. Today shows late unchosen items. Receipts allow brand, grade and up to three locally resized JPEGs. Receipt photos follow the drawing backup switch. Cement age at receipt spans the possible days of the ISO manufacturing week. It carries no quality judgement.

## Construction Planner, site pages

Today, Work, Labour, Material and Money share `site/ownerPage.module.css` (one type scale) and `site/SitePage.tsx` (page title with one line of guidance, tabs, wide-screen check). Today lists the day's work in order (`TodaySteps.tsx`) and puts every warning in one list (`TodayAttention.tsx`). Work shows one phase at a time. Material and Money use tables; the entry form is beside them on a wide screen and opens from a button on a phone.

## Construction Planner #538 · Unfinished entries and shop payments

Expense, worker, material and wage forms remember typed fields while switching tabs. Drafts belong to one project and edit record. They stay in memory, exclude photos and disappear on reload, save, Clear or cancellation. Back closes the form first.

Money → Shop previews how a payment covers outstanding bills by date and then by entry order. Each share is a normal dated payment on that bill. A single bill receipt shows its own balance and the supplier total. Today counts payments on their payment date, including later payments.

## Construction Planner #542, cutting review

Set supplier stock length in BBS & Quantities. The 12 m suggestion is editable. Expand a bar to record the checker, date and drawing check for that revision. The two beam support measurements record evidence only. They never change the calculated length or weight. Confirm only when that exact length already includes the required detailing. Long single cuts remain blocked until individual cuts fit stock. A new calculation requires fresh checks. Changing the stock length clears checks.

Screen, print and CSV share the same review decision. The advisories in the part form do not certify a design. Stirrup spacing assumes vertical links and a single bottom layer. Ask the engineer for footing mesh spacing. Schedule sources include the page, revision and contribution of each sheet.
