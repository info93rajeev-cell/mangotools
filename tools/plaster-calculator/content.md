---
lastReviewed: 2026-11-29
example: 001-wall-4x3-m
---

## How to use

This plaster calculator works out the plaster area and application volume for a wall, ceiling, or
general rectangular surface — a practical plaster quantity calculator for site engineers, contractors,
masons, and quantity surveyors.

1. Choose the surface type and the unit your dimensions are in. Changing a unit converts the values you
   already typed.
2. Enter the surface's length and height or width, and the number of same-size surfaces.
3. Add each door, window or other unplastered area with its width, height and quantity.
4. Enter the plaster thickness (in mm or inches) and a wastage allowance.
5. To also estimate bags, choose a material estimate and enter the yield or coverage **printed on your
   plaster product**.
6. Choose 2, 3 or 4 decimal places for decimal inputs and results, then read the plaster volume, net area,
   bags when you supplied product data, assumptions and working. Copy or print the result.

## Method

- Gross area = length × height or width × number of surfaces.
- Openings = Σ(width × height × quantity), deducted from each surface. Openings that equal or exceed the
  surface are rejected.
- Application (wet) volume = net area × thickness.
- Volume including wastage = application volume × (1 + wastage % ÷ 100).
- Bags, from your product's yield = volume including wastage ÷ yield per bag, **rounded up**.
- Bags, from your product's coverage = volume including wastage ÷ (coverage per bag × the thickness that
  coverage is quoted for), **rounded up** — so a thicker coat correctly needs more bags.

Unit conversions are exact (1 inch = 25.4 mm, 1 foot = 0.3048 m, 1 ft² = 0.09290304 m², 1 ft³ =
0.028316846592 m³). Calculations keep full internal precision; the decimal-place control changes only
accepted wastage precision and decimal result presentation. Whole bags remain whole numbers.

**Why no universal bag figure?** Cement-sand render, gypsum plaster, skim coats and ready-mixed bagged
plaster have different densities, yields and water demand. Rather than assume one density or bag size for
all of them, this calculator estimates bags only from the yield or coverage your own product states.

This calculator does not calculate a cement/sand material breakup, a mix ratio, water quantity, labour,
scaffolding, curing, a bill of quantities (BOQ), or a final billing quantity.

## Worked example

A 4 × 3 m wall with one 1 × 2 m door, 12 mm plaster, no wastage, volume only:

## FAQ

### How do I calculate plaster quantity?

Enter the surface size, the openings and the plaster thickness. The calculator multiplies the net area by
the thickness to give the application volume, then adds your wastage allowance.

### How many bags of plaster do I need?

Choose a bag estimate and enter the figure from your product — either the wet yield per bag, or the area
one bag covers and the thickness that coverage is quoted for. The calculator rounds up to whole bags.

### Why doesn't it calculate cement and sand?

The split depends on the mix, the dry-volume allowance and site practice, and these vary. This tool keeps
to the geometric plaster volume and product-stated bag yields rather than presenting a disputed factor
as fact.

### What plaster thickness should I enter?

Your project's specified average thickness. 12 mm is only a starting value — internal and external work,
and different plaster systems, use different thicknesses.

### Should I deduct doors and windows?

Yes. Add each one as an opening row; the total is deducted from every identical surface.

### Can I use this for final billing?

No. This is an estimation aid for planning and quantity checks, not a final billing quantity or a
certified bill of quantities. Actual plaster quantity can vary due to wall unevenness, surface
preparation, thickness variation, site cutting, and measurement rules — verify plaster thickness, surface
dimensions, openings, and wastage before purchase, billing, or construction.

### How do I calculate plaster in square feet and square metres?

In metres, a 4 × 3 m wall less a 1 × 2 m door is 10 m² net, which at 12 mm thick is 0.120 m³ (120 litres). In feet, a 12 × 10 ft wall less a 3 × 7 ft door is 99 ft² (9.20 m²), which at 12 mm thick is 0.110 m³ (110.37 litres, or 3.90 ft³).

## References

- Rectangular area and volume: length × width × thickness (SI, general geometry).
- International yard and pound agreement (1959): 1 inch = 25.4 mm and 1 foot = 304.8 mm exactly.
