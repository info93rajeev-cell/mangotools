# Construction responsiveness investigation — issue 402

UI test lane, size S, correction 8/8. Repeated Backup / Restore, Escape, Sample Project five times on an existing profile and five on a fresh profile. On https://e50fce5b.mangotools.pages.dev all ten UI responses were under three seconds (3 December 2026); wait for background calculation between attempts. No freeze reproduced and no speculative fix. Record timing attachment and rerun full construction acceptance. Original assertions preserved; named selectors keep the spec within 300 lines.

Validation: pnpm verify passed 200 files / 3088 tests; full deployed construction acceptance passed 14 scenarios. UI response times (milliseconds): existing profile 206, 189, 187, 192, 192; fresh profile 281, 246, 199, 191, 191. Maximum 281 ms; background calculation awaited separately between attempts. JSON reporter stores the response-ms test attachment.
