# REC1: every paper its own record (26-11-2026)

The row: `docs/REPORT-REVIEW.md` §6 row 8 and §9 option (a), D-DOC-26. Rahul opens two versions of one report: the same number, version 1 and version 2, each page's footer saying what it was made from.

## Done

- `engine/report-record.ts` (new, pure):
  - the fingerprint of the answers: SHA-256 of the answers in a fixed order, shown as twelve letters and digits in three groups;
  - the edition of the rules and wording: the library pieces used, id@version, and the trade's rules;
  - the report's number: FS, the year, and six letters from the first version, with no 0, 1, I or O;
  - the version: the same answers and edition give the same version back, with its own date; anything new is the next version, and old versions are never overwritten.
- `site/src/report/record.ts` (new): the record on this device, under `records:report:v1`, by the business's name. It holds only the number and, for each version, its date, fingerprint and edition, never the answers. A provisional draft is stamped but not kept. With storage blocked, the paper is still stamped as version 1.
- `site/src/report/document.ts`: `reportDoc` stamps the paper. Version line: "Report no. FS-2026-FWG5EZ, version 2 · 28 November 2026". Then, on every page: "Answers 5254-DEBD-1F31 · Rules and wording 4BE0-9152-5322". The worked example keeps its fixed number FS-2026-SNK-0001 and gains the second line.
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

- D-DOC (REC1): report number FS-yyyy-XXXXXX from the first version, kept on the device by business name. Version = a new set of answers or a new edition. Footer on every page: answers fingerprint and rules-and-wording edition. The device keeps hashes only.

## Left

- CASE1: the list of reports and versions on the device (reads `records()`).
- PAPER2b point 4: the provisional draft (`provisionalDraft`) carries no stamp yet. Add one when PAPER2b reworks it.
- The DSCR, estimate and CMA papers: the same stamp, a small step each (`engine/report-record.ts` is shared).
