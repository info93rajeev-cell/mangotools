## Construction Planner #513, DXF review

Optional nameHi and dxfDrawingId preserve the original drawing name and associate accepted parts with one sheet. The original DXF follows the existing drawing backup choice.

# @mangotools/runtime

Runs tools in the browser. The only package through which `packages/ui` and `apps/web` reach engines.

## Construction Planner change #475

The optional plannerVersion flag selects the v2 input and output checks on restore. Existing unmarked revisions keep the v1 checks. The worker saves provenance separately. A revision can carry engineer questions keyed by its own member IDs.

| Module | Purpose |
|---|---|
| `worker-host.ts` | One module worker per engine, created on first use. `run(operationId, input, params, signal)` → outcome. Aborting resolves `ABORTED` and tells the worker. |
| `engine.worker.ts` | Worker entry. Loads engines lazily through `generated/engine-loaders.ts`. |
| `worker-handler.ts` | The worker's message logic, testable in Node. |
| `context.ts` | Production `OperationContext` (clock, Web Crypto random bytes, abort signal). |
| `tool-input.ts` | Preset → form defaults, engine-backed sample input plus optional validated UI-only sample state, and the operation request (`uiOnly` fields excluded, `₹1,00,000` normalised). |
| `tool-state.ts` | Store per tool island: `idle → editing → running → result | error`, live compute debounced 150 ms, new input aborts the run in flight. |
| `preferences.ts` | Theme and recent tools in `localStorage`, every access guarded, in-memory fallback. |
| `rows.ts` | Generic `kind: 'rows'` fields: initial/default rows, deterministic JSON form value, add/remove within `minRows`/`maxRows`, and the engine payload (blank rows skipped, empty cells omitted, numbers normalised but kept as decimal strings). |
| `tool-presets.ts` | User-defined tool presets saved explicitly in `localStorage` (see below). |
| `local-events.ts` | Event catalogue and validation. No network calls; the web app installs a `console.debug` sink in development only. |
| `search.ts` | Loads `/search-index.json` and queries it with `engines/search` on the main thread. |

Protocol: `{ id, type: 'run', operationId, input, params }` → `{ id, ok: true, value, warnings }` or `{ id, ok: false, error }`; `{ id, type: 'abort' }`.

## Atomic request preparation

`ToolStoreOptions.prepareRequest` is optional:
`(preset: ResolvedPreset, values: Readonly<FieldValues>) => Result<ToolRequest>`.
The existing public entry exports these runtime types; `Result` comes from core and
`ResolvedPreset` from schemas. Preparation is synchronous, once per compute, using a
fresh shallow-frozen copy of current form values (strings/booleans). The live store is
not frozen. Callbacks must not mutate the preset, retain mutable store state, perform
async work or mutate the returned request after preparation.

When absent, existing `buildRequest` behavior is unchanged. `runNow`, debounced live
compute and sample loading use the same path. Success returns the complete existing
`input`, `params`, `missing` request; missing fields clear result/error and remain idle
without execution. Typed failure clears result/missing, exposes the error and never runs
or falls back to a generic request. Programmer exceptions are not silently caught.
Reset cancels work and restores defaults without preparation or changing saved presets;
dispose cancels work and prevents further preparation. Existing abort/generation guards
reject late outcomes. Preparation adds no engine/UI imports, storage, network or logging.

## Changelog

- Added optional synchronous atomic request preparation to `ToolStoreOptions`, preserving
  the default request builder and cancellation/sample/reset behavior (TASK-008L PR 6A1).
  Phase 1 has no changesets/package release automation; this additive API is recorded here.

## Repeatable rows (`kind: 'rows'`)

A preset field with `kind: 'rows'` and a `rows` spec (`schemas/src/preset-rows.ts`) holds an ordered
list of strict rows whose columns are primitive only: `text`, `number`, `money`, `percent` or
`enum`. Rows never contain rows. `minRows` (default 0) and `maxRows` (at most 50) bound the list;
`defaultRows` seeds a fresh or reset form. The form value is one JSON string; `buildRequest` sends an
array of row objects to the engine. Row identity for rendering is the UI's concern and is never part
of the value. Rendering and add/remove controls are UI work (`packages/ui`).

## User tool presets (`mt.toolPresets`)

`createToolPresetStore()` saves named sets of form values per tool, explicitly (no autosave).

- Storage: one `localStorage` key, `mt.toolPresets`, holding `{ version: 1, tools: { [toolId]:
  [{ id, name, values }] } }`. Theme and recent-tool keys are untouched.
- Identity: the tool's manifest `id`. Preset ids are opaque, random (Web Crypto), unique per tool.
  No timestamps; list order is save order.
