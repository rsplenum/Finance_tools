# ELIG8: the ways to repay, drawn; the still screen

The row: `docs/HANDOFF.md` (L, high). Review EL-14, points 1 to 4, and E-3 point 1 (`docs/REVIEW-LEDGER.md`). Built 01-12-2026, after Rahul picked from the concepts: "A with B's cost line, and the still screen too and C, D as well".

**Deliverable.** On the eligibility's answer, every way to repay is one row in one list. Each row shows its loan, its EMI drawn over the years against the room, and what it gives and costs against one EMI. A tap makes that way the answer. The picked way is drawn large. A map of loan against interest shows which ways are worth weighing. The paper holds the same rows. While questions are left the screen stays still, and in every tool the worked-example band stays at the top of the page.

## What changed
- **The engine** (`engine/eligibility.ts`): `repay` may name any way (`'principal'`, `'retire'`, …), not only a count; a pick leads once the retire rule has run (`chosen`). `wayRows(e)` gives the rows the page and the paper read: key, way, repaid (largest + interest), the differences against one EMI (`vs`), and `beaten` (the ways that give less loan for more interest). The check (`engine/eligibility-check.ts`) knows any picked way.
- **The page** (`site/src/eligibility/Ways.tsx`, new): `WayList` (A with B's cost line: name, loan, a drawn shape on one time scale with the room as a dashed line, EMI and years, repaid, "₹13.59 lakh more loan for ₹… more interest"), `WayPicture` (C: the picked way large, its tiers' EMIs, three differences against one EMI), `WayMap` (D: dots of loan against interest, the unbeaten joined, hollow dots for beaten ways, one line naming them). The old two lists and `YearChart` on this block are gone (EL-14 point 2: two lists did one job).
- **The question** "One EMI, tiers, or another way?" offers every way the case has, each with its loan and interest; the gap chip's way and a tap on a row set the same answer (`pickWay`), and the read-back says "as you picked".
- **The still screen** (EL-14 points 3 and 4): the steps left are one line with a bar and "Now: X, then N more steps"; the card stays at the top of the flow, the answers below it, newest first; the flow column fills the screen while asking, so the footer stays below it; on a desktop the answer panel is sticky with its own scroll.
- **The band** (E-3 point 1, every tool): `Band` in `site/src/LoadExample.tsx` is no longer sticky; the DSCR's cash line no longer allows for it.
- **The paper** (`site/src/eligibility/document.ts`): one chart and one table, "Each way to repay: what it gives, and what it costs", the same rows, the answer marked "as picked" when picked, and the map's line.

## Checked
- **Figures** (rule 15): repaid = largest + interest, and a second sum month by month, Σ(paid + prepaid) = largest + the schedule's interest, for every way of every test case (`tests/eligibility.test.ts`, "ELIG8"). The T3 case's cost line against one EMI: ₹1,40,52,000 − ₹1,26,93,000 = ₹13,59,000 more loan for the tiers. The beaten rule tested both ways. Every amount on the paper is the engine's (`engineAmounts`).
- **Site check**: a tap on One EMI makes it the answer (1,26,93,000, `aria-pressed`), back to two tiers (1,40,52,000); the cost line on the tiers' row. 0 violations in the eligibility, DSCR, estimate and CMA.
- **Tests**: 117 files, 2,533 tests pass.
- **Walked** at 390 and 1440 px, light and dark: salaried, tiers, pension (five ways and the map), half-filled. No sideways scroll, no script errors.
- **Rules**: 12, every figure the engine's; 14, a way shows only when its facts are in; 17, no field added (the repay question was already on the path; it now offers more answers).

## Left
- Two lines reserved for the read-back on a phone would push Next under the keyboard (the DSCR's keyboard check): kept at one line. A read-back that wraps still moves Next by a line on a phone.
- The still screen in the DSCR, report, estimate and CMA (their answers block is a copy, not `AnswersRail`): UX1.
