# HOUSE: a home a family recognises, then in 3D

Rahul, 03-12-2026 (D-UX-412), on a video of a hand-drawn plan raised into a 3D model to walk through: *"this is what I wanted for our estimate tool, we did the 2d version (it has a lot of faults, it draws maps that are lopsided and impossible and instead of adding value we become laughing stock. Is it possible to write code that can create 3d models of the house or flat or building in the browser … we can upgrade the whole tech stack if we have to. I just feel our product is not yet compelling enough."* Then: *"Make the plan and we do it right so that it's a real value add and it has to be right. We will do it after the simulator is done and after we have figured out the project reports three parts."*

**When:** after the simulator (`docs/rows/SIM.md`) and after the project report's rethink (`docs/rows/NEED.md`), in Rahul's order.

**How to read this file when you build a row:** read "What the proof showed", "Why the plans look wrong", "The approach" and your row, with the `home-plan` skill.

## What the proof showed (03-12-2026)

- **The proof:** https://claude.ai/artifact/TVyYKqFDuwKu5GPcBTib1p (private to Rahul). Six homes from today's engine (`architect(inputOf(state))`, `layoutOf`, `openingsAt`, `check`, `landingOf`), raised to 3D: orbit, a floor at a time, walk in from the road or the lobby, the plan's broken rules listed.
- **3D in a browser is one library, not a new stack.** three.js, all TypeScript, on today's Astro and Cloudflare. The proof used three 0.147.0's UMD files only because a published page cannot bundle; the site imports the current release from npm, loaded only when asked.
- **How the proof built a home**, for HOUSE2 to rebuild (its files were in a container's scratchpad and are gone):
  - Walls a line at a time: every room edge on one line gathered, split where rooms and openings start and end; an edge with a room on one side only is an outside wall (0.23 m), with rooms on both an inside wall (0.115 m); an open edge (a balcony, a sit-out) gets a 1.0 m parapet. Room height 2.9 m (`architect.json` `height.m`).
  - The cut top of each wall dark, as a plan's cut reads. Doors as leaves swung open into their room; windows with a frame, a mullion and glass at their sill.
  - A dog-leg stair in the stair's rectangle; furniture as plain blocks against a wall with no door; each room's name and size in feet and inches over it.
  - Walking: eye at 1.6 m; walls stop you, parapets do not; the ground floor's parapet in front of the main door has a 1.2 m gap at the door. The walk starts 1.2 m outside the frame on the road side (a house) or 1.6 m into the lobby (a flat).
  - Colours washed out until three's colour management was set (`ColorManagement.legacyMode = false` in 0.147; how current releases do it, checked in the row).
- **The model is only as good as the plan.** Today's search gives ragged outlines and floors that do not stand on each other; plainest in a 4 BHK house on three floors. In 3D a ragged plan looks worse than on paper. So the plan is fixed first (HOUSE1) and only then raised (HOUSE2).

## Why the plans look wrong

The layout (`engine/layout.ts`) is a beam search that places the engine's rooms as free rectangles and keeps the plan with the fewest broken rules. A person drawing a home does not search free rectangles. He:

1. **Starts from a rectangle:** the plot less its setbacks, or the flat's plate. The outline is decided before a room is placed.
2. **Lays a grid of columns** (a framed building, bays of about 3 to 4.5 m) and puts walls on its lines.
3. **Fixes the stair and the wet rooms first** and stacks them on every floor: the stair in one place, bath over bath, the kitchen by the shaft.
4. **Zones the floor:** living, dining and kitchen near the door; bedrooms behind or upstairs.
5. **Picks a type he knows** for the plot and the family (a flat's 2 BHK; a house on a 30 × 40 ft plot; a narrow row house) and stretches it.
6. **Gives every room people live in an outside wall** and a window.

## The approach

- **Layout types as data** (`engine/data/layout-types.json`): each a topology on a grid (which room in which bay, the stair and the wet core, the main door), drawn by us from the principles above, never a copied plan (D-TECH-75), each with its source and date (rule 13). Flats from 1 RK to 4 BHK; houses on common plot shapes, one to four floors; an extension and a part renovated.
- **A solver stretches a type to the engine's sizes** (`engine/architect.ts`): each room within a tolerance of its area (in `layout.json`), walls on grid lines, the outline a rectangle or one step. The sizes and the price never change (home-plan 6).
- **The search stays as the fallback** where no type fits, its broken rules said (home-plan 7).
- **New rules in `check`,** so both the solver and the search steer by them: the outline's fill (its area over its bounding rectangle's); every floor standing on the one below; the stair in the same place on every floor; wet over wet; every habitable room on an outside wall; no room but a passage longer than about twice its width. Each figure with its source: the National Building Code 2016, Part 3, and the model building bye-laws for light and air, read in the row.
- **Judged by people, not by the tests alone.** A gallery of every type × family × floors (the proving ground's way, SIM21), today's plan beside the new one, each with its broken rules; Rahul marks each "a home" or "not".

## The rows

Each in a fresh session on its own branch, in this order, with `brief-first` and `home-plan`; a page row adds `show-dont-tell` and `smooth-flow`. Never call the tool, a page, a plan or a model an architect's (rule 21).

| Order | Row | Deliverable Rahul can open | Size, effort, model |
|---|---|---|---|
| 1 | HOUSE1 | **Homes a family recognises:** the grid, the stacked core, the types; the gallery, before and after, for Rahul to mark | L, Extra, **Fable** |
| 2 | HOUSE2 | **See it in 3D and walk in,** on the estimate page; tap a wall or a floor and see its line in the estimate | L, high, Opus |
| 3 | HOUSE3 | **Take it with you:** the model as a file other software opens, the plan as a drawing file, both marked "not a drawing to build from" | S, high, Opus |
| 4 | HOUSE4 | **Your own plan:** a photo or PDF of a plan read into rooms, each confirmed, then priced and raised (Rahul's word first) | L, high, **Fable** |
| 5 | HOUSE5 | **Your plot and your preferences:** the plot's shape and setbacks; Vastu as a choice (Rahul's word first) | M, high, Opus |

### HOUSE1: homes a family recognises

Build the types, the solver and the new `check` rules; keep the search as the fallback. The deliverable is the gallery (a published page): every type × family × floors, before and after, each plan's broken rules under it, at 390 and 1440. Done when Rahul marks them homes, not when the tests pass. Time the extreme cases (home-plan: the layout runs in a web worker; a 5-bedroom house on three floors with every extra took about 7 s with the search). Run `npx vitest run tests/layout.test.ts tests/drawing.test.ts tests/architect.test.ts`; `KNOWN` in `tests/layout.test.ts` should shrink. Traps: a type that fits the test cases and nothing else; a stretched room that keeps its area but not a usable width; a rule that the solver meets by moving the stair off the floor below.

### HOUSE2: see it in 3D and walk in

On the estimate page, beside the plan, "See it in 3D": three.js loaded only on that tap; the model built from the same layout and marks as the plan (`site/src/estimate/drawing.ts`), by a pure module the tests can read (walls never overlap; every opening cut in a wall; the walls' length matches the plan's). Orbit, a floor at a time, walk in (one thumb moves and one looks on a phone; arrows on a keyboard). The surfaces wear the finishes the estimate chose, and a tap on a wall, a floor or a door shows its line: what it is, how much of it, what it costs, the engine's figures (rule 12). This is the value: what his money buys, seen. The 2D plan and its list stay first and carry everything for a reader who cannot use the 3D (WCAG 2.2 AA); no movement under reduced motion; the bundle loaded only on the tap, its size said in the PR. Walk the six homes of the proof and the extreme cases at 390 and 1440, light and dark (rule 23).

### HOUSE3: take it with you

A download of the model (GLB, which three.js writes) and of the plan as a drawing file a draughtsman's software opens; which formats SketchUp and common CAD read is checked in the row on their makers' pages, never assumed. Each file says it is an estimate's model, not a drawing to build from or to submit for approval (rule 21).

### HOUSE4: your own plan

He gives a photo or PDF of a plan, hand-drawn or printed; each room, its size and its doors are read and shown on his own page with where they were read, and he confirms each before it counts; then the estimate prices it and HOUSE2 raises it. Rests on D-UX-44 widened from a borrower's statements to a home's plan: Rahul's word first, and the Worker's key. Traps: a size read wrong shown as fact; a plan whose rooms do not close.

### HOUSE5: your plot and your preferences

The plot's width, depth and which side faces the road; the setbacks by the bye-laws where a dated source gives them, else asked. Vastu (where the kitchen, the main bedroom and the entrance sit) as a choice the owner turns on, said as his preference, never as a rule the plan keeps or a benefit claimed. Rahul's word on whether to offer it.

## Later, not planned

- **The shed of a project.** A manufacturing project's building cost could come from the estimate, and its shed shown in 3D in the report's "How the unit will work". After NEED, if Rahul wants it.

## For Rahul

1. **Upload your plan** (HOUSE4): may a plan's sizes be read from his drawing the way a statement's figures are (D-UX-44)? Yes, or not yet.
2. **Vastu** (HOUSE5): offer it as a choice, or leave it out.
