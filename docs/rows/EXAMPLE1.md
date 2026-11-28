# EXAMPLE1: Load a worked example

Rahul, 28-11-2026: "Have we removed the option of see a worked example from all our modules? We need to be really creative here with this, because this see the worked example will help the user understand what they need to fill, how they need to fill it, and what will be the output product. But I want to do it in a slightly different way. Than before." Then, on a film offered for it: "That's a video, I was hoping for what we had so that a user can load a worked example and see for himself what the product can do in terms of inputs it takes and output it gives."

Size L, product shape (D-UX-397). Branch `example2` (the first try, `example1`, is left alone).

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
| DSCR | Asha Traders, a fictional new firm borrowing ₹12 lakh (the case it opened on before EMPTY1: ₹6 lakh a year growing 5%, ₹12 lakh at 12% over 5 years) | built, unit and browser checked |
| Project report | Meera Foods (`site/src/report/example.ts`, D-UX-342) | next |
| Estimate | the Pune flat (`site/src/home/story.ts`) | after |
| CMA | case K (`site/src/cma/home-case.ts`); `cma4` and `film4-cma` change the CMA: a thin hook, main merged in first | after |
| Projections | after #295 (PROJ1b) merges | waiting |
| Loan eligibility | after ELIG2 (`elig2-loans`) merges, with its new case; else EXAMPLE1b | waiting |

## Checks

- `tests/load-example.test.ts`: the DSCR's loaded case gives its tested figures (1.83 on average, 1.47 in 2027-28, about ₹13.69 lakh carried, the same bars), equals the tested example figure for figure, has a hint for every figure; a marked paper keeps every block and carries the mark on every PDF page, every Excel sheet and every Word header.
- `scripts/site-check.mjs`, "Load a worked example": from empty and from a draft, the link and its line; the band named and focused; the figures; the hints; a figure changed moves the answer and is not kept; the PDF (and, from empty, the Excel and Word copies) marked on every page and named; Clear puts the device's storage, the tab's, the page's text and every field back byte for byte, and the focus on the link.

## Known gaps

- DSCR Professional mode's form shows no hints yet (Simple's report and the questions do).

## For Rahul

- **Money:** a paper made while the example is loaded is free, with no pay gate: it is marked "Worked example: fictional" on every page and named so, like the free sample. Say if the example's papers should be gated like the user's own.

## For the roll-up

- The HANDOFF line waits: `docs/HANDOFF.md` is at 10,223 of its 10,240-byte cap on main, so no row line fits without cutting other lanes' rows. The line, for whoever frees room: `| EXAMPLE1 | **Load a worked example** (D-UX-397): the tools left in \`docs/rows/EXAMPLE1.md\` | L, high | "Read \`docs/rows/EXAMPLE1.md\`, then carry it on." |`
