# The estimate: move rooms freely, and see the home in 3D

Feasibility study, 02-01-2027, with Rahul's three decisions of the same day (section 7). Nothing in production was changed. Every timing and size below was measured in a scratch folder unless it is marked as an estimate or a report.

**The trial** raised four homes from the estimate's own plans. Rahul opened it on a phone; the result is in section 3.2 and the fixes it led to are in section 3.5.

## 1. Answer

1. **Both upgrades are feasible, with no server cost.** The 3D viewer is the easier of the two.
2. **Most of "detach and snap" already ships.** A room can be dragged freely, snapped edge to edge, turned 90° and swapped today, and its doors and windows are placed again each time. What is missing is the tray, the 150 mm grid, real wall thickness and four rules.
3. **Use plain three.js, not React Three Fiber.** The site runs on Preact, not React, and bars `preact/compat`. React Three Fiber would bring a second framework and about twice the download.
4. **Keep the price fixed when rooms move.** If the longer outside wall is to be priced, show it as its own optional line.
5. **The plan is the weak point, not the 3D.** 8 of the 21 whole homes in our layout tests are listed there as breaking a planning rule; we measured four of them, and all four do. Even a rule-clean home looks jagged once raised.

**Order, decided by Rahul:** better plans, then the cutaway 3D model, then detach and snap (section 7, decision 1). The study had recommended 3D first; the phone test settled it the other way.

### Where the brief and the repo differ

| The brief says | What we found |
|---|---|
| Astro + React | Astro + Preact; `preact/compat` is forbidden (`docs/GOTCHAS.md`, KIT1) |
| Rooms may be tied to a shell or grid | Rooms are already independent rectangles |
| 3D first, on the existing plan | D-UX-412 (03-12-2026) says the plan is fixed first, then raised. Rahul reaffirmed D-UX-412 (section 7) |
| NBC 2016 baseline | The Bureau of Indian Standards (BIS) withdrew NBC 2016 on 30-04-2026 and replaced it with SP 7:2026 (section 7, decision 3). Our live data still cites NBC 2016 |
| Plot setbacks as a configurable baseline | No national setback figure exists: the Model Building Bye-Laws 2016, chapter 3, leave them to the local plan. They must be the user's own entries |
| 0.5 ft (150 mm) | 0.5 ft is 152.4 mm. Use 150 mm, as the engine works in metres |
| "Architectural" model | Keep the word inside the team. The screen must not call the tool or its plan an architect's (Architects Act 1972, s. 37) |

## 2. Part 1: free rearrangement and the rules

### 2.1 What couples rooms today

The layout (`engine/layout.ts`) holds each room as `Spot {id, floor, x, y, w, h}` in metres. There is no shell and no grid. Seven things still tie rooms together:

| Link | Effect when a room is detached |
|---|---|
| Size comes from the estimate | The room may turn, never stretch. This is what keeps the price still |
| Each door names the room it opens into | Needs a shared wall of door width + 0.2 m, or the door has no place |
| Passage or landing is the hub | Moving the passage can strand every room on the floor |
| An attached bath belongs to its bedroom | Detach both as one block by default, with a way to split them |
| One stair and one lift position on all floors | Cannot be detached floor by floor |
| An upper floor may pass the floor below by 0.6 m at most | A ground-floor move can break the floor above |
| A terrace is the roof left over from the floor below | Recomputed, never dragged |

**Already shipped:** `moved` (drag, 0.3 m edge snap), `turned`, `swapped`, `stepped` (keyboard), `openingsAt` (places every door and window again) and `check` (the live count of broken rules).

### 2.2 Design: Guided Detach & Snap

1. **Tray.** Add an optional list of unplaced rooms, `off?: string[]`, to the layout. Without it, every result is the same as today. A room in the tray keeps its size and its price. The plan sheet waits until the tray is empty, and names the room that is waiting.
2. **Snap.** Try three targets in order: a wall of another room, a corner in line with another corner, then the 150 mm grid. A wall always beats the grid, because priced sizes do not fall on 150 mm steps. Forcing them to would change the areas.
3. **Turn.** `turned` stays as it is. Turn inside the drag as well, with R on a keyboard and a button on a phone.
4. **Walls.** Cut every room edge at every corner it meets. A piece with a room on both sides is a 115 mm inside wall; with a room on one side it is a 230 mm outside wall; beside a balcony or terrace it is a railing. The 3D trial already does this on four homes and cut all 101 doors and windows.
5. **Doors and windows.** `openingsAt` already settles them. A door that finds no wall is flagged and never dropped silently.
6. **Advice, not refusal.** The user may drop a room anywhere. The plan names what breaks and offers the nearest position that breaks nothing. The full search takes up to 5.8 s, so it stays in the web worker; the drag never waits for it.

