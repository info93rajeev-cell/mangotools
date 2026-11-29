# Construction member input workflow — issue #365

Type: feature. Lane: UI construction planner. Size: M.

## Acceptance criteria
- Manual footing, column, beam and slab inputs map to the existing registered worker contract.
- No invented dimensions, bend factor or hook extension. Explicit confirmation is required.
- Successful calculation appends a revision, preserving earlier snapshots; worker failures do not save results.
- Edit and removal calculate a new revision. Saved totals survive reload.
- Supported-shape quantity estimates explicitly require independent engineer review.

## Validation
Member adapter tests cover confirmation, explicit factor, input provenance and omitted incompatible fields.
Browser acceptance scenario covers known footing input, worker execution, saved totals and reload.
Run pnpm verify before PR. No engine formula, fixture expectation or dependencies changed.
