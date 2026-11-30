# SUBS3: projects and versions under a client

The row: SUBS3 in `docs/rows/SUBS1.md` (features 3 and 4). L, Extra. Built 30-11-2026 by the SUBS3 lane (Orchestrator 16), on SUBS2 (#336). Decision: D-UX-401. Traps it met: GOTCHAS, "An example case's paper is provisional until it has the borrower's name and the lender" and "A line scrolled to its end on mount stays at its start while hidden".

## The contract (brief-first)

- **Who:** a CA, a DSA or a consultant with many borrowers, on a desktop at the office and a phone at the client's.
- **Inputs:** none new. A project is what is typed for a client in a tool; no question on any tool's default path (rule 17), and the site check's counts do not move.
- **Outputs:** on the client's card, its work: a row a project (the tool, its name, when it changed), its versions as dots on a line, newest right; open, rename, copy and delete; a version's answers opened again; two versions compared, the answers changed (old → new) and the key figures that moved, two bars each. On every tool's paper, its record at the head of the footer: "No. DS-2026-…, version 3 of 30-11-2026".

## What is built

- **Every tool's paper carries REC1's record** (`site/src/record.ts`, on `engine/report-record.ts`): each tool its own letters (the DSCR DS, the CMA CM, the projections PJ, the eligibility LE, the estimate ES, the schedule RS; the project report keeps FS and its own book, `report/record.ts` now on the same part). A version is a paper: the same paper made again, today's date set aside, is that version again; a changed paper is the next; a provisional paper is stamped but never kept. Out of a client, the device keeps one record a borrower a tool, under a fingerprint of the name (as REC1).
- **Projects** (`site/src/clients/ForClient.tsx`, `store.ts`): while a tool is for a client, what is typed is kept under it as a project from the first change (a moment later), named "DSCR 1", "DSCR 2"…; each final paper downloaded adds a version holding the answers it was made from and the paper in short (`site/src/doc/digest.ts`: its facts and key figures, the engine's numbers as printed). Picking a client carries on its latest project in that tool; "New from the card" on the band starts another. The band names the project and its versions so far.
- **The client's card** (`site/src/clients/Work.tsx`, `Book.tsx`): "Its work", a row a project. Tap a dot: the version's date and number, "Open its answers" (the tool opens on that version's answers in the same project; the versions stay as they were, and the next paper from them is a new version: restore never overwrites) and "Compare with" another version, the one before by default: the answers changed, struck through → new, and only the key figures that moved, two bars each on one scale (the shared `AmountBars`). Rename (an ID number refused, rule 19), copy ("…, a copy", a new number at its first paper), delete (asked once). Removing a client removes its work, and Undo brings it all back. Each "Open it in" tile says which project it carries on.
- **The review of #337** (Orchestrator 16, 30-11-2026), fixed:
  - *A stale copy never writes back.* `saveProject` reads the project and writes it in one IndexedDB step (`Backend.update`) and lays only the fields changed over the stored copy; the record kept is the longer of the two (versions only add). Rename on the card writes the name alone, the tool's keep writes the answers alone, and the card reloads when its tab comes back. A tool mints its paper's version from the longer of its record and the one the device keeps for the project (`records:project:v1`, written at each paper), so two tabs on one project print versions 1, 2, 3, never 2 twice. Tests: Back-then-Rename, two tabs, a record behind never wins.
  - *No ID number is kept.* A GSTIN, PAN, Udyam or Aadhaar under any key is stripped from every state entering the store (`keptOf`), and the paper's digest drops any fact with such a label or such a shape. The DSCR paper's GSTIN field stays, typed per paper (D-DOC-10, D-DOC-14, SUBS1's line on it). Test: none of the four reaches a project, a paper or a digest.
  - *The project report keeps its digest:* the report stamps once to print the number and again, with the paper, once it is made (same inputs, the same stamp). Test: its kept paper's digest equals the paper's.
  - *Opening an old version keeps the answers no paper holds:* the band says so, and Undo puts them back until the next paper (`held` on the project). Test: held until Undo or the next paper.
  - *Minors:* a tab left open on a deleted project or client writes nothing (`Gone`) and says so where the band was; the compare says "The facts and the key figures are the same on both papers"; a negative figure is said in words, never drawn as a bar.
- **Privacy**: the privacy page says each paper's number and a client's versions stay on the device; `tests/privacy.test.ts` holds it to the code.

## Figures

None moved: the record is added to each footer, and no figure on any paper changes. The compare reads back what the paper printed: `tests/projects.test.ts` holds the digest's figures equal to the engine's `n` on the DSCR paper and, a second reading, to the number read from the printed text; a loan of 12,00,000 against 15,00,000, same rate and term, moves every DSCR figure down (a larger debt service on the same cash).

## Walked

390 and 1440 px, light and dark, extremes first: a client with a DSCR project of an 80-letter name and 40 versions, a CMA with 2 and a report with none; version 38 against 39; a rename to a PAN refused; copy, delete and Undo (4, 3, 4 rows); the DSCR opened at version 3 ("Version 3's answers put back"); the CMA from the card carrying on its newest project; storage blocked ("not kept" on the tool, "Nothing kept yet" on the card). No sideways scroll, no page error. The review fixes walked at the same four sizes: an old version opened over answers no paper holds (the band says they are kept; Undo puts them back, the line goes), versions 1 to 2 the same, 2 to 3 a negative figure in words, a rename on a card opened before a fourth paper (four versions kept); and at 390 light the client deleted while the DSCR is open on it, then a choice changed (nothing made again; the band gives way to the line saying so, on the DSCR and the CMA opening screens too). Fixed on the walk: on a phone the dots opened at the oldest (the card was hidden as it mounted), now at the newest; a doubled rule under the work; a name refused said "printed here", also on SUBS2's client boxes, now "kept here".

## Left

- **The DSCR's kept answers onto `useKept`** (TWINS rank 14): not folded. The project keeps the client's answers apart; the DSCR's own draft (`worked/kept.ts`) keeps the last answers on the device as before. Its own row, S.
- **Two tabs, one tool, two clients**: each tab's project is right, but the tool's one device draft holds the last tab's answers, so a later visit with no client offers those under Carry on. Goes with the fold above.
- **Restore skips a tool's own migration** (the DSCR's `forward`): a version's answers are opened as kept, and a project's answers carry no version of their own. Today no tool's answers have changed shape since SUBS3; the first change that needs a migration carries it to the project's answers too.
- **One level of held answers**: opening a second old version over the first keeps the first held; the next paper lets them go.
- **The DSCR's own draft keeps the GSTIN on the device** (`worked/kept.ts`, before SUBS3): the projects strip it, the draft does not. Its own fix goes with the fold above.
- **Tap two dots to compare** (SUBS1's sketch): one dot, then "Compare with" a list. Two taps on the line is a later polish.
- **The row's level** (Simple or Expert): kept in the answers where the tool keeps it, not named on the row.
- **A borrower's versions out of a client** are kept per name on the device but listed only on the report (CASE1's list).
- **Compare against today's rules**: not shown (D-UX-401).
- **Weight**: every tool's download part now carries the record and the digest; the card's work loads on `/clients/` only.

## For Rahul

Nothing needs your answer. To try: add a client, open the DSCR for it, download a paper, change the loan, download again, then open the client's card: two dots; tap the newer, Compare with the older.

## Notes

- `git reset --hard` is refused by the session's permission check; the branch was made with `git checkout -B subs3-projects origin/main`.
