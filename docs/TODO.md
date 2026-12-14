# What is left to do: the one master list

Rahul, 05-12-2026: "Let's operate from the .md master list of things left to do." Every row still to build and every question only Rahul can answer are here, and only here. A session builds the top open row, ticks it off here in the same PR, and adds any new row it finds. Rahul starts every row himself (D-TECH-138): the session before gives him its start prompt, filled in from `docs/LANES.md` ("The start prompt Rahul pastes"), with the model and effort on its line. The row names its plan file and skills.

How a row runs (KEEP1, 05-12-2026): `npm run preflight -- <files>` before the first edit (what else to change, which tests, the traps); the tests it names while coding; one `npm run ship -- "<message>"` at the end. CI runs every test, the build and the smoke check (D-TECH-141); the look is Rahul's, by eye.

## Next, in this order


Every row below was written before Rahul's last word on the two ways (D-UX-435, 09-12-2026): Simple and Professional are one walk with one layout; Simple asks only what sets the case and assumes the rest, each with its reason; Professional shows each step's assumptions, marked Assumed, to change. Where a row, a demo or a plan reads otherwise, D-UX-435 wins, and no row undoes MODE1b, MODE2c, MODE3c or the CMA's walk. Rows done before 13-12-2026 are in `docs/archive/TODO-DONE.md`.

