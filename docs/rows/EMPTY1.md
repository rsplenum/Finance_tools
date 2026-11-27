# EMPTY1: every tool opens empty

Rahul, 26-11-2026: "Every module like DSCR, project report, construction estimate, etc. should start empty. Should not start with an example."

**Done:** the DSCR, the project report, the estimate and the CMA open with no field filled, from any link (an old `?case=home` too). Each shows what it needs and a figure only from the first fact typed (rule 14, D-UX-358). A saved draft still comes back. Files say Provisional and what is still needed. The sample papers stay (`site/src/pages/samples/`, `report/example.ts` for the specimen).

**What went:**
- DSCR: the worked example it opened on. Simple opens on its first question; Professional from nothing opens the empty form. An old draft (v3 and before) comes back without the example's figures (`withoutExample`, KEPT_VERSION 4). Marks read "Still needed: …".
- Project report: the five-question door, which filled the rest from the example in pencil (NEW2b, D-UX-342), with the pencil marks on the check. An old door draft comes back with the example's figures emptied (`withoutPencil`).
- Estimate and CMA: the example card and "Fill with the worked example". NEW4's new estimate (merged meanwhile) lost its example card, "See the example" and the example marks the same way; a whole draft opens on its reading, so the checks tap Professional for the boxes.
- `?case=home`: the tools no longer read it; home already links them with no case (H-1 point 15).
- The ANIM1 motion check of the tools' example cards (the cards are gone).

**Checks moved, none dropped (rule 15):** the site check puts each worked case back as a saved draft (`tests/fixtures/drafts.json`, held to the cases by `tests/drafts.test.ts`): home's cases R, W and the Pune flat, the report's example (D-UX-342, lowest DSCR 2.31) and CMA case K (limit 1,04,00,000, three flags, Form III 2,96,80,000). The DSCR's example is typed in through its fields. Case S's DSCR is held by `tests/home-story.test.ts`. A new step checks each tool opens with no field filled and no example.

**Left for others:**
- HOME3: home's buttons that said "open it filled" may want new words; dead CSS in `global.css` (`sum-pencil`, `sum-pencil-tag`, the intro-example aura).
- The roll-up: the DECISIONS line below.
- A draft filled from "Fill with the worked example" before this change comes back unmarked (Rahul's own devices only).

**DECISIONS line (for the roll-up):** D-UX-…: Every tool opens empty (Rahul, 26-11-2026): no worked example on opening, no example card, and the project report's five-question door with its pencil answers removed. Supersedes NEW1's worked page and NEW2b's door (D-UX-342); the sample papers stay.

**HANDOFF carry-over:** EMPTY1 merged: all four tools open empty, a saved draft comes back. HOME3 to reword any "open it filled" button and drop the dead pencil and example CSS.

**Review at the row's effort (27-11-2026):** checked the diff whole and each tool (DSCR, project report, estimate, CMA) at 390 and 1440 px, from a plain link and from `?case=home`. All four open with no field filled and no example; a draft comes back; Clear all and its Undo work. Nothing to fix in EMPTY1's own lines. Seen, not changed:
- The DSCR's resume card says "N of 11 questions answered" where its door says 10 questions (the walk counts one more step than the audited list); this predates EMPTY1.
- `useKept` (`fields.tsx`) and `useWorkedKept` (`kept.ts`) keep a bare `{ try … }` block where an `if` went: harmless, a tidy-up for whoever next edits them.
