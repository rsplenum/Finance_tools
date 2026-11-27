---
name: home-plan
description: How a home's rooms are sized, laid out and drawn as a plan - floors, the entrance, terraces, names, moves. Use before touching engine/layout.ts, drawing.ts, Drawn.tsx or a room's size.
---

# Home plan

Rahul's review of 27-11-2026 (NEW4 points 10 to 17) on a four-floor house: a balcony on the ground floor, upper floors half empty ("plain erroneous and amusing to our users"), no entrance, room numbers jumping across floors. Each was a plan no person would draw. A plan is read in a glance by someone who has lived in homes all their life: it must look like one before it looks clever.

## What a plan must be

1. **Every priced floor area is drawn as something**: a room, a passage, a stair, or an open terrace marked as one. No blank inside the outline. The rooms are sized floor by floor (D-UX-396), so each floor's rooms add up to its own plate, not a share of the whole house.
2. **Floors fill from the ground up**, each upper floor standing on the one below; a room past the floor below is a broken rule, said in plain words.
3. **The ground floor has a sit-out or porch at the main door; balconies only upstairs.** A flat has its balcony; a house's ground floor never does.
4. **The entrance is drawn**: the main door on the road side, with its swing, and an "Entrance" arrow from the road (a house) or the building's lobby (a flat) at the foot of the page. The plan is turned so the road is at the bottom.
5. **Rooms are numbered floor by floor**, ground first; one name per kind of room on the plan ("Bath", never "Bath" and "Bathroom").
6. **A room moved takes what belongs to it**: a bedroom swapped takes its own bathroom, the two as one block. Moving a room never changes the price.
7. **A rule the rooms cannot keep is said, never hidden**: the plan names it in plain words ("Bathroom 4 stands past the floor below"). Layouts known to break one are listed in `KNOWN` in `tests/layout.test.ts`, each with why.

## How it is built

- Sizes come from the engine (`engine/architect.ts`, checked a second way by `engine/architect-check.ts`); the layout (`engine/layout.ts`) only places them. Its rules and figures are in `engine/data/layout.json`, each with its source.
- The layout is a search: several tunings, each a beam of candidates, keeping the plan with the fewest broken rules (`check`). A new rule goes into `check`, so the search steers by it; a message starts "The", "A" or a room's name.
- Big homes take seconds (a 5-bedroom house on three floors with every extra, about 7 s): the layout runs in a web worker, never on the page's thread. Time the extreme cases after a change.
- The drawing (`site/src/estimate/drawing.ts`) turns the layout into marks; `Drawn.tsx` shows them. What we assumed is one block: the plan across the top, the rest in columns with hairlines, no islands of cards, no reasons tap; the plan opens full screen.
- Never call the tool, a page or a plan an architect's (rule 21).

## Before handing over

- Run `npx vitest run tests/layout.test.ts tests/drawing.test.ts tests/architect.test.ts`.
- Look at the plans, not just the tests: a 1 RK flat, a 2 BHK flat, a 5 BHK house on four floors, an extension and a renovated part, at 390 and 1440 px, light and dark. Ask of each: would a family recognise this as a home? Where is the door? Is any floor half empty?
