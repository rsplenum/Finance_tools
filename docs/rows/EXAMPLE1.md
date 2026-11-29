# EXAMPLE1: Load a worked example

Rahul, 28-11-2026: "Have we removed the option of see a worked example from all our modules? We need to be really creative here with this, because this see the worked example will help the user understand what they need to fill, how they need to fill it, and what will be the output product. But I want to do it in a slightly different way. Than before." Then, on a film offered for it: "That's a video, I was hoping for what we had so that a user can load a worked example and see for himself what the product can do in terms of inputs it takes and output it gives."

Size L, product shape (D-UX-398). Branch `example2` (the first try, `example1`, is left alone).

## What it is

- Every tool still opens empty (EMPTY1). Near the start, one quiet link, "Load a worked example", with one line under it naming the case.
- Tapped, the real form fills with the tool's fictional, tested case and its output shows at once. A band stays on top while it is loaded: "Worked example: X (fictional)", with one button, "Clear and start my own".
- A grey line under each filled figure says where it comes from in the borrower's papers and how to type it.
- Any figure can be changed and the answer moves. Nothing done in the example is ever kept as the user's draft.
- "Clear and start my own" puts the page back exactly as it was: the step, the mode, Undo, and what the device keeps.
- Every paper made while it is loaded (PDF, Excel, Word) says "Worked example: fictional" on every page and sheet, a faint "WORKED EXAMPLE" across each PDF page, and its name starts "Worked example - ".
- Focus goes to the band on load and back to the link on Clear.

## How it is built

One shared part, `site/src/LoadExample.tsx`, and a thin hook in each page.

- `useExample(own, setOwn, {make, snap, restore, enter})` keeps the example as a state of its own. While it is loaded the page reads and writes it; the user's own case is never touched, and the draft hooks (`useWorkedKept`, `useKept`) only ever see the user's own case. So the draft is never written in the example: byte-for-byte safety holds by construction, and the site check proves it.
- `snap` takes the page's view on load; `restore` puts it back on Clear.
- `ExampleOn` (a context) reaches the parts deep in the page: the hints and `Downloads`.
- `markExample(doc)` adds the mark (the `Doc`'s `mark` prints on every PDF page, in each Excel sheet's printed header and each Word header), the watermark, and one line atop each part.
- On the twins map as `load-example` (`docs/twins.json`).

## Done, tool by tool

| Tool | Case | State |
|---|---|---|
| DSCR | Asha Traders, a fictional new firm borrowing ₹12 lakh (₹6 lakh a year growing 5%, ₹12 lakh at 12% over 5 years) | merged with this PR; unit and browser checked |
| Project report | Meera Foods, a fictional snack maker in Nashik borrowing ₹18 lakh (`site/src/report/example.ts`, D-UX-342): opens on the check, with its full paper on screen | built, unit checked; its site-check round written, not yet run green |
| Estimate | the Pune flat (`site/src/estimate/home-case.ts` `ESTIMATE_EXAMPLE`): opens on its reading, a hint under each answer | built, unit checked; no site-check round yet |
| CMA | case K (`site/src/cma/home-case.ts`) | next row |
| Projections | #295 has merged: next row | next row |
| Loan eligibility | after ELIG2 merges | waiting |

## Next: a choice of examples per tool (Rahul, 28-11-2026, the orchestrator's comment on #301 at 05:46)

Rahul: *"we can present them with load an example, a worked example, a fictional example, and we can give them choices. Load an example of a new business or a running business or a business acquiring a term loan or a roasted chana business or a hair salon business or a gym business, whatever."*

