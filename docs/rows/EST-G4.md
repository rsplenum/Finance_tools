# EST-G4: a house of five floors (G+4) in the estimate

The row: Rahul, 04-12-2026: "build EST-G4: a G+4 house in the estimate, with sourced lift and five-storey rates" (ledger UX-8.5: "estimate: 2 BHK, 3 BHK, 4 BHK, luxurious, ground plus 4"). M, high.

**Deliverable.** On the estimate, "How many floors" offers G+4. A new house of five floors is counted with one lift and more steel, the lift is drawn in each floor's plan and in the cut, and a worked example loads it: the Delhi NCR house on five floors, with a lift.

## What was built
- **Floors**: `FLOORS` goes to five; six is still refused ("How many floors"). An extension's one or two floors on top are untouched: no lift, no tall-house steel. No new question (rule 17): the lift follows from the floors.
- **The lift, a rule** (`engine/data/architect.json`, `house.lift`): from five floors, one lift for 6 persons in a well 1.9 × 1.7 m beside the stair's landing on every floor, entrance 0.7 m, pit 1.35 m, overhead 4.2 m (IS 14665 (Part 1):2000, Tables 1 and 1A). Why five: the Model Building Bye-Laws 2016 call a building above four storeys, or of 15 m and more, a multi-storeyed (high-rise) building and ask for lifts in those of 15 m and above (cl. 11.9). The well's footprint comes off each floor's carpet area, its walls are counted with the stair's, and it rises under the stair's cabin on the terrace.
- **The lift, a price** (`engine/data/library/outside.json`): Basic and Standard take the basic lift, Rs. 10–18 lakh; Premium and above the premium one, Rs. 25–40 lakh (Construction Estimator India, 28-02-2026, a lift of 6 to 8 passengers for four floors; checked against Nibav's price page). Supply by its maker, GST at 18% on top, not scaled by the city: Rs. 16,52,000 and Rs. 38,35,000 at the middles. Its own section, "Lift", with its own slider; switched off, the well stays and the page says so.
- **Steel** (`house.tall`): 5.25 kg a sq ft from five floors, in place of 3.5: the middle of HouseYog's 4.5–6 kg for three storeys and above. A cost guide's worked G+4 counts 3.5–4 kg, so this errs high, said in the rule's why.
- **A flag that decides**: a five-floor house is a high-rise under the model bye-laws: the city's own rules on height, setbacks, fire safety and the structural design decide what may be built, and none of those works is priced beyond the lift and the steel.
- **Drawn**: the layout (`engine/layout.ts`) puts the lift beside the stair's landing on every floor, its door onto the landing; the plan draws it as a crossed box named Lift, the cut as a well from its pit to above the top floor.
- **Worked by hand** (model-worked until Rahul confirms): `tests/architect.test.ts` (a five-floor house of 3,500 sq ft in Pune: outline, carpet, the lift at each level, steel 19,193.27 kg against 12,673.83 kg at four floors, walls, flags, the second computation line by line), `tests/estimate-examples.test.ts` (the Delhi NCR example: Rs. 1,30,08,486.54 at Premium, each level pinned), `tests/layout.test.ts` and `tests/drawing.test.ts` (the lift on every floor, in the cut, never at four floors).

## Carried
- Fire safety works for a high-rise (a second stair, wet risers, a fire lift where the city asks) are flagged, not priced: needs a sourced rule per city.
- A large G+4 home (a 5 BHK of 4,500 sq ft) leaves its upper floors part open terrace with a passage: the rooms-to-floors rule and a room list that tops out at 5 BHK; a home of more rooms is HOUSE's.
- The lift's maintenance contract and a power backup for it are not priced.

From the one review (#379; its MUST, the Structure tile showing 3.5 kg of steel on a five-floor house, is fixed, the tile now reads the engine's `steelFor`):
- SHOULD: a five-floor home needs four bedrooms to fill its floors: a 3 BHK of 3,500 sq ft leaves the fourth floor an open terrace, a 2 BHK of 3,000 three such floors (the old rooms-to-floors rule, flagged; G+4 makes it common).
- SHOULD: a stair dragged to the plan's foot takes the lift 1.7 m past the frame (`engine/layout.ts`, the frame holds only the stair).
- SHOULD: the premium lift's description ("gearless machine, a finished car and automatic doors") is ours, not the source's, and prints on the bill.
- MINOR: the five sits twice (the section's `floors` and `lift.from`) with no test tying them; `architect.json`'s date still reads 03-10-2026 though the lift was read on 04-12-2026; "five" and "6 persons" are typed in the lift's reason, not read from data; "the outer walls and stairs take more than half" leaves out the lift; the lift's price is the source's four-floor range, with nothing added for the fifth stop (errs low, said in its note).
- Not checked by the review: the bye-laws' clause numbers and the IS table (no page fetched); they were read from the documents when the rule was written.

## For Rahul
1. **Steel for G+1 to G+3 stays 3.5 kg a sq ft.** HouseYog's rule of thumb steps up with storeys (G+1 3.5–5, three and above 4.5–6); only the five-floor house was moved, as the row asked. Say if the lower houses should step up too: it raises every G+2 and G+3 estimate.
2. **The lift's price is a cost guide's range**, not a maker's quote (class 4 source). A maker's price list would firm it up. At Premium the lift is about 29% of the example's total.
3. **The worked figures are model-worked**: the Pune and Delhi NCR five-floor cases, for your check at home.
