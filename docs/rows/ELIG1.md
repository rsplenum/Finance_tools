# ELIG1: loan eligibility from income (D-BIZ-32)

Rahul, 26-11-2026: "loan eligibility (based on income alone but all types of income)".

**The deliverable:** a page that says the largest loan a borrower's income carries, and what income the loan they want would need, with a paper like the DSCR's. Built bold, walked at 390 and 1440 px.

**Kinds of income (Rahul's "all types"; settle at the brief, the list is examples):** salary (with its allowances and variable pay), business or profession by the return (profit with depreciation added back), rent, pension, farm income, interest and dividends, a co-borrower's income, other (incentives, overtime, income from abroad).

**The levels, in a dated file under `engine/data/` (rule 13):** the share of income that may go to EMIs, how much of each kind of income a lender counts, the longest tenure by age at the loan's end; each with its source and date, lender values unverified. Never from Rahul's employer bank (rules 19, 20; D-BIZ-02).

**Ask at the brief:** which loans (home, vehicle, personal, business: one page or a choice); whether running EMIs are asked (they cut what income carries; "income alone" likely means no cap from the property's value); the default path's questions (rule 17).

**Rules:** the engine works out the loan (rule 12); outside worked examples with a second computation (rule 15); a missing fact never defaulted (rule 14).

**Film:** FILM5 once the page is built (D-UX-390).

## Built (ELIG1 session, 26-11-2026)

**The page:** `/eligibility/` (`site/src/eligibility/`, `site/src/pages/eligibility.astro`): opens empty; the answer (the largest loan, its EMI, how the income splits) shows from the first income and is marked provisional while a fact is missing. PDF, Excel and Word paper (`site/src/eligibility/document.ts`).

**The engine:** `engine/eligibility.ts`, worked again by `engine/eligibility-check.ts` (largest loan and wanted loan withheld if the two disagree); levels in `engine/data/eligibility.json` (dated 26-11-2026, planning levels, unverified, never from Rahul's employer bank). Tests: `tests/eligibility.test.ts` (public EMI example; case E1, model-worked fictional, second computation in Python; a 400-case sweep; the paper holds only engine figures).

**Assumed, not asked (Rahul to confirm or overrule):**
- One page with a choice of loan: home, loan against property, vehicle, personal (longest 30, 15, 7, 5 years).
- Running EMIs are asked; blank keeps the answer provisional (never taken as 0).
- Default path, 8 fields: loan, income kind and amount, running EMIs, age, rate, tenure (blank = longest), the loan wanted (optional). Each further income adds a line.
- ~~FOIR by income counted, shares counted, exit ages 60, 65, 70~~: replaced on 27-11-2026 by Rahul's norms (below, and "Built: Rahul's norms and repayment ways").
- The largest loan is rounded down to ₹1,000; EMIs rounded up to the rupee. No cap from the property's value ("income alone").

**Decision lines for the roll-up:**
- ELIG1 (product shape): one eligibility page for four loans, income alone, running EMIs asked; levels are planning levels in `engine/data/eligibility.json`, unverified.

**Left:**
- Flip "Loan eligibility" to live in `site/src/site.ts` TOOLS and on the home once HOME3's PR has merged (a one-line change).
- Rahul to confirm case E1's figures (model-worked until then) and the levels.
- FILM5: the page's film.

## Review at the row's effort (27-11-2026)

**Why it was a draft:** it waited on HOME3's PR for the flip to Ready (done in 834b3b9 once HOME3 merged); then main moved on and it stood in conflict. No question for Rahul blocks it: the assumptions above stand, recorded for Rahul to confirm or overrule.

**Checked, a second way (Python, by summing each EMI's value today, not the engine's closed form):** case E1 (92,000 counted, 55%, cap 50,600, room 42,600, 25 years; largest ₹52,90,000, EMI ₹42,597, ₹41,403 left; ₹60 L needs EMI ₹48,314, ₹1,02,390 counted, ₹10,390 more) and an extreme case (₹25 crore business a year, rent, interest, a co-borrower, ₹1.25 L running, LAP at 10.25%: largest ₹1,22,75,78,000, EMI ₹1,33,79,998; ₹50 crore wanted, EMI ₹54,49,755, ₹79,30,245 to spare): all agree. The public EMI example (₹10 L, 10%, 20 years: ₹9,650.22) agrees. Rules 12, 13 (one dated file, source, unverified), 14, 19, 20, 21 hold; the default path asks 8 fields (site check). Walked at 390 and 1440 px: no sideways scroll, no console error.

**Found and fixed:**
- The income bar overflowed when running EMIs were over the cap (₹60,000 running on ₹92,000 counted drew 60,000 + 45,400): what is left now takes out the running EMIs, not the cap. The check now proves the bar's parts add up to the income counted.
- An age at or past the age the loan must end by (61, salaried) gave 0 years and asked for "the loan and the rate" already given, with a "New EMI" on the bar: the engine now says `noTenure`, the page and paper say why no tenure is left, and the bar shows no new EMI.
- A room too small for a ₹1,000 loan left that room out of the bar; it now joins the rest.
- Before a loan shows, the bar's dark part reads "Room for a new EMI", not "New EMI".
- Home (after HOME3 merged, its check wanted every live tool's row with its sample paper): the eligibility's row had no sample and no picture, and the repayment schedule, still coming, fell into a full row with nothing in it. Now the eligibility has its sample paper (case E1, one page, `site/src/home/samples.ts`; its figures read back in `tests/home-samples.test.ts`), and a tool still coming keeps its "Coming soon" card beside a live one (`site/src/pages/index.astro`). The stage keeps its four papers; FILM5 replaces the row's page with the film.
- Tests: both cases with their figures worked by hand; the sweep now reaches age 72 and ₹1 L of running EMIs.

**Still open (Rahul's):** case E1 is model-worked, not Rahul's own or a public eligibility example (rule 15): the EMI step has a public example, the FOIR steps are plain arithmetic checked twice. The levels and the 8 default questions are Claude's, unverified, for Rahul to confirm.

**From the LOANS session (engine/loan.ts):** nothing needed. ELIG1 uses `emi` and `principalFromEmi` from `engine/util.ts`, not `engine/loan.ts`.

**Trap for the roll-up (GOTCHAS):** a bar of shares must take out what is actually paid, capped at the whole, never the limit: when one part can exceed the limit, the parts stop adding up.

**Shipping note: why CI is red, and what is Rahul's (27-11-2026).** CI's full check fails `/project-report/ error phone`: axe target-size on `#fld-scheme-mudra`. It is caused by this row, but the page has no fault. With a fifth tool in the menu, the phone menu (`flex-wrap`, `site/src/Base.astro`) puts "Loan eligibility" on a second line by itself, so the sticky header grows from 116 to 156 px on every page at 360 px. The design check runs axe from the page's top (D-TECH-43), and there the Mudra radio now sits at 767 to 783 px of a 780 px window: cut by the edge, axe counts it as small. With main's menu (four tools), the same build passes. REPAY1 will add a sixth tool and meet the same.
Two ways out, both outside this row's files, so neither is done here:
(a) the check measures a target cut by the window's edge again, in full view (`scripts/design-checks.mjs`, `measure`). I tried it, and it was refused as loosening a check, rightly Rahul's call.
(b) the phone menu changes shape for five or more tools (one scrolling line, or a menu button), in `site/src/Base.astro`, a design choice for every page.
The `/dscr/ plan desktop` focus failure in the same CI run does not repeat here (`--failed` lists only /project-report/), so it reads as a flake.

**Rahul's answers (27-11-2026):**
- **The new eligibility norms are not his employer bank's.** In Rahul's words: "They are general rules that every bank uses like the common rules in banking industry parlence. Not my employers exclusive rules." They go into `engine/data/eligibility.json` as common practice, dated, with Rahul as the source and no bank named.
- **Fix the phone menu, not the check.** Rahul: "I accept your recommendations and it goes without saying that things need to be fixed no shortcuts allowed." The phone menu in `site/src/Base.astro` changes shape so that five or more tools no longer make the sticky header grow. The design check stays as it is.

**Rahul's norms (27-11-2026), to build in this row:**
- **Income kinds:** salary; director's salary; business; professional (doctor, advocate, CA), which can come together with salary; partnership share of profit; partner's remuneration; interest on capital; commission; exempt profit; rent; future rent.
- **What counts:**
  - An income counts at 100% when it can be verified by bank entries, Form 26AS, or an appointment letter or agreement.
  - Cash income never counts.
- **Future rent from the proposed property:**
  - It counts at 60% of 4% a year of the property's market value. A month, that is MV × 0.024 / 12.
  - **Rahul's answer (27-11-2026):** no municipal taxes are taken off future rent; the 40% haircut already allows for them.
  - If the property is under construction, a moratorium runs until possession, with interest either paid or added to the loan.
  - **Condition, Rahul's answer (27-11-2026):** future rent counts only when at least one applicant already owns at least one home and lives in it. The idea: they have a home to live in, so they can let the proposed property. If they let out their existing home (and get rent from it) while living on rent themselves, the proposed property's future rent does not count. The page asks: does an applicant own a home, and do the applicants live in it?
- **Rent income, Rahul's answer (27-11-2026):** rent counts with only the municipal taxes deducted; no standard deduction (the tax law's 30%) is taken off.
- **Take-home floor, for all applicants together:**
  - Up to ₹15 L a year of gross income (before tax): they keep 40% of it.
  - Above ₹15 L a year: they keep ₹50,000 a month.
  - EMIs, running and new, may use what is left.
  - Rahul's text uses "resident individual" for the second case. **Rahul's answer (27-11-2026): non-residents are treated the same.**
- **Exit age:**
  - Business and professional income: 75.
  - Salary: the employer's retirement age, entered by the user (58, 60, 65, 70…).

**Rahul's repayment ways (27-11-2026, his words in short):**
- **Ways to repay:** equal EMI, equal principal, progressive (step-up) EMI, and tiered by the applicants' income and exit ages.
- **Tiered, worked example:** two applicants aged 50 and 60, both with exit age 75.
  - Tier 1 is 15 years and uses both incomes.
  - Tier 2 is the next 10 years and uses only the younger applicant's income.
  - So the loan runs 25 years.
- **Take-home floor in every tier:** each tier keeps the take-home floor on the income it counts. That is ₹50,000 a month when that income is over ₹15 L a year, or 40% of gross when it is under.
- **How many tiers:** at most four, and only when they add significantly to the loan. Tiering exists to raise eligibility, which matters mostly when the ages differ widely.
- **Rahul: "you would have to be sure of the math".**
- **The maths to build (and second-compute):**
  - The largest loan is the sum of each tier's EMI room, each tier's stream discounted back to the start: L = Σ_k EMI_k × a(n_k, r) × v^(months before tier k).
  - Here a(n, r) is the present value of n monthly payments of ₹1 at rate r, and v = 1/(1 + r).
  - Each tier's EMI room is what its income leaves after the take-home floor and the running EMIs still running then.
  - The paper shows each tier's months, EMI and whose income pays it.
- **Significant, Rahul's answer (27-11-2026):** "Yes that's about right but we can display it to the user that in tiered repayment you can get this much more."
  - So the 10% line holds for offering tiers as the main answer.
  - Whenever tiers would raise the largest loan at all, the page still tells the user: "With tiered repayment you could borrow ₹X more", with the tiers behind it to open.
  - X is the engine's figure (tiered largest loan less the plain one), second-computed like every other.

## Built: Rahul's norms and repayment ways (27-11-2026)

**The norms** are in `engine/data/eligibility.json`, dated 27-11-2026, source Rahul as common Indian banking practice, no bank named (rules 13, 19, 20). They replace Claude's FOIR tiers. 16 kinds of income: Rahul's eleven plus pension, farm, interest and dividends, other, and cash (counted at nothing, shown so the borrower sees why). Verifiable income counts in full; rent less municipal taxes only; future rent at 60% of 4% a year of market value, only when an applicant owns a home and lives in it; the take-home floor of 40% up to ₹15 L a year and ₹50,000 a month above, on all applicants together, residents and non-residents alike; exit at 75, or the employer's retirement age for a salary; a holiday to possession with the interest paid or added.

**Four ways to repay** (`engine/eligibility.ts`, on REPAY1's `engine/schedule.ts` for every schedule): one EMI, tiers by exit ages (at most four; the room in each tier's months, L = Σ EMI_k × a(n_k, r) × v^(months before tier k)), equal principal, and step-up (under More options, the rise a year). Tiers lead when they add 10% or more; when they add anything less, the page and paper say "With tiered repayment you could borrow ₹X more", the tiers behind it. Each way is rounded down to ₹1,000 and lowered until every rounded-up EMI fits its month's room.

**Sure of the maths (Rahul: "you would have to be sure of the math"):**
- `engine/eligibility-check.ts` works every figure again by another route: the room by the year from the inputs, each way's schedule run again month by month on the balance (it must close, keep every instalment inside its month's room, and add up as each payment's value today to the loan), and what the room carries, tier by tier. Any disagreement withholds the ways.
- `scripts/eligibility-model.py`, a second computation in Python by summing each month's present value, written apart from the engine. 80 cases from it are kept in `tests/fixtures/eligibility-python.json`; the engine stays within ₹2,000 below Python on every way of every case (the rounding to ₹1,000 and the rupee EMIs).
- Rahul's example, case R1 (applicants aged 50 and 60, business ₹12 L and professional ₹9 L a year, exit 75, home loan at 8.5%): room ₹1,25,000 for months 1 to 180 and ₹60,000 for 181 to 300. Tiers carry **₹1,40,52,000** (₹1,25,000, then ₹59,999, the last ₹59,809), one EMI ₹1,26,93,000 (EMI ₹1,24,993): tiers add ₹13,59,000, 10.7%, so tiers lead. Equal principal ₹1,04,49,000 over 205 months; step-up at 5% ₹1,69,21,000 over 15 years. Worked by hand in `tests/eligibility.test.ts`, by Python, and walked in the site check.
- Also tested: four applicants in four tiers (+30.3%), rent and future rent (tiers +0.77%: "you could borrow ₹55,000 more"), possession in 24 months paid and added, the ₹15 L floor's edge, a running loan that ends (tiers rise, +54.6%), ages 74 and 75, no room, cash only, rate 0, ₹500 crore a year, each missing fact, seven tampers the check must catch, and a random sweep of 200.

**The paper** (`site/src/eligibility/document.ts`, PDF, Excel and Word): the answer, each tier's months, EMI and whose income pays it, the four ways side by side, each income and what counts of it, the room month by month, and every working line (the page's own, `working` in `words.ts`). The test that it holds only engine figures checks every amount and every lakh or crore on it, for five cases.

**The phone menu** (`site/src/Base.astro`, `site/src/menu.ts`): below 1024 px the tools sit behind one "Tools" button, so five or more tools no longer grow the sticky header; Escape and a tap outside close it. The design check is unchanged. The shorter header brought home's second row of tool marks into view at load, still fading in, and axe read the half-faded "Construction estimate" as low contrast: the marks now rise at full strength (`data-whole`, `site/src/home/ToolMarks.astro`), as GOTCHAS UX3 says words must. The site check's home row now wants five tools that work and one coming.

**Inputs added, and why (rule 17: the default path still asks 8):** loan, age, the income's kind and amount, running EMIs, rate, tenure, the loan wanted. Shown only when needed: the retirement age, with a salary; the municipal taxes, with a rent; whether an applicant owns a home and lives in it, with future rent; a second to fourth applicant, by "Add an applicant" (each its age, kind and amount). Under More options: months to possession and the interest paid or added; running loans that end (EMI and EMIs left), which lift the room; the step-up rise a year.

**For Rahul (Claude's, to confirm or overrule):**
- The loans and their longest tenures: home 30 years, loan against property 15, vehicle 7, personal 5.
- A director's salary exits at 75, like business, not at a retirement age. Pension, farm, interest, rent and other income also exit at 75.
- Business income is taken as the return's profit before tax; no depreciation is added back (lenders differ; say if it should be).
- Income is gross, before tax and PF, as your floor reads ("40% of gross").
- Step-up assumes the income counted rises at the same rate each year.
- The largest loan is rounded down to ₹1,000; on a tie the longer tenure wins; an applicant's exit is (exit age − age) × 12 months from today.
- Tiers also form when a running loan ends (the room rises), not only at exit ages.
- A very small loan may close a month early, as its rupee-rounded EMI pays a little more.

**Decision lines for the roll-up:**
- ELIG1 (money): the eligibility norms are Rahul's, as common Indian banking practice, 27-11-2026, in `engine/data/eligibility.json`; they replace the FOIR tiers.
- ELIG1 (product shape): four ways to repay; tiers by exit ages lead at 10% or more, and any gain shows as "With tiered repayment you could borrow ₹X more"; up to four applicants.
- ELIG1 (design): the phone menu becomes one Tools button below 1024 px, on every page.
