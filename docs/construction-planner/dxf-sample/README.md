# DXF sample

`plan-1365.dxf` is an AI-generated ground floor plan and section (R12, 1 unit = 1 foot). It is test input only and must not be built.

`expected-model.json` was made from its lines by hand-written rules and checked by eye in the 3D tab: 8 rooms, 11 walls, 15 doors and windows, 1 slab. Millimetres, z above the floor. Not in the file and therefore assumed: door height 7 ft, ventilator sill 5 ft, slab outline.

Known faults in the drawing, useful for checks:
- The front of the porch is a closed wall, so there is no way in from the road.
- The common toilet has no window or ventilator.
- Stairs in the section have a 5.6 in tread and 8.4 in riser. The plan shows a tread of about 9.6 in.
- Written room sizes are nominal. Living room says 23 x 14 ft, the clear size is 22 ft 0.75 in x 13 ft 0.75 in.
- No columns, beams or structural sheet.
