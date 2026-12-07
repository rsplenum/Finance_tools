# What is left to do: the one master list

Rahul, 05-12-2026: "Let's operate from the .md master list of things left to do." Every row still to build and every question only Rahul can answer are here, and only here. A session builds the top open row, ticks it off here in the same PR, and adds any new row it finds. Rahul starts every row himself (D-TECH-138): the session before gives him its start prompt, filled in from `docs/LANES.md` ("The start prompt Rahul pastes"), with the model and effort on its line. The row names its plan file and skills.

How a row runs (KEEP1, 05-12-2026): `npm run preflight -- <files>` before the first edit (what else to change, which tests, which pages, the traps); the tests it names while coding; one `npm run ship -- "<message>"` at the end. CI checks the site and keeps every page that passed, so a fix re-checks only what failed.

## Next, in this order

| Row | What Rahul gets | Size, effort, model | Plan file; skills |
|---|---|---|---|
| ELIG10 (done) | Eligibility by income streams (UX-20.16 to 18): date of birth, name, what the applicant does, then every income stream they have (salary, bonus, variable pay, pension, business or 44AD net profit with depreciation, rent, a partner's remuneration, interest and exempt profit, a director's salary and dividend, profession, commission, brokerage, interest earned less interest paid), each with the age it lasts to and two ticks, verifiable and continuous; only those ticked both count | L, high, Opus | `docs/REVIEW-LEDGER.md` UX-20; money-maths-checks, loan-cash-model, smooth-flow |
| SCHED2 (done) | The tiered schedule your way (UX-20.13, 14): set any tier by a slider up to its surplus even after it is worked out; four presets (the largest loan, the lowest first-tier EMI, the least interest for a loan, the largest loan the surplus carries at a rate) with the loan amount optional; the page no longer flickers | M, high, Opus | same; money-maths-checks, smooth-flow |
| HOME3 (done, this PR; with UX-21, the tiers' notes) | The home calm (UX-20.2, 3, 15): no links in the hero and bottom sentences, no dimming; the logo's "ganit" still and अर्थ the width of "Artha", no flicker; a living background inspired by antigravity.google, our own, on the home page only (Rahul, 06-12-2026, UX-20.15) | S to M, high, Opus | same; film-craft |
| CASES1 (done, this PR) | ChatGPT's cases plugged in (UX-20.19, UX-22.11): `cases/PROMPT.md` for ChatGPT, written from the engine's own types (`npm run cases -- prompt`); drop a `.json` of cases under `cases/in/` on any branch and the `cases` Action writes `cases/out/<file>.md` back: each case's verdict, its figures beside the engine's, what the tool says, a field the engine does not know caught; `npm run cases` does the same here | M, high, Opus | `engine/cases/`, `tests/cases/`; money-maths-checks |
| ELIG11 (done, this PR) | The eligibility your way (UX-22, Rahul's pages 4 and 5, demos at https://claude.ai/artifact/DjpwjWVt6TcQDx59qCuPrx; Rahul picked B on a phone and C on a desktop): the answers given ride as chips above the question card on a phone and beside it, over the answer, on a desktop, a tap reopening that question in the card's place; once all are in, the questions give way to the answers, the first six as chips over the verdict on a phone (a tap opens a sheet, the answer behind follows) and the whole list on the left of the verdict on a desktop, each changed in place. Every income a year (profits, a partner's remuneration, professional receipts, interest, dividends, agriculture and the rest) asks the latest year, then the two before it if the borrower has them, and the borrower picks the latest year, two years' average or three (UX-22.7, D-POL-60), worked twice | L, high, Opus | `docs/REVIEW-LEDGER.md` UX-22; smooth-flow, show-dont-tell, loan-cash-model |
| ELIG12 (done, this PR) | The rest of UX-22: lump sums along the way for every way of repaying in the eligibility (UX-22.9: step-up, step-down, balloon, equal principal, the retirement payment, ends with the income and interest only, as on the schedule), each way planned with its sums from the first instalment and worked again in `engine/eligibility-check.ts` (closed forms, a rupee walk); a sum at retirement sits inside the benefits with the share (errs low). The schedule's UX-21 carried over (UX-22.10): the loan wanted, when it fits, in the tiers with the schedule's two presets (the lowest first EMI, the least interest; each tier's EMI drawn against its room, the interest against one EMI in large type), on the page and the paper; the answer's way against one EMI as two pairs of bars in large type (the strip, the chips and the change in place came with ELIG11) | M to L, high, Opus | `docs/REVIEW-LEDGER.md` UX-22.9, 22.10; loan-cash-model, money-maths-checks, smooth-flow |
| MODE1 (done, this PR) | Simple and Professional one screen (UX-20.4, 4b, 6): both ways walk the same questions on the DSCR, the project report, the estimate and the CMA; in Professional each question carries the extra fields in a marigold panel (`site/src/worked/ProFields.tsx`), filled with the tool's assumptions from what is typed, each to leave or change; the pill turns in place on a question and sits in one place on every screen (`ModeRow`); a field changed in Professional stays when you go back to Simple; every tool keeps its answers on the device until cleared, and the pages and the privacy page say so (D-UX-420) | L, high, Fable | same; smooth-flow, brief-first |
| MODE3 | Simple and Professional truly one screen, on the project report first (UX-23, Rahul 07-12-2026: "I don't think we achieved our vision"; MODE1 left the old Professional form behind a link and showed notes, not fields). Start from the result, not from MODE1's panel (rule 2): one way in (no two cards); one list of questions for both ways, and every box of today's Professional form given the question it belongs to; in Professional the question's extra boxes show as real boxes under its own box and above Next, in the marigold accent, each filled with the engine's assumed value from what is typed so far, typed over in place; a question with no extra box shows nothing (never "No extra fields"); the pill never moves the reader and is one size in one place; one count of questions left for both ways; what is typed in Professional stays in Simple; then the old form, "All fields on one page" and the door's second card are deleted, and the site check holds: no second form, every Professional box reached from a question, the pill's place and size the same on every screen. Show Rahul the report on a preview at 390 and 1440 px before the docs. The shared question screen is built so MODE4 only hands in each tool's boxes | L, high, the model MODE1 ran on | `docs/REVIEW-LEDGER.md` UX-23; `site/src/worked/Ask.tsx`, `ProFields.tsx`, `site/src/report/`; smooth-flow, brief-first, show-dont-tell |
| MODE4 | The same on the DSCR, the estimate and the CMA (UX-23): each tool's Professional boxes handed to MODE3's question screen, its old form and link deleted; the estimate's assumptions from the first answer, not after all six | L, high, the model MODE1 ran on | same |
| MODE2 | After MODE4. What MODE1 left (UX-20.4, 4b, 6): the pill on the eligibility, the schedule and the projections; "Carry on or Start fresh" on every tool now kept on the device (the estimate, the CMA, the eligibility, the schedule, the projections open straight on the kept answers today); a field changed in Professional marked "Yours" across visits, with "Put it back"; every Professional field changed where it shows (the report's fields with no box, the estimate's and the CMA's assumptions open the all-fields page today); the estimate's assumptions from the first answer (the engine gives none before all six) | L, high, Opus | same; `site/src/worked/ProFields.tsx`; smooth-flow, brief-first |
| KIT1 | One design language (UX-20.7 to 9): one inline edit, one pop-up, one number style for every tool; no link from an answer takes you away; "Load a worked example" a button whose list opens in view, the side panel still | L, high, Opus | same; show-dont-tell, smooth-flow |
| REPORT9 | The project report asks in order (UX-20.5, 11, 12): no small drawing on the right; the drawings asked after what the business does; a trader is not asked for plant and machinery | M, high, Opus | same; smooth-flow |
| EST9 | The construction estimate for a factory (UX-20.1) | L, high, Fable | same; brief-first |
| LOGS1 | A year of sign-in and security logs with the IP, sealed; privacy page and terms say so (D-BIZ-44) | S, high, Opus | `docs/rows/SUBS1.md` SUBS7, D-BIZ-44 |
| CAST2 | The DSCR and CMA papers add up as printed; the report's sentences read the cast | S to M, high, Opus | `docs/rows/SIM.md` CAST's "Built" and row CAST2; money-maths-checks |
| CONV1 | A subsidy lowers the cost that tax depreciates (report and DSCR); and tax above ₹1 crore: the surcharge, or plain words that it is left out (was CONV4; same files, D-TECH-138) | M, high, Opus | `docs/CONVENTIONS.md` "The fix rows", CONV1 and CONV4; money-maths-checks, loan-cash-model |
| CONV3 | The working-capital limit and its interest grow with the business | M, high, Opus | same |
| CONV2 | One definition of each ratio in the report and the CMA; interest cover after depreciation (D-POL-57) | M, high, Opus | same |
| PROVE1 | A tax holiday that ends before the first sale: a plain reason on its field and two cures; and one line on odd answers (a 40-year holiday, a limit twice the sales): flagged, never refused (was PROVE5; same files, D-TECH-138) | M, high, Opus | `docs/rows/SIM.md` SIM21 points 1 and 5, `docs/PROVE.md`; money-maths-checks, loan-cash-model |
| PROVE2 | "Two computations disagree" at 36% and 360 months, and on huge loans | M, high, Opus | same |
| PROVE4 | Speed: the DSCR's largest loan (14 s at worst) and the report's (4 to 5 s) | M, high, Opus | same |
| FIND2 | The part first year, in two parts. (1) An instalment before the first sale: the report projects that year (no sales, the instalment from the promoters' money) instead of asking for its figures; 576 of 20,000 ordinary businesses turned away (F4b64, `npm run find -- again F4b64`). (2) A part first year's DSCR sets no suggestion (D-POL-58): the report doubled a sales target to mend the DSCR of 6 months of sales (Fbde0); the suggestion comes from the first full year, and the cure that fits (the holiday, the start) is offered | L, high, Opus | `docs/FINDINGS.md`, D-POL-47, D-POL-30, D-POL-49, D-POL-58; money-maths-checks, loan-cash-model |
| FIND3 | Stop asking the wrong thing. (1) A business that loses on every sale (costs that move with sales above the sales) gets the verdict in plain words, not a refusal at the field (F5fa2); PROVE3, the eligibility's side, done in ELIG9. (2) The projections ask only what the years ahead use: no term-loan rate of an interest-free loan, no cash-credit rate before any limit is projected (Fdb34, Fa87f, F2a97) | M, high, Opus | `docs/FINDINGS.md`; money-maths-checks, loan-cash-model |
| FIND6 | The DSCR at 1440 px: Back from changing an answer lands with Simple \| Professional under the top bar (Fed8a, `npm run journeys -- dscr pro 1440 seed=10`) | S, medium, Opus | `docs/FINDINGS.md`; smooth-flow |
| SIM0b | `npm run walk` for the DSCR, estimate, CMA, projections and eligibility | S, high, Opus | `docs/rows/SIM.md` SIM0 |
| SIM1a | The Moradabad case flown month by month; a failing project told once, with its cause | L, high, Fable | `docs/rows/SIM.md`; brief-first, money-maths-checks, loan-cash-model |
| READ | ChatGPT's next reading through the three gates, whenever Rahul brings one | S, high, Opus | `docs/READER.md`; money-maths-checks |

## Then, in this order

1. **The simulator** (`docs/rows/SIM.md`, its order): SIM14 the instrument, SIM1b the money ladder (Fable), SIM3 the day the cash runs out (Fable), SIM1c how much loan before it stops working, SIM4, SIM15 the checkride, SIM2 the owner's own return, SIM17 the wait, SIM6 his odds, SIM5 the best plan (Fable), SIM16, SIM7, SIM8, SIM9 the lender's view, SIM10 every tool on one kernel, SIM11 (Fable), SIM18 (Fable), SIM19, SIM20, SIM12, SIM13. Small leftovers it carries: the proving ground's eight fixes (SIM21), the examiner's papers for the other tools (SIM22), each convention's source into its data file (SIM23), the DSCR's own tax depreciation (SIM1p).
2. **The paid tier**, each started by Rahul: SUBS8 pay by Razorpay (M, Extra, Opus), SUBS9 share a paper by a sealed link, SUBS10 firm seats (`docs/rows/SUBS1.md`).
3. **From the need** (`docs/rows/NEED.md`, D-UX-411): NEED0 to NEED11, NEED0 and NEED1 on Fable.
4. **Homes in 3D** (`docs/rows/HOUSE.md`, D-UX-412): HOUSE1 to HOUSE5, HOUSE1 and HOUSE4 on Fable.
5. **The rest**, one row each (M unless said; high, Opus):
   - DSCR8f: the report's drawings, lump sum and company rate; the CMA's stresses (`docs/rows/DSCR8.md`).
   - FLOW2 and FLOW1 leftovers (`docs/rows/FLOW2.md`, `docs/rows/FLOW1.md`, "Left for later").
   - TAX1 leftovers and TAX1c (`docs/rows/TAX1.md`), S each.
   - LAW1 leftovers: unpaid statutory dues; D4 and D5 in the simulation (`docs/rows/LAW1.md`).
   - ELIG4: read the ITR, computation and credit report into eligibility, each figure ticked (L; `docs/rows/ELIG2.md`).
   - UX1c: each tool's first screen and answer, the estimate first (L in parts; `docs/rows/UX1.md`).
   - ANSWER2b: the paper's chart matches the page; the break point in the engine (`docs/rows/ANSWER2.md`).
   - HOME1's look on the seven tools, one row each (`docs/rows/HOME1.md`, "After HOME1").
   - TIERS leftovers: stock by material, a second term loan, more trades, seasons (L, Extra; `docs/rows/TIERS.md`).
   - CMA4: import, Tandon, drawing power, bank formats (L, Extra; `docs/rows/CMA4.md`; PR #302 paused).
   - SEO2 the guide pages (L), then SEO3 (needs the model PDFs) and SEO4 (`docs/SEO-PLAN.md`); ISCR in the DSCR engine for its guide page (S).
   - New tools (`docs/PLAN.md`, "New modules"): a stock statement, a net worth statement, the loan file list, a bank statement reader, the banker's-eye monthly report, a scheme finder, the renewal pack, the borrower's one-page checklist.
   - The eligibility film, re-planned now the home has no hero film (was FILM5).

## Dropped or already done (no row)

HERO2b (the home moved on, HOME1). PRO2's client list and branding (built in SUBS6; only bank formats remain, inside CMA4). DSCR8f's one tax function (done in LAW1) and the report's pre-sale interest (done in SIM1p). TAX1's projections other income (done). The drawings question (D-POL-52, built in DRAW). HERO3 (PR #303, red since 28-11): close it unless Rahul wants it. The old launch and Monday items in `docs/OWNER.md` (the site is live).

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
