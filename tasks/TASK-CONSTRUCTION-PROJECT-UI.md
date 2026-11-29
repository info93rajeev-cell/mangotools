# Construction project UI integration — issue #360

Lane: packages/ui; size: M. Depends on runtime #359/PR #361. Replace fake sample-only state with real new/open/sample, persisted overview, serialized version-aware saves, actual drawing attachment, and durable import/export. Do not change engine, runtime schema, V3 IDs, auth/payment/privacy guards or add dependencies.

Acceptance: meaningful state/save failure tests, real browser reload/backup/file round-trips, no empty-project sample counters or false success. Viewer and member/BBS/report panels remain separate tasks. Preserve all existing fixture expected values.
