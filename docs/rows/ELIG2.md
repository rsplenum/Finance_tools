# ELIG2: every loan, by profile, purpose and the property (Rahul's notes, 27-11-2026)

Rahul, 27-11-2026 (verbatim): "Multiple loans like home loan, mortgage loan, vehicle loan, personal loan, loan against property, lease rental discounting, consumer loan, no cost emi (also factor in the GST on interest in no cost emi on credit cards only) should be shown in the video, user should be asked whether home loan or mortgage loan because msme loans are covered under dscr. When user selects say home loan the options for personal and other loans should fold and home loan related options be shown. We can ask for profile of the user salaried, business, professional so that we can display relevant income options along with common income options like rent etc. and professional applicants can have both salary, commission and professional income. There are some text formatting issues in the page, fix them. Same skills should be used for effective communication using harmonious and judicious use of text and graphics (as and when necessary not unnecessary). How much loan can be eligible based on different repayment options can also be shown (a very good addition) but ask only relevant information (we are not assuming anything). Also ask for property value and margin required by the bank on property value, ask for purpose (purchase of under construction flat, purchase of plot and construction of house, purchase of flat under resale and other usual purposes for such loans)."

Rahul on lease rental discounting, 28-11-2026 (verbatim): "Assume 85% buy also Ask the user if no answer is forthcoming go with our assumption."

**The deliverable:** `/eligibility/` reworked: eight loans, the profile, the purpose, the property's value and margin, the loan on each repayment way, the text faults fixed; the engine, its second route and a Python third route; the PDF, Excel and Word copies; case R1 updated. Size L, money.

## The contract (brief-first)

**Who:** a borrower or a DSA on a phone; an accountant on a desktop.

**The first choice, eight loans in two groups:**

| Against a property | Other loans |
|---|---|
| Home loan: buy, build or improve a home | Vehicle loan |
| Mortgage loan: against a home you own, for your own needs | Personal loan |
| Loan against property: against a home, shop or office you own | Consumer loan (a phone, a TV, an appliance) |
| Lease rental discounting: against the rent a let property earns | No-cost EMI |

Choosing one folds the others to one line with "Change", and only that loan's questions show. A mortgage loan or a loan against property asks first whether it is for the applicants' own needs or for a business or an MSME; a business folds the rest and points to the DSCR page (Rahul: "msme loans are covered under dscr").

**The profile, each applicant:** salaried, business or professional. The profile names its main income; "Add an income" offers that profile's incomes and the common ones:

| Profile | Its own incomes | Common to all |
|---|---|---|
| Salaried | salary (with the employer's retirement age), commission, director's salary | rent, future rent (property loans), pension, farm income, interest and dividends, other income that can be proved, cash income (never counts) |
| Business | business, partner's share, partner's remuneration, interest on capital, exempt profit, director's salary, commission | the same |
| Professional | profession, salary, commission (Rahul: "professional applicants can have both salary, commission and professional income") | the same |

Lease rental discounting asks no profile: the lease's rent is the income. No-cost EMI asks no income: it says what the EMI costs.

**Home loan's purpose:** an under-construction flat (months to possession, the interest paid or added); a ready flat from a builder; a resale flat; a plot and building a house on it (the plot's cost and the building's, months to finish); building on a plot you own (months to finish); extending or repairing a home; moving a home loan from another lender. The purpose sets which further questions show, and a moratorium shows only where a home is being built.

**The property and the margin (Rahul: "ask for property value and margin required by the bank"):** asked for every loan against a property, and the price and the margin for a vehicle and a consumer loan. The loan is the lower of what the income carries and the value less the margin; the page says which one limits it, drawn as two bars.

**The ways to repay (Rahul: "how much loan can be eligible based on different repayment options"):** EMI; tiered by the applicants' exit ages (ELIG1); step-up; step-down; equal principal; a balloon (vehicle loans); interest only with the loan repaid at the end (mortgage loan and loan against property), each where the loan allows it. A way that needs a fact shows its question under its own card, closed until opened (the rise or fall a year, the balloon's share, where the repayment at the end comes from). Nothing assumed: a way whose fact is blank says what it needs.

