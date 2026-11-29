# Atomic normal attachment saves — issue #377

Type: fix. Lane: packages/runtime. Size: M.

Contract: `ProjectStore.saveProject(project, drawings?: Map<string, ArrayBuffer>)` accepts optional file writes while retaining existing single-argument callers. Matching drawing references are required. Metadata/version/immutability checks and supplied bytes commit in one IndexedDB readwrite transaction. Memory driver stages bytes before mutation and rejects stale updates without touching either record.

Two new tests first failed because normal saves ignored file bytes and allowed orphan IDs. Expanded coverage verifies both drivers and stale replacement preservation. Existing fixture expectations unchanged; no engine or dependency changes. UI integration is separate. Run pnpm verify before PR.
