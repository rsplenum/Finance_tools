# EDGE2: catch it early and read it right (ledger UX-49.2, UX-49.3)

Row in `docs/TODO.md`. From EDGE1 (no plan file for it). Done 14-12-2026, PR #589.

## What merged
- **Said at the box as it is typed** (`engine/sense.ts`, its levels in `engine/data/sense.json`, each with its reason; marked illustrative). It has two levels:
  - **Wrong** (red, `aria-invalid`): the figure cannot be true. Examples: nil or less, a tenure of 0, half a floor, an area too small for its floors.
  - **Check** (amber): the figure is unlikely, so the box names the likely slip. Examples:

    | Typed | What the box says |
    |---|---|
    | a rate of 300% | "If you meant 3%, type 3" |
    | 99 years | "If you meant 99 months…" |
    | ₹1 of sales | "type 1 L" |
    | a figure past ₹10 lakh crore | "check the zeros" |

  - Neither level clamps or fills in a figure (rule 14). A wrong figure holds Continue once, as a blank box does.
- **Where it shows.** `site/src/sense.ts` maps each box id to its kind. The shared parts show the line:
  - `TextField`, `CellInput`, `InlineText`;
  - the eligibility cells;
  - the DSCR loan cards.

  So it reaches every tool.
- **The estimate:**
  - The area box says "Too small for 2 floors: … Type at least 704 sq ft, or choose fewer floors". The least area comes from the engine's own carpet rule (`leastBuiltSqm`, `engine/architect-rules.ts`).
  - G+1 is 65.315 sq m, worked two ways: by bisection, and by a walk in 0.01 sq m steps. 65.315 sq m is 703.04 sq ft, rounded up to 704. The review worked it a third way by hand.
  - A plot side narrower than a stair (3 m) is said.
- **The eligibility tenure:** typed 99, it says "At most 30 years. If you meant 99 months, that is 8.25 years: type 8 or 9" (whole years only there).
- **Reading** (`engine/parse.ts`):
  - It reads "1 crore 20 lakh", "2 lakh 50 thousand", "25 lakhs only", "1,50,000/-", "Rs.", "INR", "Rupees" and a pasted minus.
  - A bare figure after a lakh or crore ("2 lakh 50") is not guessed: it could be ₹2,00,050 or 2.5 lakh, so the box asks (fixed after the review).
  - Decimals in counts say "type 2 or 3".
- **The extreme-case walk:** `npm run edge` types the absurd figure into every box of a known kind and fails when nothing is said there. It reads the words on one money box per tool. On 14-12-2026 it said the figure at 6, 6, 133, 14, 29 and 4 boxes, and was clean on all seven tools.

## Carried
From the one review (none was a MUST; the misread of "2 lakh 50" was fixed as a wrong money figure):
1. **The suggested rate can itself be one we call absurd.**
   - 0.4 suggests 40%; 2.9 a month suggests 34.8% a year.
   - Suggest a figure only when it lands inside `rate.usual` (`engine/sense.ts` ~78).
2. **The schedule's rate box says amber at 300, though the engine refuses anything over 60%.**
   - It should say the engine's refusal in red.
   - On Continue, the hold says "One box is still empty" while the box holds 300.
3. **Some new lines are not tied to their inputs.**
   - `InlineText` and the eligibility `cell-check` lines have no `aria-describedby` (WCAG 1.3.1, 3.3.1).
   - The live regions mount together with their text, so screen readers may stay silent. Keep each mounted, as `Said` in LoanAsk does (WCAG 4.1.3).
4. **"31 years … type 2.58"** is 30.96 months. Name the whole numbers either side, as the eligibility does.
5. **Limits typed in the code:** the 0.5 and 0.5–3 rate limits sit in `engine/sense.ts`, not `sense.json` (rule 13).
6. **Messages at their edges:**
   - "over 4 years" at exactly 48 months.
   - "past ₹10 lakh crore" at exactly ₹10¹³.
   - The step-down cell (`cell-downPct`) uses the growth kind, so it reads "A rise of 150%".
7. **Gaps in the estimate:**
   - A "0" in m² or for a shed gets no live line (`plotSense`/`areaSense`: `plainOf` returns null first).
   - Its Professional boxes have no kinded sense beyond the area and the plot.
   - A renovation part of 60 sq ft reads "smaller than one room".
8. **Words not yet read:** "Rs. 5000/-." and "1 lakh crore".
9. **Not walked live:** the DSCR's loan cards, because its example opens on the answer. They were read in code only.

## For Rahul
- The levels in `engine/data/sense.json` are our judgement, marked illustrative, for you to confirm. They are:
  - a usual rate of 1 to 30%;
  - loans of at most 30 years or 360 months;
  - a holiday of at most 36 months;
  - a home of 100 to 1,00,000 sq ft;
  - growth of at most 100%;
  - money past ₹10 lakh crore.