One decision sits inside step 4. Today's room lines have no thickness, so the model takes 57.5 mm off each side of a room that meets an inside wall. That is fine for a picture. For a plan that prints clear sizes, rooms must be set 115 mm apart.

### 2.3 Which rules can run on every frame

| Rule | Today | To add | Figure and source |
|---|---|---|---|
| **a) Reachability** | `check` tests each door singly | Walk outward from the entrance; never pass through a bedroom or toilet, except into its own bath | None needed |
| **b) Light and air** | Outside wall for each room that needs one; shaft sizes for flats | Enough free outside wall for the window area; an open shaft inside a house | Window share and shaft table already in the data (one tenth; 1.2 to 9.0 sq m by height) |
| **c) Minimum area** | Priced sizes already checked | Nothing | 9.5, 5.0 and 2.8 sq m, in the data |
| **c) Minimum width** | Missing, and no data | One comparison a room | Room 2.4 m, kitchen 1.8 m, bath 1.2 m, separate WC 0.9 m. MBBL 2016 cl. 4.3.2, 4.4.2, 4.5.2, read in the ministry's text |
| **d) Stair and lift** | One position on all floors | Nothing | None needed |
| **d) Overhang** | 0.6 m limit | Nothing | Our own figure in `layout.json`, with no outside source |
| **d) Wet walls** | Missing | Advice only: a bathroom upstairs with no wet room below | A practice, not a rule |
| **e) Plot and setbacks** | Assumed margins test the size, not the drawn plan | Test the drawn outline against the user's plot and margins | The user's own entries |

**Speed.** All rules together, the new ones as prototypes, over 8 homes up to a 5 BHK on five floors:

| Work | Typical | Slowest 1% |
|---|---|---|
| All rules, this container | 0.10–0.37 ms | 0.96 ms or less |
| The same on a phone six times slower (assumed, not measured) | 0.6–2.2 ms | about 6 ms |

The limit asked for is 16 ms, so the rules fit with room to spare.

**What the new rules find in today's plans:**

- Rooms with no proper route from the entrance, in 3 of the 8 homes: the study in a 3 BHK flat with every extra; bathroom 5 and the study in a 5 BHK flat with every extra; bathroom 5 in a 5 BHK house on three floors with every extra.
- No room is under the minimum width.
- Three of the four multi-floor homes measured have a bathroom upstairs with no wet room below it.

These rules are worth adding even if free rearrangement is never built.

### 2.4 Does the price follow the shape?

**Today it does not.** The engine prices each floor as a rectangle 1.25 times as long as it is wide. The drawn plan is never read for cost, and its outside wall is already longer than the priced one before anyone moves a room:

| Home | Priced outside wall (m) | Drawn outside wall (m) |
|---|---|---|
| 2 BHK, one floor, 900 sq ft | 36.80 | 47.50 |
| 3 BHK, one floor, 1,500 sq ft | 47.51 | 60.35 |
| 3 BHK, two floors, 2,000 sq ft | 38.79 | 41.78 and 39.83 |

Shape matters for a fixed area. For 92.9 sq m on a floor, a rectangle needs 38.79 m of outside wall, an L in a 12.5 × 10 m box needs 45 m, and a U round a court needs 57.24 m.

**What it is worth.** A 3 BHK house on two floors, 2,000 sq ft, Pune, ₹47,05,222 in all:

| Longer outside wall | Paint (₹) | Roof upturn (₹) | Bricks alone (₹) | Total (₹) | Share of estimate |
|---|---|---|---|---|---|
| +10% | 10,414 | 2,294 | 30,377 | 43,085 | 0.92% |
| +20% | 20,829 | 4,587 | 60,754 | 86,171 | 1.83% |
| +40% | 41,658 | 9,175 | 1,21,509 | 1,72,341 | 3.66% |

