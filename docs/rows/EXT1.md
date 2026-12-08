# EXT1 (done, 08-12-2026): how much work, the parts people ask for alone

Rahul, ledger UX-27 (07-12-2026), on top of UX-26.2's four tiers a kind. Size M, effort high. Skills: money-maths-checks,
show-dont-tell, smooth-flow, walk-and-space.

## What it does

- **The four tiers stay** as UX-26.2 built them, each taking in the one before, the third the kind's own list.
- **Then "Or a part alone"**, closed under the four on the verdict and in Professional's box, a row each with its bar on
  the four's scale, the part taken in ink and the reading naming it ("Cabinets and wardrobes at Premium: about …"):

| Part | Sections | Kinds |
|---|---|---|
| Furnishing and fittings (the photo's items, in our words) | kitchen, piped gas, wardrobes, lights and decoration, appliances, TV/fridge/computer, furniture, soft furnishings, bore well and solar | all |
| The building work alone (everything else) | structure, civil, waterproofing, outside walls, lift, floors, walls, ceilings, bathrooms, doors, electrical, plumbing, outside works, water, smart home | all |
| Decoration | civil, walls and paint, ceiling, lights and decoration, soft furnishings | renovation, interiors |
| Cabinets and wardrobes | kitchen, wardrobes | renovation, interiors |
| Appliances | appliances, TV/fridge/computer | renovation, interiors |
| Kitchen and appliances | kitchen, piped gas, appliances, TV/fridge/computer | renovation, interiors |
| Furniture and appliances | furniture, soft furnishings, appliances, TV/fridge/computer | renovation, interiors |

  A bare-shell flat and a semi-finished one made ready are interiors' own tiers ("From a bare shell", "Furnished").
- **Four new sections**, so the photo's items can be taken apart from the building work: Piped gas; Lights and decoration
  (the light fittings, chandeliers and feature walls, out of Electrical and Walls); Bore well and solar (a house's);
  TV, fridge and computer. Each starts off where the kind's own list leaves it off.
- **New dated, sourced rates** (`engine/data/library/`, checked 08-12-2026 on the pages themselves): TVs of 43 and 55
  inches and a premium 55 (Reliance Digital, Vijay Sales), single and double-door fridges, a laptop; a piped gas
  connection (MNGL, MGL and IGL's charges, mostly a refundable deposit); a 400 ft bore well as a set (drilling, casing,
  head; a cost guide that calls its rates indicative); a 1 HP submersible pump set (Crompton's own prices, the rest from
  the same guide); a 3 kW on-grid solar plant before the PM Surya Ghar subsidy. AC and chimney had rates already.
- **Said as assumed** (rule 14): a house with the bore well and solar on gets a row "A 400 ft bore; 3 kW of solar", its
  sizes read from the library's sets; an extension only the solar.

## Second computations

- `tests/extent.test.ts`: for a new house and an extension, every tier and part is the sum of its sections in the run
  with every section on; for every kind, the building work and the furnishing and fittings, run apart, add up to the
  fourth tier (a flat's sections are not independent: demolition goes with the floors and bathrooms redone, and a
  bathroom's walls are painted above old tiles unless retiled). Each new item worked by hand from its range and Pune's
  factor (bore well 63,500 × 0.9154 = 58,129.62; pump 21,950 + 97,425 × 0.9154 = 1,11,135.49; solar 1,77,135.15).
- Every run is also worked by `architectCheck`, as every estimate is.
- An estimate saved before this row keeps its total to the paisa: the engine before it (9b5cc82), run on each tier's
  switches as a draft saved them then, against this one (the review's one MUST). A saved estimate has no switch for Lights
  and decoration, so it follows Electrical, where the light fittings were (`follows` in `engine/data/architect.json`).

## Carried

From the one review (SHOULD, then MINOR), for a later row:

- An extension's "Fully fitted" words name a bore well it does not price: the four tiers need `meansBy`, as the parts have.
- Changing the floors after taking a part switches the lift on by its default (a part's switches are written for the
  floors of the time), and no tier is marked.
- "Decoration" names wallpaper, which no template prices; feature walls are priced only from Luxury.
- The pump set hangs a 1 HP pump on 400 ft of pipe and 122 m of cable: check the hanging depth or the pump's size against
  its source.
- The bore well and solar are one switch: a house on city water cannot take solar alone.
- The papers and the reading never name the part taken: the PDF still says "Estimate of cost of construction", a cost a
  sq ft of built-up area, the stages and the house's assumptions, and not what the part leaves out.
- Professional shows the parts open, eleven cards for a flat at 390 px; at 1440 px the seventh card spans both columns.
- "The building work alone" leaves out the kitchen platform and sink and every light fitting, which a civil estimate
  usually takes in.
- MINOR: the piped gas charge (mostly a refundable deposit) and the solar quote take the city factor; "Appliances" says
  "each fixed and connected" of a laptop; in Professional the "Assumed" line sits under the parts; a whole-flat
  renovation's "Kitchen and appliances" prices no plumbing or wiring, while the kitchen-only work does.

## For Rahul

- Saved drafts that moved the walls or electrical sliders no longer move the light fittings or feature walls: those are
  Lights and decoration's now, with a slider of its own. For the same reason "Just painting" no longer counts
  feature walls at levels 4 and 5: they are decoration.
- "Shell and services" and "Kitchen and baths" no longer count the light fittings (they are Lights and decoration's), and
  "Fully fitted" now takes in piped gas, the TV, fridge and computer, and a house's bore well and solar. An estimate saved
  at one of those keeps its total and marks no tier until one is taken again.
- The bore well and solar rates come from cost guides that call them indicative; a driller's and an installer's quote
  replace them. Piped gas is mostly a refundable deposit, and only where the city's gas network reaches.

## End

- Merged (#437): the four tiers, then "Or a part alone" with seven parts; four new sections with dated, sourced rates;
  a saved estimate keeps its total to the paisa.
- Carried: the nine above, from the one review (eight SHOULDs, the MINORs as one).
- For Rahul: the three points above (tiers no longer count the lights; bore well and solar indicative; piped gas a
  deposit); open the estimate's "How much work" at 390 and 1440 px and say whether it is better; done is his word.
