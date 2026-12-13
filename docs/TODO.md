# What is left to do: the one master list

Rahul, 05-12-2026: "Let's operate from the .md master list of things left to do." Every row still to build and every question only Rahul can answer are here, and only here. A session builds the top open row, ticks it off here in the same PR, and adds any new row it finds. Rahul starts every row himself (D-TECH-138): the session before gives him its start prompt, filled in from `docs/LANES.md` ("The start prompt Rahul pastes"), with the model and effort on its line. The row names its plan file and skills.

How a row runs (KEEP1, 05-12-2026): `npm run preflight -- <files>` before the first edit (what else to change, which tests, the traps); the tests it names while coding; one `npm run ship -- "<message>"` at the end. CI runs every test, the build and the smoke check (D-TECH-141); the look is Rahul's, by eye.

## Next, in this order


Every row below was written before Rahul's last word on the two ways (D-UX-435, 09-12-2026): Simple and Professional are one walk with one layout; Simple asks only what sets the case and assumes the rest, each with its reason; Professional shows each step's assumptions, marked Assumed, to change. Where a row, a demo or a plan reads otherwise, D-UX-435 wins, and no row undoes MODE1b, MODE2c, MODE3c or the CMA's walk. Rows done before 13-12-2026 are in `docs/archive/TODO-DONE.md`.

