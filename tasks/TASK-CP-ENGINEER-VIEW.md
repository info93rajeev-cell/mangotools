# CP-15 and EV-1 to EV-4: engineer view and drawing-linked progress (#466)

Rajeev, 22 Dec 2026: "the engineer view does not open, nothing is visible there", "copy that design style: header, footer, tabs,
colours, icons, fonts", "how will the uploaded drawing look, how will its part be shown". The look matters to him as much as the logic.

## What is wrong today (reproduced on the built site)
- 390 px: after switching to the engineer view, the five engineer tabs are not visible. They hide under और.
- Desktop: eleven equal tabs in two rows, a large project box above them, and pages that look like plain forms and start empty.
- A drawing, its members, the build stages and the work done are not connected.

## The rule that connects everything
**Drawing area → member (F1, C1, B2) → build stage → pieces done.** Data: `project.memberLinks` (PR #467). Totals come from CP-15.

## Design source
`docs/construction-planner/engineer-view-reference/1..5.jpg` are Rajeev's designs. Match their layout, density, card style, icon squares,
segmented blue tabs, yellow primary action and spacing. Build them with the existing tokens, `Icon`, primitives, Inter font and the
live site header and footer. The current Project Setup cards already follow this style. Do not add a second header, footer or logo.

**The pictures are for look, not for facts. Do not copy:**
- Their numbers. Several do not add up. Show only real project values, or an empty state that says what to do.
- "Lap required 50d", "Cover OK as per IS 456", "congestion check", development length or any automatic design advice or approval.
- User avatar, bell, "Pro", subscription box, DWG upload, "Export Excel" (keep CSV), cost with built-in rates.
- "Approved" by a default name. The user types the engineer's name.

All new text in Hindi and English, following the chosen language, including the five existing tabs. No English-only screen in Hindi mode.

## CP-15 Engine (Codex): `estimate.site.member-progress@1`
Input: `members: [{ memberId, stageId?, count, concreteM3, steelKg }]` (totals for all pieces, decimal strings) and
`done: [{ memberId, count }]`. Output per member: count, done, remaining, percent (2 decimals), concrete and steel done and remaining. The
same totals per stage and overall. Done quantity = total × done ÷ count, rounded once, half up (m³ 3 decimals, kg 3); remaining = rounded
total − done. More done than count is a warning with remaining 0, never negative. Unknown member ids and bad numbers are typed errors.
Members without a stage go in an `unassigned` group. Fixture: C1 count 12, 4.200 m³, 630 kg, done 5 + 3 → done 8, remaining 4,
66.67 %, remaining 1.400 m³ and 210.000 kg.

## EV-1 Shell and navigation (Antigravity, first, one small PR)
- One compact project bar: project name, floor count, saved state, owner/engineer switch, language, menu (new, open, sample, print, backup).
- Engineer view has two groups in a clear switch: **इंजीनियरिंग** and **साइट**. इंजीनियरिंग shows five segmented tabs, blue when active:
  प्रोजेक्ट, ड्रॉइंग, कंक्रीट और सरिया, सरिये की सूची (BBS), बदलाव और रिपोर्ट. साइट shows आज, काम, मज़दूर, सामान, पैसा.
- At 360–767 px the bottom bar shows the active group: प्रोजेक्ट, ड्रॉइंग, हिस्से, सरिया सूची, और. The group switch stays visible at the top.
- Same language and compact bar on the "आप कौन हैं?" screen. No English buttons above it in Hindi mode.
- The Sample Project must open full: drawings you draw yourself as a simple original plan, members with marks, stages and some done counts, clearly labelled
  "उदाहरण". Give it a floor plan like reference 1 (grid, columns, beams, slabs), original artwork, no reference pixels.

## EV-2 Drawing workspace (after EV-1)
Three columns on desktop like reference 1: sheet list, drawing, selected part. On mobile: drawing first, the part in a bottom sheet.
- Sheet list by category with number, title, revision, and how many parts are marked. Upload stays here.
- Drawing: existing viewer with zoom, pan, fit. **हिस्सा चिह्नित करें**: drag a box (or tap two corners on touch), then pick an existing member or
  add a new one. Marks are saved as page fractions and stay in place at every zoom. Keyboard users can pick a mark from a list.
- A mark shows its label and state with colour **and** an icon or pattern: पूरा, चल रहा, बाकी. Tapping it selects the part.
- Selected part: name, type, size, bars, count, section sketch drawn from its real inputs, stage, done and remaining, buttons
  **बदलें**, **सरिये की सूची देखें**, **आज का काम लिखें**.
- Filters: floor, type, state. Nothing is detected automatically; say so once in plain words.

## EV-3 Members and BBS pages
- Concrete and rebar like reference 2: member list, grouped inputs in cards, live section and elevation sketch, output cards after calculation. Keep every
  existing input, check, warning and the confirm step. Do not change saved results.
- BBS like reference 3: table with drawn bar shapes, totals by diameter, summary. Rows link back to the mark on the drawing.

## EV-4 Progress and reports
- New member links to its default stage: footing → `footing`, column → `columns@floor`, beam and slab → `slab-steel@floor`. The user can change it.
- **काम** shows per stage "12 में से 8 पूरे, 4 बाकी", with remaining concrete and steel, and opens the parts on the drawing. Finishing a stage with remaining
  parts warns and lists them. Hold points stay as they are.
- **आज का काम लिखें** adds a dated count. Undo removes the entry.
- Owner home gets the same line in plain words, without bar details.
- Revisions and reports like reference 4 with real data. The printed report includes marks, progress and the drawing register.

## Order and rules
EV-1 → EV-2 → EV-3 → EV-4, stacked, one issue and PR each, Ready for review. CP-15 runs in parallel. All limits in `TASK-CP-MASTER-PLAN.md`
still apply. For each EV PR: `pnpm verify`, browser test with reload on 390 px and 1366 px, an old project still opens, and JPEG
screenshots of the **real built page with the site header and footer** at 390, 768 and 1536 px, light and dark, Hindi. Put the screenshot beside the
reference in the PR and list every difference.

## CP-16 3D view (idea recorded 22 Dec 2026, not assigned)
Rajeev asked for a 3D wireframe from plan and section: rotate, zoom, measure. Prototype checked by Claude with the test house: plain canvas, no new
library, works on a phone.
- **Build it from confirmed data, not from the picture.** Needs, besides member sizes: grid lines with spacing, each piece's position, floor levels,
  beam level and foundation depth. Missing values are asked, never guessed.
- Same members, marks, stages and progress as the drawing, so colour shows done, running and pending.
- Measuring uses exact stored coordinates and snaps to corners. Measuring on a scan or photo is a different thing and is never mixed with it.
- It must show clashes and disagreements. In the test house it exposed beam B4: 4270 mm in the schedule, 4160 mm between the columns.
- Limits of version 1: rectangular columns, straight beams, flat slabs. No stairs, slopes, curves or DWG/IFC files.
