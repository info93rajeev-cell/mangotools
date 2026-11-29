# Construction runtime round-trip

Type: fix; lane: packages/runtime; size: M. Founder authorized completion and user workflow re-audit.

Public contract additions: optional ProjectOverview and drawing sheet metadata, backward compatible with V1; decoded drawingBinaries on import/copy; async export from store; explicit atomic restoration of project and bytes with copy/replace handling. Existing engine operation, fixtures and auth/payment/privacy guards stay unchanged. No dependencies added.

Acceptance: existing fixtures unchanged; metadata and bytes round-trip; legacy metadata-only backups open; decoded bytes follow copied drawing IDs; missing file bytes never silently claimed backed up; store failures never report success. Document recovery and compatibility. Tracked by GitHub issue #359; created through the normal signed-in GitHub interface because the connector could not write issues.

