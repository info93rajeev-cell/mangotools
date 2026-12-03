# Construction display correction — issue 383

Type: fix. Lane: UI. Size: M. First of eight separately scoped correction PRs.

Source: user beta 0.2 correction brief, 3 December 2026, defects 4 and 6.
Round decimal engine strings half-up only for display/CSV; preserve raw values
in stored results and rendered data-value/title. Three decimals for quantities,
metres and unit weights; whole millimetres. Format local dates with en-IN.
Update UI assertions to inspect raw values, never engine fixture expectations.

Regression first: quantityFormat.test.ts failed before the implementation existed.
Then pnpm verify passed: 193 files / 3068 tests, architecture zero violations.
Native Astro compiler is blocked by Windows Application Control on this machine;
local browser suite cannot reach its dev server. Verify through CI/deployed preview;
do not weaken Application Control or change dependencies to bypass it.

Sequence still required after this PR: member correctness; BBS/mobile readability;
print; sample integrity; project/backup/style; drawing workflow; freeze investigation.
Part B issue-only proposals: #384 provenance, #385 source-sheet traceability,
#386 engine validation, #387 slab direction, #388 fabrication detailing.
