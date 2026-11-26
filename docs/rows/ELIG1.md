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
- FOIR by income counted a month: up to ₹30,000 40%, to ₹75,000 50%, to ₹1,50,000 55%, above 60%. Share counted: salary, business, pension, co-borrower 100%; rent 60%; variable pay, farm, interest, other 50%. Loan ends by age 60 (salary), 65 (business), 70 (pension), by the main income counted.
- The largest loan is rounded down to ₹1,000; EMIs rounded up to the rupee. No cap from the property's value ("income alone").

**Decision lines for the roll-up:**
- ELIG1 (product shape): one eligibility page for four loans, income alone, running EMIs asked; levels are planning levels in `engine/data/eligibility.json`, unverified.

**Left:**
- Flip "Loan eligibility" to live in `site/src/site.ts` TOOLS and on the home once HOME3's PR has merged (a one-line change).
- Rahul to confirm case E1's figures (model-worked until then) and the levels.
- FILM5: the page's film.
