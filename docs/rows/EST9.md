# EST9: the construction estimate for a factory shed (UX-20.1)

Rahul, 06-12-2026: "Add construction estimate for factories as well." Built into the estimate's walk (D-UX-435): Simple asks five things (the work, the city, the shed's floor area, how many will work in it, the level) and assumes the rest from `engine/data/architect.json` `factory` (2026-12-13), each with its reason; Professional adds the height to the eaves (7 m) and the shed's width (twice as long as wide), each Assumed, Yours when typed, Put it back. The shed has no Rooms step.
The engine sizes the shed in `engine/factory.ts` (`shedOf`, `measureFactory`) and works every quantity again by loops in `engine/factory-check.ts`, which `architect-check.ts` hands a factory to; rates in `engine/data/library/industrial.json` (17 families, 22 sources). Held by `tests/factory.test.ts` (20,000 sq ft for 60 workers, Bengaluru, Premium: ₹1,75,83,990.64; 2,00,000 sq ft for 1,000 workers).
Left for EST9b: the shed's drawing (`drawn` is absent for a shed), the labour rates for concrete and brickwork (said as left out of the total), and level names written for homes.

## EST9b (13-12-2026)

Merged: the shed drawn under The shed, a plan (plot, spans, frames and columns, side shutters, office strip, latrines, entrance) and a cut (eaves, ridge, a person for scale) from the engine's `Shed` (`site/src/estimate/shed-drawing.ts`); brickwork labour priced at ₹1,000 to ₹1,600 a cum (HouseYog, 14-04-2026); level names and the work step's why read for a shed; the floor capped at 1,00,000 sq m in the engine (`factory.plan.maxSqm`); the office strip paved when amenities are off, in the engine and its check; the too-big area and the level-up words read for a shed or building; the frame's erection named as a check, not priced; the rebar comment at 8 mm at 200 mm. The anchor case is now 28 lines, ₹1,77,37,194.48 (was ₹1,75,83,990.64; + brickwork labour 120.67 cum × ₹1,269.61 = ₹1,53,203.84).
Carried (EST9c): concrete labour still unpriced (no dated per-cum source found; said as left out); latrines for men and women apart (Factories Rules); industrial paving and plain WCs at the top levels; one outside worked case for the shed; "supplied and fixed" read for a labour-only line.
For Rahul: nothing to decide.
Review (one fresh agent, 13-12-2026): the one MUST fixed, a narrow shed's words ran past its plan (margin now taken for the widest; `tests/factory.test.ts`, "no word runs past the drawing"). Carried to EST9c, SHOULD: the page's too-big bound in sq ft (10,00,000) sits below the engine's 10,76,391, so the engine's own words never show (`plan-state.ts` `tooBig`); concrete labour unpriced; the level names (Luxury, Bespoke) still a home's, only their hints read for a shed; the ridge height worked on the page, to come from `Shed`. MINOR: level 5's hint says "the top ranges of each" where only the floor changes from level 4; the plan's note says "the road at the bottom" with the site off; the cut's person small at 390; the slab and brick drawn thicker than scale so they show, the brick outside the slab; the footings comment's sum reads 4,874.4 by eye; "the floor and workers" to read "the floor area and workers".

## EST9c (13-12-2026)

Merged:
- Latrines for men and women apart (the Model Factories Rules, DGFASLI, rules 44, 47 and 48): women one latrine per 25 throughout, men one per 25 up to 100 then one per 50, urinals for the men alone; one worker in five taken as a woman until a count is given (`factory.women`, a stated assumption with its reason).
- The yard paved with 80 mm interlocking pavers (`ind-paving`, `pv-heavy-80`, ₹39 to ₹60 a sq ft, IndiaMART, 13-12-2026) and plain WCs at every level (`maxLevel: 1`) in place of a home's sandstone and smart WCs. The anchor case falls from ₹1,77,37,194.48 to ₹1,54,62,212.64, each delta worked by hand in `tests/factory.test.ts`.
- Footing labour counted on the footings and plinth beam alone (`fac:footwork`); the slab's laying is its own line.
- A labour-only line reads "labour only", not "supplied and fixed" (`engine/library.ts`, by its name or spec).
- The review's SHOULDs: the page takes a shed up to 1,00,000 sq m (`mostFor`, plan-state.ts); levels 4 and 5 are Insulated and Heavy duty for a shed (`levelName(n, kind)`); the cut's ridge comes from `Shed.ridge`.

Carried (EST9d): one outside worked case for the shed (none found: Rahul's fictional case or a public example); concrete labour still unpriced (HouseYog, 06-03-2026, quotes RCC labour only per sq ft of built-up area, ₹180 to ₹300, which does not carry over to footings).
For Rahul: nothing to decide; a fictional shed of your own, worked at home, would close EST9d.

## EST9d (13-12-2026)

Merged:
- The outside worked case: the engine run at the inputs of public worked examples, each quoted with its page in `tests/factory.test.ts`: 1 cu m of M20 (8.064 bags, 0.42 cu m of sand, 0.84 of aggregate) and 1 cu m of brickwork in 1 : 6 (500 bricks, 62 kg of cement, 0.26 cu m of sand), civilsir.com; the 8 mm bar, 8² ÷ 162 = 0.395 kg a m, dailycivil.com; the anchor shed's cement worked from the pages' figures a cu m agrees with the engine and its check.
- The footings' labour priced (civilsir.com, updated 02-01-2024): concreting at ₹1,250 to ₹1,400 a cu m (`lb-concrete`) and bar bending at ₹7 to ₹12 a kg of every bar (`lb-barbend`, its own line); digging the footings, the bed under them, filling back and shuttering named as left out; the plinth beam taken at the footing rate, said. The anchor case is 30 lines, ₹1,56,54,400.01 (was ₹1,54,62,212.64; + ₹78,845.25 + ₹1,13,342.12).

Carried: a whole fictional shed of Rahul's, worked at home, would still be the stronger check (the pages check the formulas a cu m, not the shed's layout); the footings' digging, bed, backfill and shuttering unpriced (the engine measures no dig volume; civilsir puts excavation at ₹354 to ₹424 a cu m); the plinth beam at the footing rate where civilsir's beam rate is ₹1,750 to ₹2,100 (about ₹11,091 less on the anchor shed); the outside-case test's 62 kg checked to 0.5 kg; the labour rates come from one page last updated in January 2024 (its brickwork rate, ₹26 to ₹32 a sq ft of a 230 mm wall, sits within HouseYog's 2026 range by the cu m).
For Rahul: nothing to decide.
