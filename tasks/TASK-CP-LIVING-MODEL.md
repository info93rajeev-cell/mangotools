# CP-17 Living model: see, mark, plan and share the work

Asked by Rajeev, 22 Dec 2026. Prototype: `docs/construction-planner/living-model/prototype.html.txt` (rename to .html to open) (test house, plain WebGL, no library).

## What the user gets
1. Upload plan and sections. The app finds the parts and the person confirms them.
2. The house is divided into **level → room → trade**. A person opens only their share, for example ground floor, toilet, plumbing.
3. A perspective view shows the real state: bars, wet concrete, brick, plaster, paint, floor, doors, conduits, pipes. A second look shows done, running and pending colours.
4. Tap a part: next step, date, who, note, photo, "do tomorrow". Every entry stays as history.
5. Share today and tomorrow for that section.

The drawing stays the reference. The model is the working page.

## Rules
- One part list feeds the drawing, model, quantities and schedule. Progress is never entered twice.
- A part moves one step at a time. Undo adds or removes only the last entry.
- **Order guards.** No plaster before conduits and boxes are fixed and pipes have passed the pressure test. No masonry before the slab above is deshuttered. No floor base or finish before the pipe test. The engineer can pass a guard with name and reason, except prop removal (#473).
- Positions, heights and sizes come from drawings or are asked. A guessed part is dashed and marked "not confirmed".
- Owner sees plain words. Engineer sees sizes, circuits, codes and tests.
- MEP values in the prototype are samples, not design advice.

## Steps per trade
| Trade | Steps |
|---|---|
| Column, beam, footing | bars and formwork, cast, cured |
| Slab | formwork, bars, cast, deshuttered |
| Wall | masonry, plaster, paint |
| Floor | waterproofing or base, tile |
| Door, window | frame, shutter and hardware |
| Electrical: light, power, AC circuits, DB, earthing | conduit and boxes, wire, fittings and test |
| Plumbing: cold, hot, waste, soil, vent, rain, tank | pipe, pressure or water test, fixtures and leak test |

Electrical parts carry circuit no., wire size, breaker, height and test readings. Plumbing parts carry pipe type, size, slope, test pressure and duration.

## Build order
| Task | Work | Lane |
|---|---|---|
| LM-1 | Contract: `Part` (id, trade, type, level, rooms, steps, box, source mark, confirmed) and `PartLog` (step, date, by, note, photo id, planned date). Migrates `memberLinks`. | Claude |
| LM-2 | **Find parts in CAD PDFs without AI**: read text and position, match marks (F, C, B, S, D, W), ignore the schedule table, propose marks, person confirms. | Codex |
| LM-3 | Levels and rooms from the plan; grid, wall lines and openings confirmed by the person. | Codex |
| LM-4 | Model viewer in the app, from the prototype. 45 fps on a mid-range phone with 1,500 parts. List view for people who cannot use the 3D view. | Antigravity |
| LM-5 | Electrical and plumbing parts, templates per room and test records. | Codex + Antigravity |
| LM-6 | Tomorrow's plan, history, photo, share as text and PDF. A shared live link needs a server and login (CP-12). | Antigravity |
| LM-7 | AI for scans and photos: same proposals, person confirms. Needs provider, budget and consent text. | later |

## Checked so far
LM-2 idea, with pdf.js on the test house: S-02 gave all 16 marks on the plan (12 beams, 4 slabs), plus one copy of each mark from the schedule table, which must be removed. S-01 gave all 9 footings and 9 columns the same way. Scans and photos have no text, so they need LM-7 or marking by hand. Drawings exported with text as lines also have none.

Accept LM-2: 16 of 16 on S-02, 18 of 18 on S-01, none from schedules, all unconfirmed until accepted.
