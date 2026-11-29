# Construction persistence integrity — issue #371

Type: fix. Lane: packages/runtime. Size: M.

Validate imported revisions using the existing registered civil construction operation input/output contracts, reject duplicate snapshot/member/drawing IDs and missing current revisions. Keep valid V1 and metadata-only legacy files supported. No public fields or engine formulas change.

Move IndexedDB project version/immutability checks into the same readwrite transaction as the write; resolve save only on transaction commit. A simultaneous stale save must reject rather than overwrite another tab.

Four added tests first reproduced both vulnerabilities (three import integrity cases and simultaneous stale saves). The fix makes them pass. Existing fixture expectations remain unchanged. Run pnpm verify before PR.
