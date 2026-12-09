# Two building plans, read for their conventions (MODE1c, 09-12-2026)

Rahul shared two sanction-style plan sheets on 09-12-2026: a house on its own plot (ground and one floor) and a commercial building (ground, two floors and a basement, with a lift). **The PDFs are not in the repo**: they carry owners' and designers' names, phone numbers, emails and site addresses (CLAUDE.md rule 19). Only what a plan sheet shows by convention is kept here; none of their figures is a test case or a rule (rules 13 and 15), and a figure used by the engine still needs its own dated source in `engine/data/`.

## What one sheet holds

- **A site plan**: the plot's outline with each side's length, the road and its width, the building's footprint, the setbacks on all four sides dimensioned, the north arrow, and the compound wall with its gate.
- **A plan of every floor**, ground first, then the terrace (the stair cabin, the tank, the parapet). Rooms carry their names and inside sizes; doors and windows carry a code (D1, D2, W, V) read in a schedule.
- **A section** (marked AA on the plans) through the stair: ground level (GL), the plinth above it, each floor's level written as a height from GL, the slabs, the stair cabin (mumty) and the parapet. The height of the building is stated twice: to the terrace from GL, and with the cabin.
- **The front elevation**, drawn to the same height scale as the section.
- **A stair detail** at a larger scale: tread, riser, width, the landing, the handrail.
- **An area statement**: the plot area, the built-up area a floor and in all, the ground coverage and the floor area ratio against what is allowed, setbacks required and provided, parking.
- **A schedule of openings**: each door and window code with its width and height.
- **Colour**: what is proposed drawn in red (hatched), what exists in blue; a legend says so.

## Conventions worth taking into our drawings

1. **Heights are levels from GL**, written at each floor line (+0.45 plinth, then each floor's level). Our cut (`houseSection`) dimensions floor to floor; a level beside each floor line would read the way a plan does. Not built yet.
2. **Two heights for a building**: to the terrace, and with the cabin. Our lift note now dimensions the whole height to the terrace, and the cabin separately, as these sheets do.
3. **The stair differs by use**: the house's steps are shallower in going and steeper in rise than the commercial building's, whose flights are also wider. Our stair rule (`engine/data/architect.json` `house.stair`) is a house's; a commercial row would need its own sourced rule.
4. **The setbacks are dimensioned on every side** on the site plan, and the area statement compares each with what is required. Our plot drawing shows the margins; a row could add the required against the provided, once a city's rule is sourced.
5. **Openings by code and schedule** keep the plan clean: the plan says D1, the table says its size. Our plans draw every door and window; a schedule on the paper would follow the same convention.
6. **Proposed against existing in two colours** is how an extension is drawn. Our extension drawings mark the old floors with a light wash (`old`); the convention agrees.

What the sheets confirm we already do: the floors drawn ground first, the stair cabin and the tank on the terrace, the parapet, the compound wall with a gate on the road side, and every room named.
