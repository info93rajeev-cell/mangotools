---
lastReviewed: 2026-11-29
example: 001-residence-g3
---

## How to use

1. Choose **New project** or **Open saved project**. Wait for the project to open, then enter its name, location and other overview fields. Use a separate project for each independent quantity scope: the site/portion label does not filter member totals.
2. In **Upload Drawings**, select an actual PDF, PNG, JPEG or WebP file (maximum 15 MB each), enter its sheet number/title and attach it. **Drawings & Scope** displays the saved file with PDF page and zoom controls. Preview zoom is not a measurement scale; dimensions are entered manually.
3. In **Concrete & Rebar**, choose footing, column, beam or slab. Enter drawing dimensions in millimetres, grades, counts, bars, spacing and cover. Explicitly choose a supported cutting method and its required bend factor or hook extension; confirm the inputs before calculation. No dimensions are extracted automatically from drawings.
4. Calculate and save to create a new revision. Editing or removing a saved member creates another revision and retains earlier snapshots. **BBS & Quantities** displays saved schedules, shape dimensions, diameter/grade/member totals and CSV download for the selected revision.
5. Use **Revisions & Reports** to compare saved member inputs and quantity changes. Header **Print / Save PDF** prints the current saved revision through the browser's print dialog; the CSV selector can export an earlier revision.
6. Use **Share** to export a project JSON backup. Enable the drawing-content checkbox to include the actual files; the complete bundle is limited to 25 MB. Without that checkbox the backup contains drawing references only. Import offers explicit copy or replace when the project already exists.
7. For a reference-only imported drawing, open **Drawings & Scope**, select the sheet and choose **Reattach selected drawing file**. This restores the file under the same sheet identity. Save a file-inclusive backup separately before clearing browser data or moving devices.

The sample project is demonstration data and does not contain the referenced drawing files. The workflow is local quantity planning; it does not provide CAD takeoff, independent multi-portion filtering, structural sizing, cutting-stock optimization or an engineering approval system.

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

### Is my project data or drawing files uploaded to any server?

No. Construction Project Planner operates 100% locally on your computer inside your web browser. No project details, dimensions, structural members, or drawing files are ever sent to an external server or cloud service.

### Which drawing file formats are supported?

The tool supports vector PDF and image drawings (PNG, JPEG, WebP). DWG CAD files are proprietary binary formats and cannot be read without external server processing or heavy plugins; please export CAD sheets to PDF or high-resolution raster images before attaching them.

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
