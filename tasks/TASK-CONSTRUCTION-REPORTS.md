# Saved construction reports — issue #368

Type: feature. Lane: UI construction planner. Size: M.

- Replace BBS and revision placeholder tabs with saved quantities and snapshots.
- Show all existing BBS output fields, supported shape dimensions, diameter/member/grade summaries.
- Download quoted CSV with user-text formula protection, project identity and revision number.
- Print the current saved calculation and compare actual immutable revisions through the existing runtime API.
- No new structural design, approvals, formulas, contracts or dependencies.

Validation: CSV injection/empty-output tests and browser acceptance for BBS download, edited quantity, revision comparison and old snapshot selection. Run pnpm verify before PR.
