# Atomic drawing UI integration — issue #378

Type: fix. Lane: UI construction planner. Size: M (issue acceptance refined after user audit).

Pass file bytes through the existing serialized planner save queue into the optional runtime atomic save argument from #377. Remove separate binary save and rollback calls; guard against active-project changes while file bytes are read. Preserve sheet identity, immutable revisions and explicit failure status.

A test first failed when a guarded store refused separate binary writes; it now passes with the atomic API. Existing duplicate-ID, stale conflict rollback-preservation and exact-byte backup tests remain unchanged. Full browser PDF/recovery scenarios use the actual IndexedDB implementation. No runtime/engine/dependency changes. Run pnpm verify before PR.

Preserve the in-progress member form while consulting another tab. A browser regression first reproduced lost member label/dimensions in both themes. Keep the editor mounted but hidden outside its active tab; changing project or explicit member shortcut resets its draft, and visible text explains that calculation is required to save the form. No new draft storage shape.