1. **The picker, in `LoadExample.tsx` (shared):** "Load a worked example" opens a short list of about six cards (name, one plain line). One case: the link loads it at once, as now. `useExample`'s `make` takes the case's id; `load(id)` keeps the user's snapshot when one example replaces another. The band names the case and gains "Try another example", which opens the same list under it.
2. **The estimate first** (FLOW1 reaches it last): the Pune flat (renovate, Standard), a small town house built new on the ground only (Basic, "another place"), a two-storey bungalow (G+1, Premium, Bengaluru), a row house (G+2, Standard, Hyderabad), a floor added on a house (extend, one floor), a 1 RK interiors job in Mumbai. A shop with a home above: the engine prices no shop, so it waits for that rule (flag, do not fake). The cases in `site/src/estimate/examples.ts`, each with "Fictional, made for the gallery, 28-11-2026"; each case's total pinned in a test and checked by `engine/architect-check.ts`.
3. **The DSCR (FLOW1 landed, #304):** a new business (Asha Traders, as now), a running business with audited accounts, a running business taking a new term loan, a roasted-chana unit, a hair salon, a gym; then a moratorium, a cash credit beside a term loan, a loss carried forward. Each fills only what its first choice keeps: a new business no audited year, a running one no plan figures. Test each against `ruledOut` in `site/src/dscr/choices.ts`, as Asha Traders is.
4. **The project report, the CMA, the projections** (trader, manufacturer, service; new and renewing), each the same way.
5. Each case: every figure the engine's; fictional and plausible, never a real firm, nothing from Rahul's bank or office; no PAN or GSTIN; its headline figures pinned and worked a second way; its own read-back never against its first choices; never "architect".

## What each first choice rules out (Rahul, 28-11-2026)

| Example | First choice | Rules out, and the check |
|---|---|---|
| DSCR, Asha Traders | A new business: no audited accounts yet | The audited year's five figures, the "last audited year" section, the "is running" reason, and the papers' audited-year table and box. `tests/load-example.test.ts` asserts none is in the walk, the preview or the PDF. With FLOW1 merged (#304), a second test holds it to FLOW1's map (`site/src/dscr/choices.ts`): the case fills no past years, no sizing, no audited figure and no balance-sheet working capital, and no stated assumption calls it running. |
| DSCR, Asha Traders | Who borrows: a firm; repaid by EMI | To check with each gallery case: a proprietor's slab lines, an equal-principal schedule |
| Estimate, the Pune flat | A renovation of a flat | To check with the gallery: floors, the plot, the sewer, the structure's lines |

Items 2 (a reset and a clear on every stress input) and 3 (each label once in a year-by-year list) touch no part this PR adds; FLOW1 carries them across the tools.

## Checks

- `tests/load-example.test.ts`: the DSCR's loaded case gives its tested figures (1.83 on average, 1.47 in 2027-28, about ₹13.69 lakh carried, the same bars), equals the tested example figure for figure, has a hint for every figure; a marked paper keeps every block and carries the mark on every PDF page, every Excel sheet and every Word header.
- `tests/load-example.test.ts`, the project report: Meera Foods gives its tested figures (cost ₹29,63,403, DSCR 2.91 on average and 2.31 at its lowest) with nothing left to ask; each hint quotes the case's own figure; the marked paper carries the mark on every PDF page (over ten), every Excel sheet and the Word header.
- `scripts/site-check.mjs`, the project report's round: from empty and from a draft, the link and its line; the band named and focused; it opens on the check; the hints; machinery changed to 30 L is not kept; confirmed, the PDF is named and marked on every page; Clear puts everything back byte for byte, focus on the link.
- `scripts/site-check.mjs`, "Load a worked example": from empty and from a draft, the link and its line; the band named and focused; the figures; the hints; a figure changed moves the answer and is not kept; the PDF (and, from empty, the Excel and Word copies) marked on every page and named; Clear puts the device's storage, the tab's, the page's text and every field back byte for byte, and the focus on the link.

## Known gaps

- DSCR Professional mode's form shows no hints yet (Simple's report and the questions do).
- The project report's write-up step (the story a lender reads) is not filled in the example: it is the borrower's own words, drafted on their tap.

## For Rahul

- **Money:** a paper made while the example is loaded is free, with no pay gate: it is marked "Worked example: fictional" on every page and named so, like the free sample. The same holds on the project report: its full paper (all the tables and annexes) shows on screen in the example, and its PDF, Excel and Word copies download free, marked. Say if the example's papers should be gated like the user's own.

## For the roll-up

- The HANDOFF line waits: `docs/HANDOFF.md` is at 10,223 of its 10,240-byte cap on main, so no row line fits without cutting other lanes' rows. The line, for whoever frees room: `| EXAMPLE1 | **Load a worked example** (D-UX-398): the tools left in \`docs/rows/EXAMPLE1.md\` | L, high | "Read \`docs/rows/EXAMPLE1.md\`, then carry it on." |`
