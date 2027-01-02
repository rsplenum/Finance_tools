# The credit officer's desk: how each tool plugs in

One kit, `site/src/desk/`, taken from the project report (ARCH3, D-TECH-156). One tool a PR, in the order below (Rahul’s, 31-12-2026: Schedule, Estimate, Projections, then DSCR + CMA + Reference Parity Polish), each a visual PR that waits for Rahul. `npm run check-papers` proves every issued paper unmoved before each opens. **CMA data, the DSCR and loan eligibility are done** (DESK-CMA, 26-12-2026; DESK-DSCR, 27-12-2026; DESK-ELIG, 28-12-2026), and Rahul set aside "no input, figure or file moves" for all three: the officer’s brain, the paper and the workbook were rebuilt with the screen. For the tools still to come the row in `docs/TODO.md` stands until Rahul says the same. No figure is worked out in the kit: the engine gives each one, the tool puts it in words, the kit draws it.

## The contract

1. **`DeskConfig`**, once: `pre` (test ids), `steps` in order, `answer` (the step with the result), `pages` (of `notes`, `glance`, `assumed`, `report`).
2. **`const desk = useDesk(config, { next, empty, keep })`**: the step in hand, Enter, Continue, the empty boxes, focus and scroll. Mark the page `ref={desk.root} onKeyDown={desk.onEnter}`, each step `data-step`, and end each with `<DeskFoot>`.
3. **`const { rail, phoneBar } = desk.pane(officer)`**, at each drawing, from an `OfficerAdapter`: `queries`, `parts` (the case notes), `known` (figures before the answer), `verdict`, `gate`, and where the tool has them `assumed`, `paper`, `cover`. What is left out is not drawn.
4. **`<CockpitDesk>`** (from `desk/Cockpit`, loaded at the answer), from a `CockpitAdapter`: `levers`, `checks`, `benchmarks`, and where the tool has them `stances`, `versions`, `cushion`, `asks`.
   - `asks: { n: queries.length, onReview: desk.review }` says the officer's open checks under a full pass.
   - Each lock in `stances.keeps` names its `levers`; the kit hides a lock with none of them on the desk (D-UX-460). Pass a locked slider as `held: true`, at 0, so it stays in view and does not move.
5. **Shared words**: `viability`, `paperOpen`, `inLakhs`, `monthRead`, `HintsTick`, `OfficerAsks`. Never a second copy in a tool. A term, and the reason behind a bank's rule, comes from `docs/copy/indian-credit-language-reference.md`, the one source of both, before a query, a lever or a note is worded: its opening lists the subjects (working capital 3.12, capital 3.13, projects 3.14, security 3.15, documents 3.16).

6. **The Report tab is the kit's, never the tool's** (UX-100, D-DOC-49). Pass `paper: { doc }` and the tab draws the paper by itself: the section below.

## One report on screen, for every tool

Rahul, 27-12-2026: no PDF viewer, the PDF's design is frozen, and one HTML renderer for all seven tools. **A tool still to come writes no report-preview HTML**: not a cover, a contents list, a glance page, a table or a footer.

- **How it works.** `lay()` in `site/src/doc/layout.ts` breaks a `Doc` into pages for the PDF and notes, as it goes, what each page holds. `reportOf(doc)` (`doc/sheets.ts`) reads those notes; `doc/Sheets.tsx` writes them as HTML text and tables with SVG charts, in the theme's colours (`doc/sheets.css`). A page break, a running head, a chart or "Page 4 of 9" is the PDF's because it comes from the same pass.
- **What each tool gives**: its `Doc`, the one its PDF, Word and Excel copies are made from. Nothing else.
- **What it gets**: the cover and its drawings, the contents with each line a tap, the glance, every page with its head and foot, the chapter marks, locked pages with their numbers until the download is paid for, one column on a phone.
- **A new kind of block** is drawn once in `layout.ts` and once in `Sheets.tsx`, never in a tool's folder.
- **Where the four stand**: the Schedule and the Estimate give their `paper` to the desk. Projections shows its pages through `Sheets` in its preview pile, and needs only `paper` on the desk. Eligibility’s own pile (`eligibility/Report.tsx`) is deleted since DESK-ELIG.
- **What holds it**: `tests/report-sheets.test.ts` reads every tool's paper page by page, screen against PDF, and fails on a second renderer or a PDF viewer.

A query is tied to a box: `{ id, step, box, tone: 'stop' | 'ask', brief, eq, says, question }`. Where it passes a limit on the loan's share or the margin, `glance` says so under At a glance's means of finance. Review in the bar opens Case notes at the first query's card, so every query needs its line or `loose` place in `parts`. The engine finds it, `site/src/<tool>/officer-notes.ts` words it, as in `report/officer-notes.ts`. The kit's phone layout runs to 1,023 px, as the project report's did.

## The order

Queries in plain type exist in the engine today; those marked *new* need a rule there first, with its source and a test.

