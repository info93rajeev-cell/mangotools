# CP-5 to CP-8: owner and engineer screens (Antigravity)

Read `AGENTS.md` and `TASK-CP-MASTER-PLAN.md`. Lane: `packages/ui/src/toolkit/construction-planner/`, new code in `site/`.
Preact, CSS modules, existing primitives, icons and tokens. No new dependency. Files ≤ 300 lines, functions ≤ 40, no
`any`, no default export. Never import `engines/*`; run operations as `memberCalculation.ts` does.
All text in `site/siteStrings.ts` as `{ hi, en }`. Stage names and checks come from
`docs/construction-planner/site-stage-template.yaml`, copied word for word into `site/stageStrings.ts`.

Base your branch on `main` after PR #439 (`project.site`). Until an engine operation is merged, code against its contract
in `TASK-CP-ENGINES.md` through one adapter file with a fixture. Do not write schedule or money formulas in the UI.
The adapter must be wired to the real operation before that PR is ready.

## The test for every screen
A 50-year-old who has never seen a bar schedule opens it on a ₹10,000 phone in the sun and knows what to do next
without help.
- 360 px first. Tap targets ≥ 44 px, body text ≥ 16 px, WCAG AA in light and dark.
- One primary button per screen. Words with every icon. Hindi/English switch, remembered.
- Indian number format (₹12,50,000). Dates as 4 जनवरी 2027.
- Empty states say what to do. Errors say what is wrong and how to fix it. Undo or confirm before deleting.
- No jargon in owner mode: "BBS" becomes "सरिये की सूची". Colour is never the only signal.
- No fake data, prices, testimonials, lock icons or "Pro" labels.

## CP-5 Start and home
- No project: ask **"आप कौन हैं?"** with two large choices, घर मालिक and इंजीनियर / ठेकेदार.
  Existing projects keep opening in the engineer view; the role can be changed any time.
- Owner form, one question per step: project name; area per floor (sq ft, with a gaj/sq m converter); storeys as G, G+1…;
  start date; budget (can skip); drawings (can skip). Then create stages and open Home.
- Navigation. Owner: आज, काम, मज़दूर, सामान, पैसा, ड्रॉइंग. Engineer: the same plus the five existing tabs, all unchanged.
  Bottom bar on mobile (आज, काम, मज़दूर, सामान, पैसा; the rest under और), top tabs on desktop.
- **आज (Today):** the current stage and the one next action; today's attendance; money spent against budget; low or
  negative stock; anything late. Home must not be a wall of cards.
- Saving: show plainly that data stays in this browser, and remind the user to take a backup if none was taken in 7 days.

## CP-6 काम (stages)
- Phases as a vertical path. Each stage shows name, floor, dates, status and progress. The current one is open.
- Stage page: checks to tick, start, finish, progress, a note, and its linked materials and expenses.
- A hold stage shows **"रुकिए — आगे बढ़ने से पहले इंजीनियर से जाँच कराएँ"**. Finishing needs all checks ticked and the
  engineer's name typed. Never prefill or auto-confirm.
- `prop-removal` cannot be planned below 14 days without an engineer's name.
- Starting a stage before its predecessors finish is allowed after a clear warning naming them.
- Show planned against forecast finish and days late. Label the total "बिना रुकावट का सबसे तेज़ अनुमान".

## CP-7 मज़दूर (labour)
- Add worker: name, work, daily wage; phone optional. Removing a worker with records makes them inactive.
- Daily attendance: one row each with पूरा, आधा, छुट्टी; "सब पूरा" fills only unmarked workers. Overtime behind a small link.
  Saving copies that day's wage into the mark. Past days can be edited, with the date always visible.
- Payment and advance entry. Each worker shows earned, paid, and "देना है" or "एडवांस बाकी".
- Weekly wage sheet, printable.

## CP-8 सामान और पैसा (materials and money)
- Materials: received, used, returned, wasted. Stock in hand by item. Presets for cement, steel, sand, aggregate and
  bricks, plus free entry. Bill and paid amounts are optional.
- Money: total cost, paid, payable and budget left, split into labour, material and other. Say that wage payments are
  cash paid, not an extra cost.
- First-budget screen from `estimate.home.plan@1`: ranges only, the user's own rates, and the warning.
- CSV export for attendance, materials and expenses, reusing the escaping in the BBS CSV. Printable project summary.

## Each PR must show
`pnpm verify` result; unit tests for logic; a Playwright test of the main path with reload; JPEG screenshots at 360, 768 and
1366 px, light and dark, Hindi and English; proof that an old project still opens with its members, BBS and revisions.
