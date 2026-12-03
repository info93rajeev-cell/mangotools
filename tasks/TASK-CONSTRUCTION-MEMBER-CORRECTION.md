# Construction member form correction — issue 390

Type: fix. Lane: UI. Size: M. Correction PR 2/8, after #389.

User brief defects 1, 2, 3, 5, 7 and 9. Grade and bar-size selects,
legacy-value review notices, explicit nonblocking range warnings with renewed
confirmation, field errors/focus, input sizing, retained member type/method,
edit status and stable member ordering. No engine, runtime, schema or fixture edits.

Member validation tests failed before implementation; focused validation/editing
tests pass. Legacy strings remain unchanged and visible as Other values.
Full precision outputs remain governed by the existing engine. Update the main
branch base after correction PR 1 merges; retain its display formatting unchanged.

Required acceptance: 13 functional browser scenarios plus field-selection,
warning, draft continuity and no-overlap checks at 1366/1536/1920, repeated
column entry, full pnpm verify, screenshots and a manifest patch changelog.