Paint and upturn were worked two ways and agree. The brick column uses 500 bricks a cubic metre, a site practice we have **not** sourced. It leaves out mortar, labour and plaster, so the true cost is higher. Parts may differ from a total by ₹1 from rounding.

**Recommendation: keep the price fixed.** Bricks, cement and steel are priced per sq ft of built-up area, from thumb rules for ordinary homes, which already carry an ordinary amount of wall. Adding the whole drawn wall on top would count some of it twice. A price that moves with each drag would also make a bank paper depend on a sketch.

If Rahul wants the shape priced, add one line for new builds and added floors only: "Longer outside wall than a plain rectangle". It needs a sourced brick rule, both computations, and an optional input. When that input is absent the engine takes today's path, so the 73 papers stay byte-identical. `scripts/check-papers.mjs` proves it on each change.

## 3. Part 2: the 3D model

### 3.1 three.js or React Three Fiber

| Option | Minified (kB) | Gzip (kB) | Brotli (kB) |
|---|---|---|---|
| **three.js 0.188 + orbit control** | 606 | 152 | 126 |
| The whole trial viewer, only what it uses | 589 | 149 | **123** |
| three.js + loader for `.glb` files | 712 | 180 | 149 |
| three.js WebGPU build | 1,032 | 268 | 216 |
| React Three Fiber + React | 1,169 | 322 | 258 |
| The same + drei helpers | 1,193 | 329 | 264 |

- **First load of `/estimate/`:** 43 script files, 432 kB gzip today. The viewer loads through `import()` on the tap, the way `plan-work.ts` already loads the plan. First load grows by the button and that call, a few hundred bytes: near zero, not exactly zero. A production build must confirm it; Phase 2 should carry a check that fails if three.js enters the first load.
- **WebGPU:** not yet. It adds 90 kB, and our scene is far too light to need it. Its one gain is live ambient occlusion, which this three.js version offers only there. Shade painted by height gives most of that look for free.

### 3.2 The pipeline, proved by the trial

1. **Input:** the same rooms, openings, stair and storey height as the 2D plan. A pure function returns a list of boxes, so tests can read it without a browser.
2. **Walls:** 230 mm outside, 115 mm inside, built in pieces: below the sill, above the lintel, beside the opening. No CSG.
3. **Drawing:** one unit box, repeated by `InstancedMesh` for each material and floor.
4. **Light:** one sun with a soft shadow, drawn again only when the home changes; a sky light; shade by height near floors. Pixel ratio 2 at most.
5. **Rest:** a frame is drawn only when something moves, so a still model uses almost no battery.

| Home | Boxes | Triangles with shadows | Draws | Build time (ms) |
|---|---|---|---|---|
| 2 BHK flat | 185 | 4,392 | 36 | 2 |
| 3 BHK, two floors | 326 | 7,716 | 63 | 2–5 |
| 5 BHK, five floors, every extra | 732 | 17,340 | 156 | 5 |