**Lease rental discounting:** the lease's monthly rent, the municipal taxes a year, the lease's months left, the share of the net rent the lender lets the EMI take (blank = 85%, Rahul's word, a stated assumption in `engine/data/defaults.json`, shown with its reason), the property's value and margin, the rate, the tenure, the loan wanted. The tenure is never longer than the lease's months left. No take-home floor, running EMIs or exit age: the rent repays it.

**No-cost EMI:** the price, the months, the rate the card or lender charges, whether it is on a credit card, the processing fee. The seller's discount pays the interest; on a credit card the interest bears GST (Notification 12/2017-Central Tax (Rate) entry 27(a) leaves "interest involved in credit card services" out of the exemption), so the buyer pays GST on each month's interest. The page says what the no-cost EMI really costs and its rate a year.

**The question ceiling (rule 17), raised by Rahul's word of 27-11-2026:** the site check counts each loan's and profile's default path:

| Loan, one applicant, one income | Fields on the default path |
|---|---|
| Home loan (resale flat) | loan, purpose, profile, age, income, running EMIs, value, margin, rate, tenure, wanted: 11 |
| Home loan (under construction) | the same and months to possession, interest paid or added: 13 |
| Home loan (plot and building) | the same as resale, the plot's cost and the building's in place of the value, months to finish: 13 |
| Mortgage loan, loan against property | loan, for whom, profile, age, income, running EMIs, value, margin, rate, tenure, wanted: 11 |
| Lease rental discounting | loan, rent, taxes, months left, share, value, margin, rate, tenure, wanted: 10 |
| Vehicle, consumer loan | loan, profile, age, income, running EMIs, price, margin, rate, tenure, wanted: 10 |
| Personal loan | loan, profile, age, income, running EMIs, rate, tenure, wanted: 8 |
| No-cost EMI | loan, price, months, rate, credit card, fee: 6 |

A salaried applicant adds the retirement age (one field). Each further income or applicant adds its lines. Each way's own fact sits under its card, outside the count.

## The engine (rule 12)

- `engine/eligibility.ts`: the loan kinds, the purpose, the profile, the property cap and which limit binds, lease rental discounting, the no-cost EMI's cost with GST, the new ways (step-down, balloon, interest only to the end).
- `engine/eligibility-check.ts` works every figure again by its own route; a figure the two disagree on is withheld.
- `scripts/eligibility-model.py`, the third route by hand, never importing the engine; its fixtures cover every loan, every profile, each way, the cap binding and not, LRD asked and at 85%, the no-cost EMI on a card and not.
- Levels in `engine/data/eligibility.json`, dated 28-11-2026: the loans' longest tenures and the ways each allows (planning levels, unverified); the GST rate with its notification and date; the LRD share in `defaults.json`.

## Text faults found (390 and 1440 px, light and dark)

Listed as found, each with its fix; filled while walking the page.

## For Rahul

- The longest tenures for the new loans (mortgage loan 15, lease rental discounting 12, consumer loan 2, no-cost EMI 2 years) and the ways each loan allows are planning levels: confirm or overrule.
- Lease rental discounting at 85% of the net rent when the share is blank: your word of 28-11-2026, recorded as the assumption.

## Status

- 28-11-2026: plan settled; draft PR open; building the engine.
- 28-11-2026, 05:30 UTC, paused by the orchestrator (work in progress, pushed as is; the checks are not yet green).
  - **Done, on the branch:** the engine for all eight loans (`engine/eligibility.ts`) and its second route (`engine/eligibility-check.ts`), the data (`engine/data/eligibility.json`: loans with their ways, purposes, profiles, common incomes, RBI's 2017 LTV bands, the lease, the no-cost EMI with GST at 18% on a card's interest only), and `lrdShare` 85% in `engine/data/defaults.json` with Rahul's words as its reason (D-POL-29, in `docs/DECISIONS.md`). Trial cases all agree with the second route: R1 (resale, value ₹2 crore, margin 25%) cap ₹1.5 crore, one EMI ₹1,26,93,000, tiers ₹1,40,52,000, limit income; R1 at ₹1.2 crore and 20% margin, RBI's ₹90 lakh binds, limit property; LRD at 85% (rent ₹3 lakh, taxes ₹1.2 lakh, 108 months, 9.5%) one EMI ₹1,78,50,000; NCE on a card (₹60,000, 6 months, 15%, fee ₹199) GST ₹457.19, cost ₹656.19. These are model-worked, not yet in Python.
  - **Not done, next, in order:**
    1. `scripts/eligibility-model.py`: follow the new rules (the build hold only on a home loan whose purpose builds or is not given; each loan's own ways, so no equal principal on a personal loan; mortgage 15, LRD 12, consumer 2 years), then add LRD, the margin and RBI cap, step-down, balloon, bullet and the no-cost EMI, and a `--sweep` that writes `tests/fixtures/eligibility-python.json` over every loan, profile and way. 29 of the 80 old fixtures now differ for exactly those two rule changes.
    2. `tests/eligibility.test.ts`: R1 gets purpose resale, value ₹2 crore, margin 25% (figures above); the personal loan's 0% case has no equal principal; the missing lists start with purpose; new tests for every loan, the cap, RBI, LRD (asked and assumed) and the no-cost EMI. 8 tests fail now, all from the new design.
    3. `site/src/eligibility/words.ts`: labels for the new missing facts and the ways down, balloon and bullet (type errors now).
    4. The page (`site/src/eligibility/Eligibility.tsx`): first screenshot today's page at 390 and 1440 px, light and dark, and list the text faults above; then the loan cards that fold with Change, the profile, the purpose, value and margin, the two limits drawn, each way with its one fact, the LRD and no-cost EMI panels, the business mortgage's pointer to /dscr/.
    5. The paper (`site/src/eligibility/document.ts`), R1 in `site/src/home/samples.ts`, the site check's counts per loan and profile (`scripts/site-check.mjs`), the FILM5 note, `npm run twins` and `npm run map:take`.
  - Then: post the preview (https://elig2-loans.finance-tools-9if.pages.dev/eligibility/) on #299 with a line on what to try.
