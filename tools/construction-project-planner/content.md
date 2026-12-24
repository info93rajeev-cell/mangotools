---
lastReviewed: 2026-11-29
example: 001-residence-g3
---

## How to use

The planner has two views of one project. Choose **Homeowner** for simple language, or **Engineer / contractor** for technical detail. You can switch at any time, and every page is available in Hindi and English.

1. Press **See a sample house first** to look around, or start your own project with its name, floors and start date.
2. **Today** lists the work of the day in order, what needs attention and the next hold point.
3. **Work** holds the stages from site preparation to handover. Each stage has its checks. A pour waits for its steel check, and props stay until their minimum days have passed.
4. **Labour**, **Materials** and **Money** keep attendance, wages and advances, receipts and stock, expenses, contractor stages and what is still owed.
5. **Drawings** keeps PDF and image sheets. On a CAD-made PDF the planner can read part names and printed schedules, and you confirm each value. A DXF file can become a floor in 3D. It cannot read photos or scans.
6. In the engineer view, **Concrete & Rebar** and **BBS & Quantities** work out concrete volume, steel weight and the bar bending schedule for footings, columns, beams and slabs.
7. Print or share a work slip, a weekly report or the project report. Download a backup file regularly: the project is stored only in your browser.

## Method

Concrete volumes are derived from strict geometric dimensions:
- Rectangular footings and slabs: length × width × depth.
- Columns and beams: length × width × depth (or height) × same-size member count.

Reinforcement cutting lengths and bar bending schedules adhere to Indian Standard specifications:
- Method A (IS 2502:1963): Uses code bend allowance B and hook allowance H (Table II) with factor k based on steel grade, and applies Cl. 5.1.1 rounding to the next greater whole 25 mm.
- Method B (Site Practice): Uses empirical bend deductions (1d for 45°, 2d for 90°, 3d for 135°, 4d for 180°) and net cutting lengths without arbitrary length roundups.
- Unit weight of reinforcing steel: Computed using the standard density formula w = d² / 162.2 kg/m derived from steel density (7850 kg/m³).

Every calculated value traces back to its member definition and calculation method. Older project revisions are preserved as immutable snapshots, enabling accurate quantity delta tracking across revisions.

## Worked example

For an isolated footing (F1) with length 2000 mm, width 1500 mm, depth 400 mm, clear cover 50 mm, and 12 mm bottom mesh bars at 150 mm c/c:
- Concrete volume: 2.0 × 1.5 × 0.4 = 1.200 m³.
- Mesh X rebar (11 bars, cut length 2.050 m under IS 2502 Method A k=3): total length = 22.550 m, weight = 20.024 kg.
- Mesh Y rebar (14 bars, cut length 1.550 m under IS 2502 Method A k=3): total length = 21.700 m, weight = 19.270 kg.
- Total footing rebar weight = 39.294 kg.

## FAQ

### What are the stages of house construction?

Site preparation and layout, excavation, foundation, plinth, columns, beams and slab for each floor, brickwork, wiring and plumbing inside the walls, plaster, waterproofing, flooring, doors and windows, painting and handover. The planner lists them in order with the checks for each one.

### Can a homeowner use it without a civil engineer?

It helps an owner follow the work, record money and ask the right questions. It does not replace an engineer: structural design, steel checks, prop removal and safety decisions need a qualified engineer on site.

### Can I track labour attendance and payments?

Yes. Mark attendance for each worker, record advances and wages, and see what is still owed to workers, shops and the contractor.

### Is the construction planner free, and is it in Hindi?

It is free during the beta, with no sign-up. The whole planner works in Hindi and in English.

### Is my project data or drawing files uploaded to any server?

No. Construction Project Planner operates 100% locally on your computer inside your web browser. No project details, dimensions, structural members, or drawing files are ever sent to an external server or cloud service.

### Which drawing file formats are supported?

PDF and image drawings (PNG, JPEG, WebP), and ASCII DXF files for a floor in 3D. DWG files cannot be opened, so export the sheet to PDF or DXF first.

### What happens if I close my browser or clear browser data?

All project data and drawing attachments are stored in your browser's local IndexedDB database. While data persists across browser sessions and tabs, clearing browser website data will remove locally saved projects. Use the Export button to save a local project file (.json) backup to your computer at any time.

### Which calculation methods are available for rebar cutting length?

The planner supports both Method A (IS 2502:1963 code allowance and 25 mm rounding) and Method B (standard site practice bend deductions). Each Bar Bending Schedule row explicitly displays which method was applied.

### Does this replace an engineer's certified structural design?

No. Quantities and Bar Bending Schedules generated by this planner are estimation and planning aids. Structural sizing, reinforcement detailing, and final construction quantities must always be reviewed and approved by a qualified licensed structural engineer.

## References

- IS 456:2000 Plain and Reinforced Concrete - Code of Practice (Bureau of Indian Standards).
- IS 2502:1963 Code of Practice for Bending and Fixing of Bars for Concrete Reinforcement.
- IS 1786:2008 High Strength Deformed Steel Bars and Wires for Concrete Reinforcement.