| Row | What Rahul gets | Size, effort, model | Plan file; skills |
|---|---|---|---|
| FLOW3 (Rahul’s three choices in, 09-12-2026, D-UX-433; one tool a row; **the DSCR, the project report and the estimate built 09-12-2026, the CMA 12-12-2026** (`docs/rows/FLOW3.md`, their after views in `docs/rows/flow3/after/`); **left: the projections, then the schedule**, one a row) | Each tool’s walk built from its STEP1 demo (`docs/design-reference/step-demos/README.md`), the DSCR first, then the report, the estimate, the CMA, the projections and the schedule. Rahul’s choices (D-UX-433): **the case rail on the right** on every tool, as the eligibility has it (FLOW2’s left rail on the DSCR moves right; the walk-and-space skill’s “left” gives way); **the DSCR’s answer at the end**, no live figure beside the questions; **the CMA’s books in eight steps** by the accounts’ own sections (the 25-box grid gone), the projections sharing them. The before views are in `docs/rows/flow3/before/` (390 and 1440 px) so Rahul compares before and after | L, high, Opus | `docs/rows/FLOW3.md`, `docs/design-reference/step-demos/README.md`, D-UX-435; walk-and-space, smooth-flow, show-dont-tell |
| EST9 | The construction estimate for a factory (UX-20.1) | L, Extra, Opus (Rahul, 13-12-2026: no Fable) | `docs/REVIEW-LEDGER.md` UX-20.1; brief-first, smooth-flow, walk-and-space |
| CONV3 | The working-capital limit and its interest grow with the business | M, high, Opus | `docs/CONVENTIONS.md` "The fix rows", CONV3; money-maths-checks, loan-cash-model |
| CONV2 | One definition of each ratio in the report and the CMA; interest cover after depreciation (D-POL-57) | M, high, Opus | `docs/CONVENTIONS.md` "The fix rows", CONV2; money-maths-checks, loan-cash-model |
| PROVE6 | The report's "what would mend it" misses a level and offers no change (4 businesses in `docs/PROVE.md`); its least case met when tried again in PROVE1, so find the world that shows it first | S, high, Opus | `docs/PROVE.md`, `engine/viable.ts`; money-maths-checks |
| FIND2 | The part first year. Part (1), an instalment before the first sale, was answered by PROVE1: the report now asks in plain words with two cures (F4b64 no longer shows, checked 13-12-2026). Left: a part first year's DSCR sets no suggestion (D-POL-58): the report doubled a sales target to mend the DSCR of 6 months of sales (Fbde0); the suggestion comes from the first full year, and the cure that fits (the holiday, the start) is offered | M, high, Opus | `docs/FINDINGS.md`, D-POL-47, D-POL-30, D-POL-49, D-POL-58; money-maths-checks, loan-cash-model |
| FIND3 | Stop asking the wrong thing. (1) A business that loses on every sale (costs that move with sales above the sales) gets the verdict in plain words, not a refusal at the field (F5fa2); PROVE3, the eligibility's side, done in ELIG9. (2) The projections ask only what the years ahead use: no term-loan rate of an interest-free loan, no cash-credit rate before any limit is projected (Fdb34, Fa87f, F2a97; all four still show on 13-12-2026, `npm run find -- again <id>`) | M, high, Opus | `docs/FINDINGS.md`; money-maths-checks, loan-cash-model |
| FIND6 | The DSCR's form screens have no main heading, in both ways at 1440 px (25 screens, `npm run journeys -- dscr pro 1440 seed=10`, 13-12-2026). Was: Back landing with Simple \| Professional under the top bar (Fed8a), no longer seen since FLOW3 | S, medium, Opus | `scripts/journeys.mjs`, `site/src/dscr/`; accessibility, smooth-flow |
| SIM0b | `npm run walk` for the DSCR, estimate, CMA, projections and eligibility | S, high, Opus | `docs/rows/SIM.md` SIM0 |
| SIM1a | The Moradabad case flown month by month; a failing project told once, with its cause | L, Extra, Opus (Rahul, 13-12-2026: no Fable) | `docs/rows/SIM.md`; brief-first, money-maths-checks, loan-cash-model |
| READ | ChatGPT's next reading through the three gates, whenever Rahul brings one | S, high, Opus | `docs/READER.md`; money-maths-checks |
| ELIG15c (waits on Rahul) | What ELIG15b left, each needing Rahul first: a rent's tax from the applicant's one ITR figure when its own box is blank (D-POL-63 settled it as the slab share, `rentTax`: Rahul's word to change); a lease's (LRD) maintenance, which is not asked yet: how a lender takes it off the lease rent (a rule with its source in `engine/data/eligibility.json`) and whether it is asked under More options (the question ceiling, CLAUDE.md 17); the loan asked's plans with bullets planned (today one EMI only, as the aims) | M, high, Opus | `engine/eligibility.ts`, `engine/eligibility-check.ts`, `engine/data/eligibility.json`; money-maths-checks, loan-cash-model |
| ELIG16 (Rahul to say which) | What EL-19 and EL-20 drew and ELIG13 did not build, each a choice of Rahul's: optional boxes under one closed "More options" on each section (EL-20; today they stand open on the sheet, marked by "Leave it out"); an income a year as three columns, FY by FY, in one table (EL-19 point 3; today the latest year and, under it, the two before); steadiness read from the years typed instead of the "3 years running" tick, with rent on the applicant's own property exempt (EL-19 points 5 and 7); a salary's "In work since" and the three-year rule (EL-19 point 8); one tab of all incomes across applicants (EL-18). The Simple and Professional pill is built (ELIG18) | M, high, Opus | `site/src/eligibility/Sheet.tsx`, `engine/eligibility.ts`, `engine/data/eligibility.json`; brief-first, smooth-flow, money-maths-checks |
| DENS1 (proposed; waits on Rahul) | Desktop density for the boxes every tool shares (EL-17 point 10), once ELIG13's size is agreed: from 1024 px a box about 40 px tall with 16 px figures and as wide as what it holds, short boxes side by side; 44 px on a phone as now; the DSCR, the report, the estimate, the CMA and the projections walked at 1440 px | M, high, Opus | `site/src/fields.tsx`, `site/src/AmountField.tsx`, `docs/DESIGN.md`; show-dont-tell |


## Then, before the launch, in this order (Rahul, 10-12-2026, D-BIZ-52)

The rows above first, then:

1. **The paid tier**, each started by Rahul: SUBS8 pay by Razorpay (M, Extra, Opus), SUBS9 share a paper by a sealed link, SUBS10 firm seats (`docs/rows/SUBS1.md`).
2. **Homes in 3D** (`docs/rows/HOUSE.md`, D-UX-412): HOUSE1 to HOUSE5, HOUSE1 and HOUSE4 on Fable.
3. **SEO** (`docs/SEO-PLAN.md`; SEO1, the plan, is done): SEO2 the guide pages (L), SEO3 the pages by business (needs the KVIC and NABARD model PDFs), SEO4 the rest. Then apply for AdSense.
4. **ISCR** in the DSCR engine, for its guide page (S, high, Opus; money-maths-checks, loan-cash-model).

## After the launch, in this order (Rahul, 10-12-2026, D-BIZ-52)

1. **ANALYTICS1, reading what visitors do** (M, high, Opus; D-TECH-37, D-TECH-38). The counting is live since 19-10-2026 (UD1: page opened, a field changed by its id, a part opened, a button tapped, never what is typed, kept 400 days in D1) and `npm run usage` prints the funnels in a terminal; nothing yet reads them for Rahul. Build: a private page for Rahul, refreshed daily from D1, that shows per tool and per step where people stop, which boxes they change back, which closed parts they open, phone against desktop, and the page they came in on; each week the `researcher` agent turns it into ranked findings that become rows here. Never what is typed, no outside analytics, no cookie (the privacy page stays true).
2. **The simulator** (`docs/rows/SIM.md`, its order): SIM14 the instrument, SIM1b the money ladder (Fable), SIM3 the day the cash runs out (Fable), SIM1c how much loan before it stops working, SIM4, SIM15 the checkride, SIM2 the owner's own return, SIM17 the wait, SIM6 his odds, SIM5 the best plan (Fable), SIM16, SIM7, SIM8, SIM9 the lender's view, SIM10 every tool on one kernel, SIM11 (Fable), SIM18 (Fable), SIM19, SIM20, SIM12, SIM13. Small leftovers it carries: the proving ground's eight fixes (SIM21), the examiner's papers for the other tools (SIM22), each convention's source into its data file (SIM23), the DSCR's own tax depreciation (SIM1p).
3. **From the need** (`docs/rows/NEED.md`, D-UX-411): NEED0 to NEED11, NEED0 and NEED1 on Fable.

## Not yet placed by Rahul

The rest, one row each (M unless said; high, Opus):
   - AWARD2: on Rahul's word after the AWARD1 demo, the answer as the stage on the eligibility first, then the DSCR, report and estimate: the answer large from the first fact and moving with each reply, the question a small card under it, "Why we ask" closed, the ways as bars on one scale (`docs/design-reference/award-sites.md`). L, high, Opus.
   - DSCR8f: the report's drawings, lump sum and company rate; the CMA's stresses (`docs/rows/DSCR8.md`).
   - FLOW2 and FLOW1 leftovers (`docs/rows/FLOW2.md`, `docs/rows/FLOW1.md`, "Left for later"); the DSCR's audited-year check reading the books is done (MODE2c).
   - TAX1 leftovers and TAX1c (`docs/rows/TAX1.md`), S each.
   - LAW1 leftovers: unpaid statutory dues; D4 and D5 in the simulation (`docs/rows/LAW1.md`).
   - ELIG4: read the ITR, computation and credit report into eligibility, each figure ticked (L; `docs/rows/ELIG2.md`).
   - ANSWER2b: the paper's chart matches the page; the break point in the engine (`docs/rows/ANSWER2.md`).
   - HOME1's look on the seven tools, one row each (`docs/rows/HOME1.md`, "After HOME1").
   - TIERS leftovers: stock by material, a second term loan, more trades, seasons (L, Extra; `docs/rows/TIERS.md`).
   - CMA4: import, Tandon, drawing power, bank formats (L, Extra; `docs/rows/CMA4.md`; PR #302 paused).
   - New tools (`docs/PLAN.md`, "New modules"): a stock statement, a net worth statement, the loan file list, a bank statement reader, the banker's-eye monthly report, a scheme finder, the renewal pack, the borrower's one-page checklist.
   - The eligibility film, re-planned now the home has no hero film (was FILM5).

## Dropped or already done (no row)

**Done or overtaken, found 13-12-2026** (the list cleaned on Rahul's word: "remove work we have done"): every row marked done or built moved to `docs/archive/TODO-DONE.md`; UX-38's fuller Professional pages were replaced by D-UX-435 (MODE1b); ELIG13's mess answered by ELIG17; UX1c (each tool's first screen and answer) overtaken by FLOW3's walks, REV43c's answer card and the MODE rows; FIND2 part (1) by PROVE1; FIND6's old fault no longer seen.

**Dropped on Rahul's word, 12-12-2026**: SHEET1 (the business sheet as At a glance and the right panel), done as REV47 (#519); FUSE2 (applying FUSE1's "apply now" rows), never opened.

**Done on Rahul's word, 09-12-2026** (ledger UX-36: "consider my review done and finalize all merged rows as done"): CRAFT1, CRAFT2, KIT1, CUT1, ELIG17, ELIG18, MEASURE1, REPORT9, KIT2, all merged. HERO2b (the home moved on, HOME1). PRO2's client list and branding (built in SUBS6; only bank formats remain, inside CMA4). DSCR8f's one tax function (done in LAW1) and the report's pre-sale interest (done in SIM1p). TAX1's projections other income (done). The drawings question (D-POL-52, built in DRAW). HERO3 (PR #303, red since 28-11): close it unless Rahul wants it. The old launch and Monday items in `docs/OWNER.md` (the site is live).

## Rahul's answers, 05-12-2026 (all fifteen questions)

Each is a line in `docs/DECISIONS.md`; the rows that waited on them go ahead.
1. Logs: one year of sign-in and security logs, with the IP address, sealed; the privacy page says so; the terms get an accounts clause (D-BIZ-44). New row **LOGS1**, S.
2. The pension loan: guaranteed pension only; exit age, tenure and rate asked; room after tax, EMIs and the take-home (40% below ₹15 lakh a year, ₹50,000 a month above, or his own) (D-POL-55). Built in ELIG9 (06-12-2026); one pensioner, the take-home on the gross pension, one EMI or a step up when a running loan ends: Rahul to overrule if not. No RBI rule on the exit age found: lenders set it (two banks' published pages say 78), so it is asked.
3. Drawings come out in every tool (D-POL-56): DRAW2 done (05-12-2026), and the CMA and projections in DRAW3 (06-12-2026): every borrower's drawings or dividend come out (D-POL-59, Rahul to confirm).
4. Interest cover after depreciation; prices and costs both flat, 5% cost rise as a stress (D-POL-57): CONV2 goes ahead.
5. Moving up a report level costs the difference, within 30 days (D-BIZ-45): with SUBS8.
6. The simulator: the answer free, the depth paid (D-BIZ-46).
7. AI may read draft answers from his words and a home plan; one tap confirms a year (D-UX-417): NEED11, HOUSE4 go ahead.
8. "Ask your business" runs the engine (D-UX-418): SIM19 goes ahead.
9. Question ceilings: start 8, expand 10, modernise 6, buy 10, franchise or new site 8, add a line 8 (D-UX-419).
10. Credit reports masked and never stored; uploads only, a yes each (D-BIZ-47).
11. Sole proprietor first; SUBS8 with test keys now; free Cloudflare caps until met (D-BIZ-48).
12. Reading and drafting on, under a monthly cap (D-TECH-136).
13. Rahul arranges a CA's hour on the 12 points; no testers or golden case for now.
14. The tax, company-law and RBI sites already open from here; KVIC's and NABARD's do not answer, so Rahul sends those model reports.
15. No employer bank: rule 20 lifted; banks' public CMA formats allowed; Vastu as an off-by-default switch; AdSense after the guide pages; no trademark for now (D-BIZ-49).

## Rahul's to-dos

- **The eligibility's Professional sheet** (ELIG17's one page, kept on your word of 08-12-2026: "we will take a call on it later"): keep it as Professional, change it, or drop it. Until you say, it stays as it is (D-UX-429).

- Create an Anthropic API key with a spend limit (about ₹2,000 a month) and add it in Cloudflare as the Worker `finance-tools-api`'s secret `ANTHROPIC_API_KEY`.
- Book a CA's hour on the 12 points (`docs/CONVENTIONS.md`).
- Send the KVIC and NABARD model project report PDFs (SEO3).
- Razorpay account on your name as sole proprietor, when ready to charge (SUBS8 goes live).
- Apply for AdSense once the guide pages are live (SEO2).

## Settled by recommendation (Rahul accepted these on 05-12-2026: "for others I accept your reasonable recommendations")

Each stands until Rahul says otherwise; the row that meets one states it on the page.
- Eligibility: keep "that 10%" as a stated assumption; rent counted to its end; a lump sum may leave the EMI below the interest, said on the page; keep the refusal when room is below nil before the EMI; keep the tenures and note readings as planning levels.
- Conventions: pre-sale costs as a stated assumption; preliminary expenses spread over five years, said; no extra 20% depreciation, said; profit without GST; creditors on materials only; interest before use at 10% for buildings; a revaluation reserve asked under More options and left out of net worth; presumptive tax not modelled, said.
- Odd answers are flagged, never refused (rule 16): the 40-year holiday, a limit twice the sales, holiday interest left uncovered.
- Order: NEED after SIM4; the six needs of NEED0; PROVE1 (with PROVE5), PROVE2, PROVE4 in order; the SEO plan's five tradeoffs as recommended; the 23 guide pages before the model reports.
- Smaller choices: Turnstile on only when the cap is met; the CMA's 5% own share; materials per unit under More options; collateral at market value; one Change per group; the fix limits stay stated placeholders; amber for a changed box; the tools' first-screen headline brought down to match the home; Basic keeps its worse cases; seasons from a dated trade file; trading under PMEGP when borrowers ask; the DSCR statement shows no confidence figure; the company's change of hands said, not asked; the holiday year kept in the average; "The write-up" keeps its name.
