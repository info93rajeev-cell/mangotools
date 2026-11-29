# Construction drawing viewer — issue #364

Lane: packages/ui; size: M. Depends on #360 / PR #363. Display actual local PDF/image files, page/zoom controls and clear missing/invalid file states. Existing pdfjs dependency only. No runtime schema, engine or CSP changes. V3 screen IDs preserved.

Acceptance: browser acceptance test covers actual file attachment, reload, PDF canvas, exact-byte backup and copy restore; missing file never replaced with synthetic preview. Manual browser chooser tool was unreliable, so remote CI acceptance evidence is required before declaring this flow passed.
