# REC1: every paper its own record (26-11-2026)

The row: `docs/REPORT-REVIEW.md` §6 row 8 and §9 option (a), D-DOC-26. Rahul opens two versions of one report: the same number, version 1 and version 2, each page's footer saying what it was made from.

## Done

- `engine/report-record.ts` (new, pure):
  - the fingerprint of the answers: SHA-256 of the answers in a fixed order, shown as twelve letters and digits in three groups;
  - the edition of the rules and wording: the library pieces used, id@version, and the trade's rules;
  - the report's number: FS, the year, and six letters from the first version, with no 0, 1, I or O;
  - the version: the same answers and edition give the same version back, with its own date; anything new is the next version, and old versions are never overwritten.
- `site/src/report/record.ts` (new): the record on this device, under `records:report:v1`, by the business's name. It holds only the number and, for each version, its date, fingerprint and edition, never the answers. A provisional draft is stamped but not kept. With storage blocked, the paper is still stamped as version 1.
- `site/src/report/document.ts`: `reportDoc` stamps the paper. Version line: "Report no. FS-2026-FWG5EZ, version 2 · 28 November 2026". Then, on every page: "Answers 5254-DEBD-1F31 · Rules and wording 4BE0-9152-5322" (moved by the review to chapter 12, once). The worked example keeps its fixed number FS-2026-SNK-0001 and gains the second line.
- `site/src/report/paper.ts`: `PaperMeta.record`, added to the footer (a small change after PAPER2a merged).
- `site/src/privacy.ts`: one sentence on what the device keeps; the date is now 26-11-2026.
- Tests (`tests/report-record.test.ts`):
  - SHA-256 against the FIPS 180-4 examples and Web Crypto's own hash;
  - order-free fingerprints;
  - a number that stays and versions that only add;
  - two versions of one report through `reportDoc`;
  - the store holds no answer.

## Assumed (said in the PR)

- A report is known by the business's name on this device: a new name is a new report. CASE1's list of reports may give it a real id.
- Only a final paper adds a version, so a half-filled page downloaded many times does not use up versions.
- The fingerprint leaves out the report's own number, version and date; the date of the download is not an answer.
- The page's Clear all (EMPTY1's file) does not clear the record. Versions outlive a cleared draft, so the next paper for that name goes on numbering. CASE1 can offer to forget a report.

## Decision lines for the roll-up

- D-DOC (REC1): report number FS-yyyy-XXXXXX from the first version, kept on the device under a fingerprint of the business name. Version = a new set of answers or a new edition. Footer on every page: the number, version and date; the answers fingerprint and rules-and-wording edition once, in chapter 12 (REC1 review, after Rahul 16-11-2026). The device keeps hashes only.

## Left

- CASE1: the list of reports and versions on the device (reads `records()`).
- PAPER2b point 4: the provisional draft (`provisionalDraft`) carries no stamp yet. Add one when PAPER2b reworks it.
- The DSCR, estimate and CMA papers: the same stamp, a small step each (`engine/report-record.ts` is shared).

## Review (27-11-2026, at the row's effort)

Checked:

- **The record's rules**: run on a borrower's own report, the same answers on two days give the same number, version and date back, and one changed answer gives version 2 under the same number (also in the tests). Read in the code: a provisional paper is stamped and not kept; with storage blocked the paper still reads version 1. The number's six letters come from a 32-letter alphabet with no 0, 1, I or O, read from whole bytes (256 ÷ 32 = 8), so every letter is as likely. SHA-256 is tested against the FIPS 180-4 examples and Web Crypto.
- **The paper read back from the PDF** (pdf.js), on a business named at length: the footer "Report no. FS-2026-…, version 1 · 27 November 2026" sits on one line beside "Page 2 of 23" on every page but the cover (the longer footer with both fingerprints also fitted, before it was moved).
- Rules 12 (no figure from the record; the stamp is words and hashes), 13, 19 (no PAN, GSTIN or answer on the device or the paper), 20 and 21 hold. Rule 17 not touched. The page's layout is unchanged; the privacy page gains two sentences (the site check walks it at 390 px).

Found and fixed:

- **The business's name stayed on the device in plain words.** The record was kept under the name as typed ("asha snacks"), and it outlives Clear all, while the privacy page said only fingerprints were kept. It is now kept under a fingerprint of the name (`keyOf` in `site/src/report/record.ts`; `recordOf(name)` finds it). The store test looked for "Spice Works" with capitals only, so the lower-cased name slipped past it; it now looks for every word of the example in any case.
- **The privacy page did not say the record outlives Clear all.** It now says the name is kept only as a fingerprint and that the record stays after Clear all, so the next paper keeps the report's number (`site/src/privacy.ts`, dated 27-11-2026; `tests/privacy.test.ts` holds both sentences).
- **The fingerprints were on every page's footer**, which Rahul's SPEC2 review (16-11-2026, point 4, `docs/REPORT-REVIEW.md` §10) took off: "Footer: just 'Made using FinSight'"; "No fingerprint". D-DOC-26 (15-11-2026) asks only that they be printed on the paper. They now print once, after "What this report is" in chapter 12, as a sentence: "This version was made from the answers … with the rules and wording …. The same answers and rules make the same paper again; a changed answer makes a new version." The footer keeps the number, version and date, so a loose page is still known (`recordLine` in `engine/report-record.ts`, `paperFromTree` in `site/src/report/paper.ts`; tests in `report-record`, `report-paper`, `report-page`). Rahul can overrule.
- Main brought in (O3, EMPTY1, NEW4): only `docs/MAP.md` conflicted, regenerated.
- **Outside the row, found by the ship's site check: the focus fell to the page for a frame after a step** (WCAG 2.4.3). Preact runs `useEffect` after the next frame, by which time the browser has dropped the focus from the last step's button; the DSCR's and the estimate's answer headings and the answers' Done button took it only then, so the check's two-frame wait sometimes landed in the gap (reproduced 1 run in 4 on /dscr/ plan). The three now take the focus at commit (`useLayoutEffect`: `site/src/dscr/Worked.tsx`, `site/src/estimate/Worked.tsx`, `site/src/Fold.tsx`), as five other parts already did.

Noted, not changed:

- "Answers" fingerprints the whole input the tree is made from: the answers and also the engine's statements and the trade's rules. It never misses a changed answer, and a changed engine figure also makes a new version, which is safe; the label reads narrower than it is.
- A provisional paper for a report already kept reads the next version number without keeping it, so two provisional papers can both read "version 3". They carry the Provisional mark; only a final paper is a version.
- `site/src/report/document.ts` is also changed by the PAPER2a review (A.11) near the lines REC1 changes: whichever merges second brings main in.
