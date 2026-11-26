# ELIG1: loan eligibility from income (D-BIZ-32)

Rahul, 26-11-2026: "loan eligibility (based on income alone but all types of income)".

**The deliverable:** a page that says the largest loan a borrower's income carries, and what income the loan they want would need, with a paper like the DSCR's. Built bold, walked at 390 and 1440 px.

**Kinds of income (Rahul's "all types"; settle at the brief, the list is examples):** salary (with its allowances and variable pay), business or profession by the return (profit with depreciation added back), rent, pension, farm income, interest and dividends, a co-borrower's income, other (incentives, overtime, income from abroad).

**The levels, in a dated file under `engine/data/` (rule 13):** the share of income that may go to EMIs, how much of each kind of income a lender counts, the longest tenure by age at the loan's end; each with its source and date, lender values unverified. Never from Rahul's employer bank (rules 19, 20; D-BIZ-02).

**Ask at the brief:** which loans (home, vehicle, personal, business: one page or a choice); whether running EMIs are asked (they cut what income carries; "income alone" likely means no cap from the property's value); the default path's questions (rule 17).

**Rules:** the engine works out the loan (rule 12); outside worked examples with a second computation (rule 15); a missing fact never defaulted (rule 14).

**Film:** FILM5 once the page is built (D-UX-390).