**On a real phone** (Rahul's test, 02-01-2027, one home):

| Measure | Result |
|---|---|
| Frames a second | 60 |
| Triangles | 8,086 |
| Draws | 78 |
| Build time | 8 ms |
| Viewer download, plain three.js, loaded on a tap | 123 kB |

The scene is light enough for a phone. The test covers one phone, not low-cost phones as a class.

**Controls in the trial:** orbit, from above, a look from inside, one floor at a time, floors pulled apart, and two finish levels. The look from inside is dropped (section 3.5).

**Finish levels:** colour and gloss alone already separate Basic from Premium. Standard and Luxury need two more sets. Each surface should take the material the estimate priced, so the model never shows marble where tiles were costed.

### 3.3 Furniture: code or a `.glb` kit

| | Shapes made in code | `.glb` kit from Blender |
|---|---|---|
| Download | Part of our 6 kB of viewer code | Up to 300 kB, plus a 23 kB loader (brotli) |
| Fits any room size | Yes | Only by scaling, which distorts |
| Look | Clean and blocky, like a maquette | Softer and closer to a showroom |
| Upkeep | In the repo, testable | Separate Blender source files |

Start with code. Add a kit in Phase 4 only for what looks poor as boxes: the sofa, WC and basin. Blender was not tried in this study.

### 3.4 Picture for the PDF

- A 1,120 × 900 picture is **72 kB as JPEG and 265 kB as PNG**. Save PNG for the user; put JPEG in the PDF.
- Our PDF writer (`site/src/doc/pdf.ts`) embeds one JPEG today, the firm's logo. It must learn to hold a second. Word needs the same work.
- The page appears only if the user asks for it. Every paper without it must stay byte-identical.

### 3.5 Four fixes the 3D phase must include

Seen in Rahul's screen recording of the trial on a phone. All four are mandatory for Phase 2.

1. **Remove the `Inside` (first-person) view completely.** The camera clipped into walls and showed solid grey screens, which cheapens the model. Ship only `Dollhouse cutaway (Model)`, `Plan (From above)` and `Exploded floors`. This replaces "walk in" in row HOUSE2 (`docs/rows/HOUSE.md`).
2. **Keep the 3D view in sight on a phone.** Pin the canvas to the top 45% or so of the screen, so the user sees the model change while tapping a floor or a finish level, or dragging `Pull the floors apart`, without scrolling up and down.
3. **Frame the exploded floors automatically.** As `Pull the floors apart` adds height, move the camera back smoothly so the top floor never leaves the screen. Show faint vertical guide lines that line the floors up.
4. **Match the site's light and dark themes.** In light: a warm paper or studio backdrop with a soft contact shadow on the ground. In both: clean, subtle slab trim outside and recessed window frames, in place of the harsh black seams that made the home look like a bunker.

## 4. Part 3: phases

Sizes follow the repo's rows. Each phase is one branch that Rahul reviews by eye. Time is the agent's own working time, a rough estimate that leaves out Rahul's review.

| Phase | What Rahul can open | Size | Time |
|---|---|---|---|
| **1. Better plans** | A gallery of homes, before and after: clean, aligned footprints, columns under cantilevers, stacked wet walls, clean roof and parapet lines, and the reachability and width rules | L, the hardest | 2–3 hours, perhaps two rounds |
| **2. Cutaway 3D model** | "See it in 3D" on `/estimate/`: the cutaway, the plan from above and the exploded floors, with the four fixes in section 3.5. Shown only for a home whose plan breaks no rule | L | 1–2 hours |
| **3. Guided Detach & Snap** | The tray, 150 mm snap, real walls, a live list of what breaks, "nearest place that works", plot and setback entries | L | 2–3 hours |
| **4. Polish** (proposed, not yet decided) | Better props, tap a surface to see its cost line, the 3D page in PDF and Word | M | 1–2 hours |

Phase 2 waits for Phase 1, because 3D makes a poor plan look worse. Phase 3 comes last because a user should start from a good plan, not repair a poor one.

**Row names.** Rahul's decision gives Phase 1 as HOUSE1–HOUSE5. In `docs/rows/HOUSE.md` the better plans are row HOUSE1 and the 3D view is row HOUSE2; HOUSE3 to HOUSE5 are the download, the user's own plan and the plot. The order of work is the same either way.

## 5. Risks

| Risk | Chance | Harm | What we do |
|---|---|---|---|
| A jagged plan looks worse in 3D | **High** | High | Better plans come first (Phase 1); 3D opens only for rule-clean homes. A clean rule count does not guarantee good looks, so Rahul marks the gallery |
| Citing a withdrawn code | Medium | High | Use the wording in section 7, decision 3; cite MBBL 2016 where we have read it |
| Safari closes the tab or loses the 3D context | Medium | Medium | One canvas, freed on close; a lost context returns by itself (tested in Chromium, not Safari); the 2D plan always remains. User reports describe the limit; we found no official figure |
| Touch clash between dragging a room and turning the model | High if mixed | Medium | Arrange in 2D, look in 3D, never both on one surface. On a phone the model is pinned above the controls (section 3.5), and a drag on it must not trap the page's scroll |
| Slow on a low-cost Android phone | Low | Medium | Scene is light; lower the pixel ratio and turn shadows off when frames drop |
| Roof and stair edge cases: stair cabin, lift, terraces, stair underside | Medium | Medium | Test every multi-floor case. The trial simplifies these and draws no stair cabin roof |
| Double wall pieces at corners | Certain, harmless to see | Low | The trial overlaps boxes at corners. Cut them clean before any volume or cost is read from the model |
| Price or paper changes by accident | Low | **Very high** | The layout is never an input to cost; new fields are optional; the 73 papers are compared byte by byte |
| three.js enters the first load | Medium | Medium | A build check |
| Not usable without a mouse or touch | Medium | High | Buttons for every view; rooms moved by keyboard, as today; the 2D plan and its list carry every fact |
| three.js changes between versions | Medium | Low | Pin the version |

## 6. What this study did not prove

- Frame rate on a low-cost phone, memory on any phone, or anything in Safari.
- A production build with the viewer inside it.
- The removal of the Part 3 planning rules, in the text of SP 7:2026 itself. We have read its Part F only; the removal rests on a secondary report.
- The brick rate behind the cost of a longer wall.
- `check-papers` was not run, as nothing in the product changed.

## 7. Rahul's decisions, 02-01-2027

All three are binding. They are logged in `docs/DECISIONS.md` as D-UX-470, D-UX-471 and D-UX-472.

### Decision 1: better plans before 3D

This reaffirms D-UX-412. On the phone, single-floor cutaway flats look sharp. Homes of several floors rise as jagged, cantilevered concrete boxes with floating overhangs, and 8 of the 21 whole homes break a planning rule today.

1. **Phase 1, better plans:** clean aligned footprints, columns under cantilevers, stacked wet walls, clean roof and parapet lines.
2. **Phase 2, a cutaway-only 3D maquette,** open only to homes whose plan breaks no rule.
3. **Phase 3, Guided Detach & Snap.**

### Decision 2: the base price stays fixed when rooms move

Moving a room never changes the base estimate, so the bank papers stay byte-identical. The page may show a note, for advice only, when the user's own footprint adds a significant length of outside wall compared with a compact rectangle. The note never changes the price.

### Decision 3: how to cite the building code

**Settled.** BIS withdrew NBC 2016 (SP 7:2016) on 30 April 2026 and issued the National Building Construction Standards 2026, NBCS 2026 (SP 7:2026). The new standard is voluntary and performance-oriented. It removed the Part 3 planning rules (FAR, setbacks, height limits, room planning norms) and left them to state and local building bye-laws. State bye-laws that still cite NBC 2016 stay in force until they are updated.

Future planning rules on `/estimate/` are framed as:

> Standard Indian residential planning norms (state building bye-laws & erstwhile NBC 2016 Part 3; verify against local municipal bye-laws—BIS replaced NBC 2016 with NBCS 2026 / SP 7:2026 on 30 April 2026, leaving planning rules to states).

| Point | What it rests on |
|---|---|
| Withdrawal and replacement, both on 30 April 2026 | The BIS notification in the Gazette of India, read |
| Voluntary and non-binding; building regulation is a State subject | The foreword to SP 7:2026, Part F, read |
| Part 3 planning rules removed | Rahul's confirmation and a secondary report; the other parts of SP 7:2026 not read |

The live data still cites NBC 2016, including Parts 4 and 9, which this wording does not cover. Changing it is separate work.

## Sources

- Model Building Bye-Laws 2016, Ministry of Housing and Urban Affairs: https://www.mohua.gov.in/static/uploads/2026/07/0e33558a9326c8a89f945cae00cc3647.pdf (widths and areas read in cl. 4.3.2, 4.4.2, 4.5.2; setbacks in chapter 3)
- Withdrawal of SP 7:2016: BIS notification HQ-PUB013/1/2020-PUB-BIS (1529), Gazette of India No. 299, 30-04-2026: https://egazette.gov.in/WriteReadData/2026/272177.pdf
- SP 7:2026, Part F (fire and life safety), as hosted by the Goa fire service: https://dfes.goa.gov.in/wp-content/uploads/2026/05/sp7_2026_nbcs-212-1480.pdf
- Removal of the FAR, height and parking rules: Studio Matrx Monthly, a secondary report, seen in search results only.
- Safari 3D limits, user reports: WebKit bugs 264684, 289601, 290623, 300782; three.js forum topics 56829, 58025, 75143.
- In the repo: `engine/layout.ts`, `engine/data/layout.json`, `engine/data/architect.json`, `engine/architect.ts`, `engine/architect-check.ts`, `site/src/estimate/Drawn.tsx`, `site/src/estimate/plan-work.ts`, `site/src/doc/pdf.ts`, `tests/layout.test.ts`, `docs/rows/HOUSE.md`, `docs/DESIGN-MODE-FEASIBILITY.md`.