| Row | What Rahul gets | Size, effort, model | Plan file; skills |
|---|---|---|---|
| UXR1b (carried from UXR1, 13-12-2026) | One question pattern on every tool: the eligibility's tap-tiles and the radios with Continue of the others made one (D19's other half); the DSCR's step list fixed from the first screen, never swapping its steps once the year is answered (D20: the walk before that answer is the plan's, which the examples also use, so the bar's walk is split from the example's) | M, high, Opus | `docs/rows/UXR1.md` "UXR1, at its end", D19, D20; smooth-flow, walk-and-space |
| UXR2b (carried from UXR2, 13-12-2026) | Money written one way (ledger UX-51 C13): in a headline or a sentence, lakh or crore from the engine's one formatter (₹65.63 lakh); full rupees (₹65,63,141) only in tables, on every tool and in the PDF, Word and Excel copies. The DSCR's answer sentences use `rs()` (full rupees) beside `money()` (lakh) in its hero line (`site/src/dscr/model.ts` about 1407 and 1472 to 1476: the headroom, "Profit can fall by", the depreciation fall, the largest loan); the report's and the engine's needs lines too (`engine/report.ts`, `engine/odd.ts`). About 18 tests hold the full-rupee figures, and the document tests check that each printed figure is one the page showed: change the page and the documents together, and the tests' quoted figures with them (never the figures themselves) | S, high, Opus | `docs/rows/UXR1.md` UXR2, at its end; money-maths-checks, lender-documents, no-slop |
| ~~SLOP2~~ done (13-12-2026) | The projections page without its two slop marks (ledger UX-50, `KNOWN` in `scripts/slop.mjs`): the ten assumption rows that each end "until you change it" say it once above the list (`site/src/fields.tsx` SHARED.ownRule); the 131-word repayment assumption (`engine/data/projections.json` "shown") split or made a list; take both off `KNOWN`. Then read the tools' leads and headings once against skill `no-slop` | S, medium, sonnet | none; no-slop, show-dont-tell |
| EDGE2 (from EDGE1) | Catch it early and read it right (ledger UX-49.2, UX-49.3): an answer that alone makes the case impossible or absurd (an area too small for its floors, zero or negative, a rate of 300%, a tenure of 0 or 99 years, sales of ₹1, a plot narrower than a stair, a figure past ₹10¹³) said at its box as it is typed, kindly, with the likely slip; never clamped or defaulted (rule 14); every box reads lakh and crore words, commas, decimals in counts and pasted text, or says what it needs; `npm run edge` extended to check the box says it | L, high, Opus | this row; smooth-flow, walk-and-space, money-maths-checks, playwright-best-practices |
| ~~EDGE1~~ done (Rahul, 13-12-2026: first) | Errors and extreme cases, every tool (ledger UX-49): no dead ends (an engine's stop said in plain words where the figure goes, with a button that opens the answer to change; never "Working it out" once the working has loaded; steps that wait on the result say why); caught early at the field; never NaN or ₹Infinity; an extreme-case walk for each tool in CI. If over L plus a quarter: 1 and 4 for every tool, 2 and 3 as EDGE2 | L, high, Opus | this row; take-a-review, smooth-flow, show-dont-tell, walk-and-space, money-maths-checks, playwright-best-practices |
| RZP1 (Rahul, 13-12-2026: first) | Razorpay switched on. The site's side of the account review is done (`/pricing/`, `/delivery/`, Refunds and cancellation in every footer, D-BIZ-53). Left: Rahul's full address and phone on Contact (`site.ts` `POSTAL_ADDRESS`, `PHONE`); once the account is approved, the test keys as Worker secrets and one test payment on a preview, then GST and the CA before the live keys (no GST charged until the registration, GST1, D-BIZ-54: turn `gst.charged` on in `engine/data/price.json` once registered) | S, high, Opus | `docs/rows/RAZORPAY.md`; money-maths-checks, lender-documents |
| SUBS8 (Rahul, 13-12-2026: right after RZP1) | The yearly plans bought by Razorpay, as `docs/rows/SUBS1.md` says | M, Extra, Opus | `docs/rows/SUBS1.md`; money-maths-checks |
| FIND3 | Stop asking the wrong thing. (1) A business that loses on every sale (costs that move with sales above the sales) gets the verdict in plain words, not a refusal at the field (F5fa2); PROVE3, the eligibility's side, done in ELIG9. (2) The projections ask only what the years ahead use: no term-loan rate of an interest-free loan, no cash-credit rate before any limit is projected (Fdb34, Fa87f, F2a97; all four still show on 13-12-2026, `npm run find -- again <id>`) | M, high, Opus | `docs/FINDINGS.md`; money-maths-checks, loan-cash-model |
| ~~SIM0b~~ done (13-12-2026) | `npm run walk` for the DSCR, estimate, CMA, projections and eligibility: 39 cases, one class found and fixed (the projections rail’s "₹-"); for Rahul, the DSCR rail colours negative ratios green (`docs/rows/SIM.md` SIM0) | S, high, Opus | `docs/rows/SIM.md` SIM0 |
| SIM1a | The Moradabad case flown month by month; a failing project told once, with its cause | L, Extra, Opus (Rahul, 13-12-2026: no Fable) | `docs/rows/SIM.md`; brief-first, money-maths-checks, loan-cash-model |
| READ | ChatGPT's next reading through the three gates, whenever Rahul brings one | S, high, Opus | `docs/READER.md`; money-maths-checks |
| ELIG15c | The eligibility: lease rental discounting as Rahul works it (D-POL-69: net rent discounted at the loan rate, less a margin; market value less a margin; the lower; the net monthly rent after TDS, property tax and statutory dues covers the EMI or the loan falls in proportion; tenure cut by advance rent; no maintenance taken off, no bullets) and the tax on each income spread from the total taxable income and total tax (D-POL-70). The upkeep asked today for a lease (`site/src/eligibility/words.ts`, `upkeep`) gives way to the margin | M, Extra, Opus | `engine/eligibility.ts`, `engine/eligibility-check.ts`, `engine/data/eligibility.json`, D-POL-69, D-POL-70, D-UX-435; money-maths-checks, loan-cash-model |
| ELIG20 | The eligibility’s Professional as every tool’s (D-UX-440, D-UX-435): the separate one-page sheet (ELIG17, `site/src/eligibility/Sheet.tsx`) goes; Professional walks the same steps as Simple, each step showing its assumptions marked Assumed, to change, Yours with Put it back | M, high, Opus | D-UX-435, D-UX-440; walk-and-space, smooth-flow |
| DENS1 (Rahul, 13-12-2026: reconfirm first) | Desktop density for the boxes every tool shares (EL-17 point 10). First reconfirm the need on today’s pages (the last 20 to 30 merges: KIT2, UX-36, TWIN-AG, FLOW3 and others may have done it); if still needed, show Rahul before and after pictures at 1440 px of the DSCR, report, estimate, CMA and projections, and build only on his word. Proposed: from 1024 px a box about 40 px tall, 16 px figures, as wide as what it holds; 44 px on a phone as now | S to M, high, Opus | `site/src/fields.tsx`, `site/src/AmountField.tsx`, `docs/DESIGN.md`; show-dont-tell, walk-and-space |
| DSCR8g (from DSCR8f, 13-12-2026) | The CMA's stresses and break points (PBDIT fall, tax rate, depreciation, from `dscrLowest`), on the page and the paper; the report annex's framework line | M, high, Opus | `docs/rows/DSCR8.md` "DSCR8g"; money-maths-checks, loan-cash-model |
| TAX1d | The losses typed on the report and the DSCR are set off from the first year of sales; the years between the last return and then are not modelled (kinder than the law): ask them as carried into that year, or model the years between | S, high, Opus | `docs/rows/TAX1.md` (For Rahul 4); money-maths-checks |
| ~~TAX1~~ done (13-12-2026) | TAX1's leftovers (an expansion's losses on the report; the return's losses in the CMA's years ahead), then TAX1c (ICAI's Mr. F as the outside example; rent or interest inside the profit kept from a business loss); for Rahul, `docs/rows/TAX1.md` | S each, high, Opus | `docs/rows/TAX1.md`; money-maths-checks |
| ~~LAW1~~ done (LAW1c, 13-12-2026) | LAW1's leftovers: unpaid statutory dues; D4 and D5 in the simulation | M, high, Opus | `docs/rows/LAW1.md` "Done in LAW1c" |
| TIERS (Rahul, 13-12-2026: today) | TIERS' leftovers: stock by material, a second term loan, more trades, seasons | L, Extra, Opus | `docs/rows/TIERS.md`; money-maths-checks, loan-cash-model |
| AWARD2 (Rahul, 13-12-2026: today) | The answer as the stage, the eligibility first, then the DSCR, report and estimate: the answer large from the first fact and moving with each reply, the question a small card under it, "Why we ask" closed, the ways as bars on one scale. Checked 13-12-2026: only the AWARD1 demo exists; every tool still shows the answer at the end. Within D-UX-435: one walk, one layout in both ways | L, high, Opus | `docs/design-reference/award-sites.md`; brief-first, show-dont-tell, smooth-flow, walk-and-space |
| ~~ANSWER2b~~ done (14-12-2026) | The paper's chart matches the page's columns (the papers still draw bars across, `site/src/doc/chart.ts`); the answer's break point worked in the engine for the whole answer, not the lowest year only (`engine/lender.ts` `breakPoints`) | M, high, Opus | `docs/rows/ANSWER2.md`; lender-documents, money-maths-checks, show-dont-tell |
| ANSWER2c (from ANSWER2b, 14-12-2026) | A true minus sign in the ratio labels, the case card and the statement; Professional on a phone, the gap of about 220 px under the form and the gap under "Scenarios"; Professional on a desk, the tests under the pane's fold; print and "a fix used and taken back" walked by eye | S, high, Opus | `docs/rows/ANSWER2.md` Left 1; show-dont-tell, smooth-flow |
| FLOW1b (Rahul, 13-12-2026: today) | FLOW1's and FLOW2's leftovers: the journeys run in CI; the eligibility, schedule and projections join the flow mark and the journeys; test the CMA's books-without-audit edge (`cma/choices.ts` `fitted`, looks done). Done already: one frame for every tool (`site/src/worked/ModuleShell.tsx`), the DSCR's audited-year check (MODE2c) | M, high, Opus | `docs/rows/FLOW1.md`, `docs/rows/FLOW2.md` "Left for later"; smooth-flow |


## Then, before the launch, in this order (Rahul, 10-12-2026, D-BIZ-52)

The rows above first, then:

1. **The paid tier**, each started by Rahul: SUBS8 (moved to the top on 13-12-2026), SUBS9 share a paper by a sealed link, SUBS10 firm seats (`docs/rows/SUBS1.md`).
2. **Homes in 3D** (`docs/rows/HOUSE.md`, D-UX-412): HOUSE1 to HOUSE5, HOUSE1 and HOUSE4 on Fable.
3. **SEO** (`docs/SEO-PLAN.md`; SEO1, the plan, is done): SEO2 the guide pages (L), SEO3 the pages by business (needs the KVIC and NABARD model PDFs), SEO4 the rest. Then apply for AdSense.
4. **ISCR** in the DSCR engine, for its guide page (S, high, Opus; money-maths-checks, loan-cash-model).

## After the launch, in this order (Rahul, 10-12-2026, D-BIZ-52)

1. **ANALYTICS1, reading what visitors do** (M, high, Opus; D-TECH-37, D-TECH-38). The counting is live since 19-10-2026 (UD1: page opened, a field changed by its id, a part opened, a button tapped, never what is typed, kept 400 days in D1) and `npm run usage` prints the funnels in a terminal; nothing yet reads them for Rahul. Build: a private page for Rahul, refreshed daily from D1, that shows per tool and per step where people stop, which boxes they change back, which closed parts they open, phone against desktop, and the page they came in on; each week the `researcher` agent turns it into ranked findings that become rows here. Never what is typed, no outside analytics, no cookie (the privacy page stays true).
2. **The simulator** (`docs/rows/SIM.md`, its order): SIM14 the instrument, SIM1b the money ladder (Fable), SIM3 the day the cash runs out (Fable), SIM1c how much loan before it stops working, SIM4, SIM15 the checkride, SIM2 the owner's own return, SIM17 the wait, SIM6 his odds, SIM5 the best plan (Fable), SIM16, SIM7, SIM8, SIM9 the lender's view, SIM10 every tool on one kernel, SIM11 (Fable), SIM18 (Fable), SIM19, SIM20, SIM12, SIM13. Small leftovers it carries: the proving ground's eight fixes (SIM21), the examiner's papers for the other tools (SIM22), each convention's source into its data file (SIM23), the DSCR's own tax depreciation (SIM1p).
3. **From the need** (`docs/rows/NEED.md`, D-UX-411): NEED0 to NEED11, NEED0 and NEED1 on Fable.

## Not yet placed by Rahul

The rest, one row each (M unless said; high, Opus):
   - CONV5: D-POL-57's other half, carried from CONV2: the report and the projections hold prices and costs flat in today's rupees, a 5% yearly cost rise at flat prices shown as a stress (CONVENTIONS row 37, Q6); moves worked figures (M, high, Opus; money-maths-checks, loan-cash-model).
   - (Rahul, 13-12-2026: later) ELIG4: read the ITR, computation and credit report into eligibility, each figure ticked (L; `docs/rows/ELIG2.md`).
   - (Rahul, 13-12-2026: later) CMA4: import, Tandon, drawing power, bank formats (L, Extra; `docs/rows/CMA4.md`; PR #302 closed 13-12-2026, too far behind main to merge: start fresh from main and lift its Tandon, drawing-power, completeness-meter and Excel-import code from the kept branch `cma4`).
   - (Rahul, 13-12-2026: later) New tools (`docs/PLAN.md`, "New modules"): a stock statement, a net worth statement, the loan file list, a bank statement reader, the banker's-eye monthly report, a scheme finder, the renewal pack, the borrower's one-page checklist.

## Dropped or already done (no row)

**Dropped on Rahul's word, 13-12-2026:** the eligibility film (was FILM5): "The eligibility film is dead". HOME1's look on the seven tools: overtaken by HOME1 itself, UX-36, REV43e and TWIN-AG (checked 13-12-2026).

**Done or overtaken, found 13-12-2026** (the list cleaned on Rahul's word: "remove work we have done"): every row marked done or built moved to `docs/archive/TODO-DONE.md`; UX-38's fuller Professional pages were replaced by D-UX-435 (MODE1b); ELIG13's mess answered by ELIG17; UX1c (each tool's first screen and answer) overtaken by FLOW3's walks, REV43c's answer card and the MODE rows; FIND2 part (1) by PROVE1; FIND6's old fault no longer seen.

**Dropped on Rahul's word, 12-12-2026**: SHEET1 (the business sheet as At a glance and the right panel), done as REV47 (#519), its PR #501 closed 13-12-2026; FUSE2 (applying FUSE1's "apply now" rows), never opened.

**Done on Rahul's word, 09-12-2026** (ledger UX-36: "consider my review done and finalize all merged rows as done"): CRAFT1, CRAFT2, KIT1, CUT1, ELIG17, ELIG18, MEASURE1, REPORT9, KIT2, all merged. HERO2b (the home moved on, HOME1). PRO2's client list and branding (built in SUBS6; only bank formats remain, inside CMA4). DSCR8f's one tax function (done in LAW1) and the report's pre-sale interest (done in SIM1p). TAX1's projections other income (done). The drawings question (D-POL-52, built in DRAW). HERO3 (PR #303 closed on Rahul's word, 13-12-2026: the look has moved on, and a hero film, if ever, starts from scratch). The MSME bookkeeping study (PR #405 closed on Rahul's word, 13-12-2026: done elsewhere). The old launch and Monday items in `docs/OWNER.md` (the site is live).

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
