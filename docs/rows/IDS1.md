# IDS1: no ID number anywhere

The row: point 7 of SUBS1's recommendations, accepted by Rahul on 30-11-2026 (D-BIZ-39): "the site has no fields for PAN, GSTIN, Udyam or Aadhaar, and every box refuses a number shaped like one." S, high. Built 30-11-2026 by the IDS1 lane (Orchestrator 16), branch `ids1-ids`. Decision: D-DOC-34 (supersedes D-DOC-10 and D-DOC-14 on the GSTIN).

## What is built

- **One shared part, `site/src/ids.ts`.** It knows the shape of each ID: a PAN, a GSTIN, an Udyam number, and an Aadhaar number only when its 12 digits pass Verhoeff's check, so a phone, a pin code or an amount is not taken for one. It holds the words said under a box, what a paper prints (`onPaper`), what a paper still needs (`textNeed`) and the cleaning of a draft (`withoutIds`). A box of figures is never touched. It replaced three copies of the ID shape (`report/read.ts`, `doc/digest.ts`, `clients/store.ts`) and six copies of the box's English-letters check (one in each tool).
- **The DSCR's GSTIN box is gone**, and so is its line on the paper (PDF, Excel, Word, print). The closed line under the download now reads "The business, address and purpose"; the header prints them one to a line under the lender.
- **Every box of words refuses one**: `TextField` (all tools, both modes), the project report's read-back boxes, the summary's text boxes and the words' editor. The ID message comes first, then the English-letters one. The paper leaves the text out and lists "…, without the ID number" as still needed, so the paper stays Provisional.
- **A draft loses one as it is read and as it is kept**: the device draft (`worked/kept.ts`, now `keptRead`), the tab drafts (`fields.tsx`), a client's work and a paper's answers (`clients/store.ts`), and what a paper said (`doc/digest.ts`). The report's words send none to the AI (`narrativeOf`).
- **The privacy page** says it in one sentence under "What you type stays on your device".
- Tests: `tests/ids.test.ts` (the shapes, Verhoeff worked digit by digit, the cleaning, an old DSCR draft with a GSTIN and a PAN in its address opening without either); `tests/dscr-document.test.ts` (each of the document's boxes refuses each kind; a PAN in the address prints in no format; an old draft's GSTIN prints nowhere); the site check types a PAN into the DSCR's address at 390 px and follows its need to the box.

## Choices made (one line each)

- The shared part sits in a new `ids.ts`, not in `privacy.ts` as the brief said: `privacy.ts` holds the policy page's words, and importing it would put that whole text into every tool's bundle.
- Kept: the estimate plan's signature line "GSTIN, if registered:" is a blank the contractor writes by hand on the printed paper, not a box on the site.
- Kept: `gstinOk` in `site.ts` checks Rahul's own GSTIN for the invoices (P1d), not a user's; it is on the twins row as a copy on purpose.
- The worked step-by-step questions (`worked/Ask.tsx`) take only figures, dates and choices, so they need no refusal; the clients' search boxes keep nothing.

## For Rahul

Nothing to decide. A borrower who typed a GSTIN into the DSCR before today finds it gone when they come back, and their papers no longer print it.
