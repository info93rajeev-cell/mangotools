# Construction user acceptance fixes — issue #373

Type: fix. Lane: UI construction planner. Size: M.

Reattach actual files to existing sheet identities instead of leaving duplicate pending references. Preserve the previous binary if the metadata save fails. Member type shortcuts choose the requested input form. Clarify that the portion is a project label, not a quantity filter. Remove structural design, DWG and approval promises from planner UI strings. Make drawing viewport keyboard-scrollable.

Validation: a failing duplicate-attachment test first reproduced the bug; file action tests pass after upsert. Browser acceptance adds accessibility checks to viewer/form/BBS/comparison plus a 390px member selection scenario. Run pnpm verify before PR. No contract, formula, dependency or legal changes.
