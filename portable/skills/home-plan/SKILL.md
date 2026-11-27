---
name: home-plan
description: How a home's rooms are sized, laid out and drawn as a floor plan - floors, the entrance, terraces, room names, moving rooms. Use before building or changing any floor plan a user sees.
---

# Home plan

An owner's review of a four-floor house plan found a balcony on the ground floor, upper floors half empty ("plain erroneous and amusing to our users"), no entrance, and room numbers jumping across floors. Each was a plan no person would draw. A plan is read in a glance by someone who has lived in homes all their life: it must look like one before it looks clever.

## What a plan must be

1. **Every priced floor area is drawn as something**: a room, a passage, a stair, or an open terrace marked as one. No blank inside the outline. Size the rooms floor by floor, so each floor's rooms add up to its own plate, not a share of the whole house.
2. **Floors fill from the ground up**, each upper floor standing on the one below; a room past the floor below is a broken rule, said in plain words.
3. **The ground floor has a sit-out or porch at the main door; balconies only upstairs.** A flat has its balcony; a house's ground floor never does.
4. **The entrance is drawn**: the main door on the road side, with its swing, and an "Entrance" arrow from the road (a house) or the building's lobby (a flat) at the foot of the page. Turn the plan so the road is at the bottom.
5. **Number rooms floor by floor**, ground first; one name per kind of room ("Bath", never "Bath" and "Bathroom").
6. **A room moved takes what belongs to it**: a bedroom swapped takes its own bathroom, the two as one block. Moving a room never changes the price.
7. **A rule the rooms cannot keep is said, never hidden**: name it in plain words ("Bathroom 4 stands past the floor below"), and list in the tests the layouts known to break one, each with why.

## How to build it

- Sizes come from the deterministic calculation, checked a second way; the layout only places them. Keep its rules and figures in a dated data file, each with its source.
- Lay out by search: several tunings, each a beam of candidates, keeping the plan with the fewest broken rules. A new rule goes into the check the search steers by.
- Big homes can take seconds: run the layout in a web worker, never on the page's thread, and time the extreme cases after each change.
- Show the plan and what was assumed as one block: the plan across the top, the rest in columns with hairlines, not islands of cards. Let the plan open full screen on a phone.

## Before handing over

- Run the layout and drawing tests.
- Look at the plans, not just the tests: the smallest flat, a two-bedroom flat, a five-bedroom house on four floors, an extension and a renovated part, at phone and desktop width, light and dark. Ask of each: would a family recognise this as a home? Where is the door? Is any floor half empty?