| | Tool | `officerQueries` | Cockpit levers | Notepad pages |
| --- | --- | --- | --- | --- |
| 1 | **CMA data**, done | `engine/cma-officer.ts` `cmaOfficerQueries`: the limit over the MPBF, net working capital, long-term funds, growth and margin against the books, holding days, TOL/TNW, ISCR, DSCR, cash, drawings, subordination | Eight (`cma/levers.ts`): CC limit, own capital, stock, debtor and creditor days, sales growth, gross margin, drawings; unsecured loans as own funds is a tick | All four; plain cover |
| 2 | **DSCR**, done | `engine/dscr-officer.ts` `dscrOfficerQueries`: the lowest year and the average with the cash short in rupees, a part year in the average, no drawings, a year living on depreciation, existing loans, all borrowings, a long moratorium, a thin rate or profit room; with `dscrMisfits` | Seven (`dscr/Cockpit.tsx`): loan, rate, tenure, moratorium, year-1 profit, growth, drawings; the repayment method is a table | All four; the DSCR’s own glance |
| 3 | **Loan Eligibility**, done | `engine/elig-officer.ts` `eligOfficerQueries`: which ceiling binds (income, property, age, own money), the funding gap, existing EMIs, a rate 1 or 2 points higher, variable pay, rent, business income, the age an income counts to | Six (`eligibility/Cockpit.tsx`): loan, price, tenure, existing EMIs closed, a co-applicant’s income, own money | All four; the eligibility’s own glance |
| 4 | **Repayment Schedule** | `schedule-links.ts` `scheduleMisfits`: tenure, shares, tiers, runs, balloon, prepay, rates | None | All four (Rahul, 31-12-2026, ledger UX-127); the loan year by year leads At a glance (`paper.glance`); no cover, no write-up. Since UX-128 it opens on three doors: the cash there is (`engine/cash.ts`), a type from the library, the maximum loan (`engine/cash-most.ts`) |
| 5 | **Construction Estimate**, done | `estimate-links.ts` `misfits`: height, lift, steel, plot | None: no benchmark to meet, so no cockpit, stance or gate | All four; the cost, then the drawn plan, lead At a glance (`paper.glance`); it opens there, not on Case notes, from the Rooms step on (`lead`) |
| 6 | **Financial Projections** | `projections.ts` `flagsOf`: growth, join-worth, join-loans, tl-due, tl-free, margin | `LEVER_ORDER`: capitalIn, drawingsPct, bankWc, debtorDays, stockDays, creditorDays | All four |
| 7 | **DSCR + CMA + Reference Parity Polish** | As they stand | As they stand | The shared field labels (`site/src/labels.ts`) and what rows 4 to 6 add to the kit, carried back to the first three |

Stances and the cushion need a search and a shock in that tool's own engine (`engine/viable.ts`, `fragilityOf`). The CMA and the DSCR have both, searched in a worker (`cmaMakeItWork`, `cmaFragilityOf`, `cma/stance-worker.ts`; `dscrMakeItWork`, `dscrFragilityOf`, `dscr/stance-worker.ts`), and so has the eligibility (`eligMakeItWork`, `eligFragilityOf`, `eligibility/stance-worker.ts`). Until a tool has them, leave `stances` and `cushion` out.

## Steps, as they stand

- **CMA** (done; the adapter to copy: `cma/desk.tsx`, `cma/Cockpit.tsx`, `cma/officer-notes.ts`): `stopsOf(way)` in `cma/heads.ts`; blanks from `gapsOf`; viability from `cmaLv.stands`.
- **DSCR** (done; `dscr/desk.tsx`, `dscr/Cockpit.tsx`, `dscr/officer-notes.ts`): `dscr/steps.ts`; a slider moves a seat (`engine/dscr-seat.ts`), the case as entered with only what was moved laid over it.
- **Eligibility** (done; `eligibility/desk.tsx`, `eligibility/Cockpit.tsx`, `eligibility/officer-notes.ts`): the engine's `questions(input)`, so the steps change with the answers. A slider moves a seat (`engine/elig-seat.ts`). The no-cost EMI, and a business sized on its DSCR, have no income ceiling, so they show the notes and the assumptions alone, with no glance, report or cockpit.
- **Projections**: `FRONT`, the books, growth, the loans, the result (`Projections.tsx`).
- **Estimate** (done; `estimate/desk.tsx`, `Worked.tsx`): six steps, the same in Simple and Expert. It brought four optional fields to the kit (`contract.ts`): `live`, what the notes bar says for a tool whose answer is an amount and not a pass or a fail; `lead`, the tool opens on At a glance while a picture is the point; `more` on an assumption, its source behind a tap; `told` on a line of the notes, false where the value shown is the tool’s and not the reader’s, so the count of answers stays true. Never call the tool, a page or a document an architect (rule 21). It also brought an optional `tab` to the desk’s settings: the page the notepad opens on, so the copy deck reads each page’s words (`tests/read/pages.ts`); a desk that moves its findings into the notepad needs the same, or the deck drops them unseen.
- **Schedule** (done; `schedule/desk.tsx`): `RepaySchedule.tsx`: kind, loan, long, instalments, own, answer.

## Each port is done when

- The tool's own rail, sheet, phone bar, Enter handler and Make it work are deleted, not kept beside the kit.
- Its figures, files and inputs have not moved: no box added (rule 17), the papers' tests as they were.
- What it needs and the kit lacks goes into the kit as an optional field, and `tests/desk.test.ts`, `scripts/report-walk.mjs`, `scripts/cma-walk.mjs` and `scripts/dscr-walk.mjs` still pass. Where the tool is paid for, `tests/paid-desks.test.ts` and `scripts/pay-walk.mjs` too.
- While its cockpit holds changes not used yet, the queries, their count, the bar and At a glance read those changes (`preview` in `contract.ts`); its Changes list puts the borrower’s own levers first (`first`, `effects`).
- When every lever is locked the stances say so ("Unlock a lever to search"), and Case notes say whose figures they show while a trial is on: both are the kit’s, so pass `held` levers and `preview`.
- It is walked at 390 and 1440 px, light and dark: empty, half filled, a loss, a pass; and Rahul has seen it.
