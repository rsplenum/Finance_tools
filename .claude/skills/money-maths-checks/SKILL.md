---
name: money-maths-checks
description: Rules and a checklist for any calculation of money in this repo - DSCR, EMI and repayment schedules, interest, tax, projections, FOIR, LTV, eligibility, the largest loan or the shortest tenure - when writing it, changing it, testing it, quoting a computed figure to the owner, or judging someone else's formula (another AI's, a spreadsheet's, a reviewer's). Use it before touching engine/ or any test of figures, and before stating a computed number in chat, even for a quick check.
---

# Money maths checks

Two projects taught this the hard way. In the home-loan appraisal tool, every test written from the model's own understanding passed while the owner's Excel showed the maths "way off". In this repo, a DSCR formula from an outside review looked clean but taxed profit before interest, which turns a loan that passes into one that fails. The figures are the product: a wrong one costs a borrower a loan, or a lender a default.

## Where numbers come from

- Only the engine (`engine/`, pure TypeScript, no DOM) computes a figure a user sees. Pages and documents turn its results into words; they never add, round-and-sum or convert amounts, and no AI output is ever a figure shown to users.
- A paper's figures cast in whole rupees, its parts adding to its printed totals (`engine/cast.ts`, row CAST, 05-12-2026): the cast is for printing only, and every engine check reads the exact report; fed cast figures, `worthOf`'s checks failed and the IRR vanished from the page without an error.
- Work out every figure twice, by different routes (step by step, and a closed form or another method), and withhold it when the two disagree (`engine/dscr-check.ts`). The simulation (`npm run sim`) checks invariants over random cases.
- Rules, benchmarks and rates live in dated data files under `engine/data/`, each with its source and date, marked unverified until confirmed. Never hardcode a lender's norm (a "bank target of 1.25"): lenders differ.
- Before changing a figure or a rule, read its links: `docs/MAP.md` (written by `npm run twins` from a sweep of the repo) lists every file quoting each worked case's figure, reading each rule in `engine/data/` and quoting each sentence a test checks; the hook names them before the first edit. Change every typed copy and note in the same commit, then run the checks once (`npm run map:take` takes a figure the engine moved; `tests/map.test.ts` holds the map to the engine). A script quotes a figure by its id (`say()` in `scripts/figures.mjs`), never a typed copy.
- A missing or unreadable input is never taken as 0. List what is needed and keep the result provisional; only the assumptions in `engine/data/defaults.json` may stand in, each shown with its reason.

## Rates read from a source

- A listing with a plural title ("ceiling lights", "robe hooks") may price a pack: read how many it holds before taking its price as one item's.
- Read a source's note on GST once, and tag every item that cites it alone the same way: before GST adds 18%, an MRP or retail price already includes it.
- Before bundling one item into another's set (a lock with a door, a mesh with a window), look in `engine/data/architect.json` for another family priced on the same quantity. A line cannot be switched off by itself, only its section, so the user cannot take out a double count.
- A search summary is a lead, not a source: open the page and read the figure before taking it.
- Read a page's notes, footnotes and worked examples before checking or recording a figure from it: a page that calls its prices illustrative, indicative or examples is a lead, not a check, and a scheme's worked examples settle the order of steps and the rounding its text leaves open.
- A script that fills missing values touches only missing values: it prints each value it changes, old and new, and stops on one already set.
- Add a tax or a factor only to the part of a rate that its source quotes; keep parts from other sources apart in both computations.

## Where test figures come from

- From the owner's fictional cases worked at home, or a public worked example with its source. Never from the owner's office or employer, not even anonymised (D-BIZ-02). Until the owner confirms, call them model-worked.
- Never type an expected figure from memory: copy it from the hand-worked comment in the tests, or work it out a second way first. In September 2026, case A's yearly DSCRs typed from memory were wrong; the test caught it.
- Before quoting a figure to the owner in chat, compute it a second way (a short TypeScript script apart from the engine, or a hand check; never Python, D-TECH-120) and say how. A price derived from another (a cache read from an input price) is quoted with its ratio and source, and worked twice like any figure.

## Traps in Indian lending maths

Check each one when writing or reviewing a formula:

- **Tax** is on profit after interest and depreciation. Taxing profit before interest removes the interest's tax saving and understates DSCR. Example: Rs. 50 L at 10% over 5 years, profit Rs. 18 L taxed at 25% gives a year-1 DSCR of 1.15, not 1.06, and 1.23 with Rs. 4 L of depreciation.
- **Tax allows only what the law allows this year, which is not the profit and loss account.** Before any line reaches the tax, ask of it: did the money move this year, and does the law let it be claimed this year? Interest added to a loan (a holiday, a funded interest loan) is not paid: no deduction until the instalments repay it (s.43B, Explanation 3D, Income-tax Act 1961; its 2025 Act section to be confirmed). Interest before an asset is first put to use goes to its cost and comes back as depreciation (s.36(1)(iii) proviso). The same class: depreciation at tax rates, not the books'; sums due to a bank or an employee claimed only when paid (s.43B); preliminary expenses spread over five years (s.35D); losses set off (D-POL-28). When an engine charges a cost in the profit, say whether the tax sees it in the same year. In November 2026 the DSCR deducted a holiday's added interest in the year it was added; both computations agreed, as both made the same choice (D-POL-16), and Rahul caught it on the paper.
- **Who the borrower is sets the tax.** A flat rate suits a company or a firm. An individual (a proprietor) pays slab rates, which are far lower on small incomes, so a flat 31.2% can overstate tax badly. Say which is used.
- **Depreciation** is a non-cash cost: it lowers tax and is added back to cash.
- **The average DSCR** is usually total cash available ÷ total debt service; the mean of the yearly ratios is a different method. Never average rounded ratios.
- **A year with no debt service** is "not counted", never 0.00 or "deficit".
- **DSCR is worked out once per financial year (April to March), over the whole year** (D-POL-05). In the year a loan starts or ends, count the year's full income and existing EMIs against only the new loan's instalments that fall in that year. Never share the income by months: the business earns all year. Those part-years show a high DSCR and lift the average, so always show the lowest year beside it.
- **Moratorium**: interest is paid and no principal; the first instalment comes after it.
- **EMI** is exact (as Excel's PMT); banks round it up to the rupee, so say which. An equal-principal loan has no single EMI.
- **Existing loans end.** Say whether they are assumed to run through the new loan.
- **Existing loans' interest is a cost before tax.** Taken as one EMI a month below the tax, a running loan's interest saves no tax and the DSCR is low by that tax (D-POL-18). The second computation shares the inputs, so it never catches a modelling choice: a choice that "errs low" needs an outside worked case with that very input.
- **A long schedule at a high rate** grows every rounding by (1 + r)^n into its last instalments (42,000 times at 36% over 360 months, PROVE2): when two routes part there, find the route that subtracts large figures or powers a rounded 1 + r and mend it (`docs/GOTCHAS.md`); a tolerance that scales with size is right only where a double cannot hold the figure closer.
- **Show enough decimals** that a ratio never contradicts its verdict (1.4996 against a target of 1.50). One printer does it for every tool, `ratio(n, level)` in `site/src/worked/Mend.tsx` (D-POL-85): two places, four where two would cross the benchmark. Never cut (floor) a ratio for one screen while another rounds it.
- **Lakh and crore**: show 12,34,567, and accept "12 L" and "1.2 Cr" typed.
- **Where income ends** (retirement), model the boundary: the tiers end there. Never show Rs. 0 or "does not work" for a later period (the appraisal project).