- API: `list`, `get`, `save` (new, or replace values and name of an existing id), `rename`,
  `remove` (one preset), `clear` (every preset of one tool). Each write returns
  `{ ok: true, value } | { ok: false, error }` and never throws.
- Limits: 20 presets per tool, names 1–60 characters (trimmed), 16,000 characters of serialized
  values. Values are JSON objects of strings, booleans, null, arrays and objects; numbers are
  rejected so decimal strings are never coerced. Load with `restoreValues(preset, values)`, which
  keeps only known keys of the right type.
- Corruption and versions: unreadable or wrongly shaped data reads as empty and is replaced on the
  next save; a document from a newer version reads as empty and every write is refused
  (`UNSUPPORTED_VERSION`). Unavailable storage gives `STORAGE_UNAVAILABLE`; a failed write
  (for example quota) gives `WRITE_FAILED`.
- Privacy: values stay in this browser. No network request, analytics event or URL parameter.
- Reset vs delete: resetting a form (`ToolStore.reset`) returns it to its defaults and never touches
  saved presets. Deleting one preset (`remove`) and deleting all of a tool's presets (`clear`) are
  separate, explicit actions.

## Construction backup compatibility

V1 projects may now include optional project overview and drawing-sheet metadata. Older metadata-only V1 files still open; missing files are never presented as complete drawing backups by `exportStoredProject`. `importProject` returns decoded drawing bytes keyed by copied IDs, and `restoreImportedProject` writes project and files through a single IndexedDB transaction. Explicit replace is distinct from normal immutable-revision saves. Copy leaves the source intact. Browser code must await restoration before announcing success.

Changelog: construction backup metadata/byte fidelity and atomic restore added; no engine or dependency changes.

Construction persistence integrity (#371): imports now validate member inputs and saved result shapes through the existing engine contracts, require unique revision/member/drawing IDs and an existing active revision. Invalid V1 payloads previously accepted as arbitrary records are rejected; valid V1 and metadata-only files remain supported. IndexedDB normal saves perform read/version/immutability/write in one transaction and resolve on commit, preventing simultaneous stale overwrites. No new dependencies or engine changes.

Atomic normal drawing saves (#377): ProjectStore.saveProject accepts an optional Map of drawing IDs to ArrayBuffers, validates matching references and commits project metadata plus bytes together. Existing one-argument calls remain valid. Both stores preserve prior metadata and bytes on stale-version rejection; normal attachment writes no longer need a destructive rollback protocol. UI callers must use this optional argument to gain the guarantee. No engine/dependency changes.

Construction provenance (#432): IndexedDB and backup schema v2 preserve optional, immutable engine and reference-data versions on saved revisions. The v1 migration changes the project format without assigning versions to historical calculations, altering their results or rewriting drawing binaries. JSON imports still accept v1 backups and retain version metadata on copy and replace.

Construction site management: IndexedDB and backup schema v3 add one optional `site` record per project (role, plan inputs, stages, workers, attendance, worker payments, materials, expenses). v1 and v2 projects migrate without a site record and without changes to saved calculations. Amounts are decimal strings, attendance keeps the wage of that day, and totals are never stored. Imports reject unknown keys, impossible dates, unsafe amounts, duplicate ids and attendance for unknown workers. No new dependencies or engine changes.

## Construction Planner #505, shared sheet heights

Optional sheetHeights stores whole millimetres and explicit overrides by floor. Existing projects need no migration.

## Construction Planner #511

Optional schematic flag on a part identifies display-only positions. Existing models without the flag are unchanged.

## Construction Planner #511, work photos

A log entry can contain up to three resized JPEGs as base64 in the project IndexedDB record. Step and images are saved and undone atomically. includeDrawings controls both attachments in a backup. The existing 25 MB serialized limit applies.
## Construction Planner #524 · extra work

Signed changes affect the contract and any entered budget once, on approval. They never record cash spending. Preserve the original agreement, dates and decision. Correct an approved entry by proposing another change.

## Construction Planner #524 · contractor stages

Agreements hold integer paise as strings. A recorded payment is a single contractor expense using the existing decimal rupee fields, with an agreement link and any early reason. The first linked stage categorises it. No duplicate expense is created for other linked stages. Open faults advise waiting without changing the due state.

## Construction Planner #524 · choices and receipts

Materials supports typed decision dates and lead days before a planned stage. Today shows late unchosen items. Receipts allow brand, grade and up to three locally resized JPEGs. Receipt photos follow the drawing backup switch. Cement age at receipt spans the possible days of the ISO manufacturing week. It carries no quality judgement.

## Construction Planner #542

Optional project stockLengthMm and barChecks store supplier length and per-revision row reviews. Optional revision scheduleSources preserve sheet, drawing ID, page, revision and count. Older files need no migration. These fields are separate from engine inputs and calculated quantities.
