# Indian Credit Language & Underwriting Reference (ArthaGanit Standard)

**Purpose:** This document is the single source of truth for **how ArthaGanit writes about Indian retail and MSME loans** across UI labels, live callouts, calculators, reports, PDFs, and SEO guides. It distills real Indian banking credit norms into **plain, accurate, bank-agnostic English**—permanently eliminating both telegraphic "AI slop" and stiff bureaucratic "circular-ese."

**How it is used.** This is Rahul's standard of 30-12-2026. Skill `plain-finance-copy` teaches it, `npm run hygiene` holds every page, calculator and issued report to it, and plugin `finished-copy` carries it to other repos. Two things were settled when it came into the repo. (1) Where a sample sentence met a phrase Rahul corrected the same day (UX-114: "lenders", "frees", "unlocks", "net extra cash"), the sample below uses the corrected words, because the check stops the old ones. (2) Section 3 is how banks usually work, for writing explanations. It is not a source of figures: a number on a page comes from `engine/data/`, with its source and date.

**Two readers.** The website speaks to the borrower: "you", active verbs. An issued report (PDF, Word, Excel) speaks to the credit officer: the same rule, figures and action, in the third person ("The applicant's repayment capacity…", skill `lender-documents`, Voice 2).

**Strict Boundary:** Every rule and term here is **100% bank-agnostic**. Never mention any specific bank name, branded bank product name, internal sanctioning committee acronym, or internal circular/form number in user-facing copy. Only cite public statutory/regulatory bodies (RBI, MoMSME, MoHUA, MNRE, IBA, NCGTC, CGTMSE, CERSAI, RERA, SARFAESI).

**Find your subject, and read only that part.** Section 1: the voice. Section 2: words to use and words to ban. Section 3: the logic of each limit, with its own words in a table: the three limits 3.1 · FOIR 3.2 · income 3.3 · age 3.4 · running EMIs 3.5 · property and margin 3.6 · repayment and moratorium 3.7 · rent 3.8 · takeover 3.9 · LC, guarantees and bills 3.10 · how a bank reads an application 3.11 · working capital 3.12 · capital 3.13 · term loans and projects 3.14 · security and title 3.15 · documents 3.16 · after sanction 3.17 · buying or building a home 3.18 · an NBFC as borrower 3.19 · what bankers say 3.20. Section 4: pairs to copy the pattern from. Section 5: the checks.

---

## 1. The Three Voices of Finance Copy (Root-Cause Rule)

LLMs fail at Indian finance copy in two opposite ways:
1. **Telegraphic AI Slop:** Translating code variables literally into broken English (*"Expected rent a month is counted at ₹40,000 of ₹66,667 a month"*, *"₹61,42,000 − ₹56,29,000 = ₹5,13,000 less"*). It omits the *why*, sounds robotic, and confuses borrowers and credit officers alike.
2. **Bureaucratic Circular-ese:** Copying passive bank-circular legalese (*"obtention of LSR"*, *"extant guidelines in vogue"*, *"requisite margin to be ensured"*, *"availment of facility"*). It is accurate but alienating.
3. **The ArthaGanit Voice ("Credit Officer Across the Desk"):** Uses **exact Indian banking nouns and underwriting logic**, explained in **plain, active, cause-and-effect English**—as if a calm, experienced credit officer were walking an applicant or CA through their file across a desk.

### The Mandatory 3-Part Structure for Every Callout & Warning
Whenever the app explains a limit, haircut, shortfall, or bank check, follow this exact sequence:
1. **State the rule and its reason (the *why*):** What banks check, and what goes wrong without it. A result is not a reason: "You must pay 40% yourself, so the bank lends at most 60%" leaves the reader asking why.
2. **Apply it to the user's exact numbers:** Show the impact clearly in rupees/months.
3. **State the practical action:** What the applicant can do to improve or satisfy it.

> **Bad (AI Slop):** `₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. An income that stops during the loan reduces eligibility by ₹5,13,000.`  
> **Good (ArthaGanit Voice):** `Because your loan must be repaid before retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure.`

---

## 2. Master Indian Banking Lexicon (Adopt vs. Ban)

| Concept | Ban: AI Slop / US-isms | Ban: Bureaucratic Circular-ese | Use on ArthaGanit | First-Principles Meaning (Why It Exists) |
|---|---|---|---|---|
| **Time & rate units** | `a month`, `a year`, `per annum basis` | `p.m.`, `per mensem`, `extant ROI` | **`per month`** (or `/mo` in compact chips), **`per year`**, **`p.a.`** | Indian borrowers and CAs read `₹50,000 per month` and `8.45% p.a.` naturally; `a month` reads like machine-translated text. |
| **Loan sizing** | `loan sizing`, `borrowing ceiling`, `max borrow` | `permissible quantum of advance` | **`Eligible loan amount`** / **`maximum eligible loan`** | Always the **lowest** of what income supports, what property LTV allows, and what the borrower actually needs. |
| **Income-to-EMI test** | `DTI`, `debt load`, `income ratio` | `cut-backs / NTHP stipulation` | **`FOIR`** (share of monthly income going to EMIs) and **`Net Take Home Pay (NTHP)`** | Banks cap total EMIs (existing + proposed) so the household still has enough cash left every month to live on without defaulting. |
| **Own contribution** | `equity injection`, `cash outlay`, `skin in game` | `borrower's margin money brought in upfront` | **`Margin (down payment)`** from **`own sources`** (paid upfront or **`pro rata`**) | Banks never fund 100% of an asset; the borrower's own money absorbs initial price drops and prevents walking away. |
| **Property value** | `home price`, `appraisal guess`, `assessed worth` | `EVR RSV as per approved valuer` | **`Market value`** / **`Realizable Sale Value (RSV)`** and **`Loan-to-Value (LTV) ratio`** | Banks lend against what the property can actually fetch in a sale (valued by a panel engineer), not just what the seller asks. |
| **Self-employed income** | `owner profit`, `free earnings`, `net take` | `gross income net of tax before deducting depreciation as per ABS/ITAO` | **`Cash profit (PAT + Depreciation)`** averaged over the last 2–3 years' ITRs | Depreciation is a book tax deduction, not cash leaving the bank account—so banks add it back to Net Profit to measure real repayment cash. |
| **Salaried stability** | `paycheck spike`, `extra pay` | `abnormal increase / bunched receipts` | **`Regular monthly salary`** (excluding **`one-time or ad-hoc payments`**) | Banks verify the last 6 months' salary credits to ensure a single bonus or arrear does not inflate permanent repayment capacity. |
| **Moratorium** | `grace window`, `payment pause` | `holiday period with notional EMI` | **`Moratorium (holiday period)`**, **`pre-EMI interest`**, **`notional EMI`** | During construction, principal repayment pauses. If interest is not paid monthly, it adds to principal and raises the EMI over the remaining months. |
| **Age horizon** | `work-life cutoff`, `age limit` | `superannuation exit-age ceiling` | **`Entry age`** and **`Exit age`** (the age by which the loan must be fully repaid) | A loan cannot outlast the borrower's reliable earning years unless steady post-retirement income or a younger co-applicant backs it. |
| **Repayment modes** | `graduated pay`, `declining pay` | `PMI / negotiated repayment / ballooning` | **`Standard EMI`**, **`Equal principal`**, **`Step-up EMI`**, **`Overdraft (reducing drawing power)`** | Plain names that immediately tell the borrower how their monthly cash outflow behaves from Month 1 to the final month. |
| **Rate-hike cushion** | `rate shock margin`, `buffer room` | `adequate headroom for elongation of tenor` | **`Headroom for rate hikes`** (floating **`Repo-linked`** rate) | Floating home-loan rates move with RBI's Repo Rate; banks check whether income and remaining tenure can absorb a rate rise. |
| **Refinancing** | `refinance swap`, `loan switch` | `takeover of standard borrowal account` | **`Loan takeover (balance transfer)`** of a **`Standard`** (regular, no-overdue) loan | Banks only take over loans with clean repayment history (typically 6–12 EMIs paid) and zero overdues. |
| **Bank's promise to pay a third party** | `payment shield`, `trade cover` | `non-fund based exposure` | **`Letter of credit (LC)`**, **`Bank guarantee (BG)`** | No money leaves the bank on the day it is issued, but the bank must pay if the borrower does not, so it counts within the borrower's limits. |
| **Loan used for another purpose** | `misallocated capital` | `diversion of funds` with no cause given | **`Short-term funds used for long-term assets`** (**`diversion`** on a report) | A machine earns back its cost over years; a working-capital limit must come back from sales within months. |
| **Running obligations** | `Loan 1`, `Loan 2`, `debt item 1` | `existing borrowal liabilities` | **Named/typed loans:** `Personal loan 1 (₹10,956/mo)`, `Vehicle loan 1` | Borrowers think in terms of *their* car loan or personal loan—never abstract database indices like `Loan 1`. |
| **Property & legal checks** | `house inspection`, `title check` | `obtention of LSR / EVR / EC / CERSAI / EM` | **`Legal Scrutiny Report (LSR)`**, **`Valuation Report (EVR)`**, **`Encumbrance Certificate (EC)`**, **`Equitable Mortgage (EM)`**, **`residual building life`** | Standard Indian legal and technical due diligence proving the borrower owns clear, marketable title and the building will outlast the loan. |

---

## 3. Core Indian Retail & MSME Underwriting Mechanics (First Principles)

Use these verified underwriting rules to write accurate explanations, document checklists, and credit-officer notes across tools.

### 3.1 The "Lowest of Three Walls" Principle
Every secured loan amount in Indian banking is the **lowest of three independent ceilings**:
1. **Income / Repayment Capacity Wall:** Maximum loan whose EMI fits inside the borrower's allowed **FOIR / NTHP** (retail) or **DSCR ≥ 1.25** (business/corporate).
2. **Property / LTV Wall:** Maximum loan allowed after deducting mandatory **margin** from the lower of Agreement/Sale Value or Valuer's Market Value (under RBI LTV tiers).
3. **Need Wall:** Actual loan applied for (`Project Cost − Own Down Payment`).

*Copy principle:* Always tell the user **which wall is currently binding** (e.g., *"Your income limits the loan to ₹47.14 lakh, even though your property can support up to ₹1.50 crore"*). Adding more down payment cannot raise an income-capped loan; adding more income cannot raise an LTV-capped loan.

### 3.2 FOIR & Net Take Home Pay (NTHP)
* **First principle:** A household needs a minimum rupee floor to pay for food, utilities, school fees, and emergencies. That is why Indian banks test **both** a percentage ceiling (FOIR, typically 50%–60% of monthly income) **and** a minimum **Net Take Home Pay (NTHP)** left over after all deductions and EMIs.
* **Practical pattern:** For lower/mid incomes (e.g., gross annual income up to ₹15 lakh), banks typically require at least **40% NTHP** (meaning total deductions + EMIs cannot exceed 60%). For higher incomes (above ₹15 lakh), banks often relax the percentage as long as an absolute rupee cushion (e.g., **₹50,000 per month** net take-home) remains.

### 3.3 Income Assessment: Salaried vs. Business / Self-Employed
* **Salaried applicants:**
  * Based on **regular monthly salary** verified against the **last 6 months' salary slips and bank statements**.
  * **One-time or ad-hoc payments** (arrears, joining bonuses, reimbursements) are stripped out so they don't overstate permanent monthly capacity.
  * **Annual performance bonus / variable pay:** Where regular over 2–3 years, banks typically average it and apply a conservative haircut (commonly **50%** ÷ 12 months) rather than counting 100%.
* **Business / Self-employed / Professionals:**
  * Based on **last 2–3 years' Income Tax Returns (ITRs)** and audited financials (where applicable).
  * **Cash Profit = Profit After Tax (PAT) + Depreciation.** Depreciation is a non-cash accounting expense and is added back to measure real cash available for EMIs.
  * **Avoiding double-deduction of interest:** If a business's Profit & Loss statement already deducts interest paid on existing term/vehicle/business loans to arrive at PAT, and the bank *also* deducts the full monthly EMIs of those running loans in FOIR, interest gets deducted twice. Credit officers add back the P&L interest on those existing loans when full EMIs are counted.
  * **Non-recurring gains excluded:** One-time windfalls—such as profit from selling land, shares, or machinery—are removed because they will not repeat next year.
  * **Partnership firms:** Depreciation and turnover are counted strictly in proportion to the applicant's **profit-sharing ratio**.
  * **Turnover / Digital Surrogates (micro & informal borrowers):** Where formal ITRs are thin, banks sometimes assess annual income as a conservative percentage of verified sales or bank credits (e.g., **5%–8% of GST/audited turnover**, or **20% of regular UPI/POS digital credits** after removing one-off non-business transfers).

### 3.4 Age, Tenure & Co-Applicant Horizon
* **Entry & Exit Age:** Minimum entry age is typically **18–21 years**; maximum **exit age** (when the final EMI is paid) is typically **60 years / retirement** for salaried borrowers and **70 years** for self-employed/pensioners (occasionally up to 75 with strong risk mitigation).
* **The Retirement Cliff:** If tenure extends past retirement, banks verify steady post-retirement income (pension, rental income) or stipulate that **50% of the balance outstanding at retirement** be paid down from terminal benefits.
* **Split-Tenure Joint Borrowing:** When two co-applicants of different ages apply (e.g., age 54 and age 40), the older applicant's income is counted only until their exit age (e.g., 16 years to age 70), while the younger co-applicant's income supports the full 30-year tenure.
* **Co-owners as Co-borrowers:** Anyone who jointly owns the mortgaged property must join as a co-borrower, even if their income is not counted for eligibility.

### 3.5 Running EMIs & Foreclosure
* **First principle:** Every ₹1,000 per month that is no longer deducted for a short-term running loan (e.g., 3–7 years left) can service a much larger amount of a 20–30 year home loan because the home loan stretches repayment over a longer tenure at a lower interest rate.
* **Foreclosure cost-benefit math:**
  * `Increase in the home loan` = present value of the closed loan's EMI at home-loan rate & tenure (capped by the **RBI LTV ceiling**—never promise extra loan above what the property allows!).
  * `More for the purchase` = `Increase in the home loan − Outstanding balance paid to close the running loan`.
  * When `More for the purchase > 0`, closing the running loan actually **reduces the total own cash** the borrower needs to buy the home.
* **Short-remaining-tenure rule:** Indian banks commonly exclude running EMIs that have **12 months or fewer remaining** from FOIR without requiring foreclosure.

### 3.6 Property, Margin, LTV & Valuation Rules
* **RBI Home Loan LTV & Margin Tiers:**
  * Loan up to **₹30 lakh:** Max **90% LTV** (10% minimum margin)
  * Loan above **₹30 lakh up to ₹75 lakh:** Max **80% LTV** (20% minimum margin)
  * Loan above **₹75 lakh:** Max **75% LTV** (25% minimum margin)
  * Standalone **Repairs & Renovation:** Typically **30% margin** (70% LTV), max 10-year tenure.
* **What counts in Project Cost:**
  * **Stamp duty & registration charges** are excluded from project cost for loans where the house cost exceeds **₹10 lakh** (included only for affordable units ≤₹10 lakh).
  * **GST** on fresh under-construction flats from a builder can be included in project cost, subject to LTV and repayment capacity.
  * **Already-owned plot:** For self-construction on an owned plot, the market value of the plot (certified by a panel valuer) counts toward the borrower's margin.
* **Residual Building Life:** For resale properties, the building's remaining structural life must typically be at least **10 years longer than the loan tenure** (relaxable to 5 years in select cases).
* **High-Value Loans (₹1 Crore and Above):** Banks typically require **two independent valuation reports** (if they differ by ≤15%, the lower/average is taken; if >15%, a third valuer is appointed) and a **second Legal Scrutiny Report (LSR)**.
* **Commercial Real Estate (CRE) Rule:** Up to **2 residential units** per family qualify for standard Home Loan rates; a **3rd to 5th unit** is classified as **Commercial Real Estate (CRE)** with higher interest rates and shorter tenure caps.

### 3.7 Repayment Structures & Moratorium
* **Standard EMI (Equated Monthly Instalment):** Fixed monthly payment throughout the tenure (assuming constant interest rate). Early EMIs are mostly interest; later EMIs are mostly principal.
* **Equal Principal:** The borrower repays the **exact same principal every month**, plus interest on the shrinking balance. Month 1's payment is the highest, and every subsequent month's payment drops. **Why it lowers eligible loan:** Banks test **Month 1's higher payment** against FOIR, even though total interest paid over the loan is much lower.
* **Step-Up / Step-Down EMI (Progressive Monthly Instalment):** Starts lower (always at least covering monthly interest) and rises annually as income grows—or starts higher and steps down before retirement.
* **Home Loan Overdraft (Flexi / Reducing Drawing Power):** Borrower can park surplus cash in the linked OD account to cut daily interest, and withdraw it up to the **Drawing Power (DP)**—which reduces every month by the principal portion of the standard EMI.
* **Moratorium (Holiday Period):** Construction/possession pause (up to 18–36 months). If the borrower pays **pre-EMI interest** monthly, the principal stays unchanged. If moratorium interest is **capitalized (added to principal)**, banks test eligibility using the **notional EMI** on `(Loan + Accrued Holiday Interest)` over `(Total Tenure − Moratorium Months)`.

### 3.8 Rental Income & Lease Rental Discounting (LRD)
* **Future / Expected Rent on a Home Loan:** Banks typically count **60% of expected monthly rent** (applying a 40% haircut for vacancy, maintenance, and municipal taxes), subject to local market verification or a panel valuer's rent estimate.
* **Lease Rental Discounting (LRD / Loan Against Rent Receivables):**
  * Eligible loan = **lower of** `(NPV of Net Monthly Rent after TDS, minus 10%–20% margin)` and `(Realizable Sale Value of property, minus 20%–40% margin)`.
  * **Advance rent / security deposit** is not deducted from the loan; instead, the **repayment tenure is shortened by those many months** so EMIs finish before the tenant adjusts the advance at the end of the lease.
  * Surplus monthly rent above the EMI must be sufficient to cover annual property taxes.
  * `engine/lrd.ts` works this out as Rahul does (D-POL-69): both margins are the borrower's to enter, because each bank sets its own.
  * **Why two limits:** the rent is what repays the loan, and the property is what is left if the tenant leaves.
  * **Only rent the tenant must pay counts:** the months left in which the tenant cannot leave. A renewal is the tenant's choice, so it is usually not counted.
  * **Who the tenant is matters more than who the owner is**, because the tenant's rent is the only repayment. Rent from the owner's own firm is usually refused: the owner would be paying themselves.
  * **The rent reaches the loan first.** The owner, the tenant and the bank sign a tripartite agreement, and the tenant pays into an escrow account. The EMI and the property tax go out of it, and the owner receives the rest.
  * **The lease deed** is registered, and allows no sub-letting and no cut in rent, so that the rent the loan was worked out on stays the same.
  * **If the lease ends early or the property is sold**, that money repays the loan, because the rent that was to repay it has stopped.

### 3.9 Loan Takeover (Balance Transfer)
**From here to 3.20 the reference holds logic and words, and no numbers** (Rahul, 01-01-2027: "The underlying logic remains the same for every institution"; D-BIZ-86). Each bank sets its own levels and changes them, so ask the reader for the bank's figure or say that it varies. A number, a time limit or a wording that RBI or an Act sets goes on a page only from `engine/data/`, with its source and date. A scheme's terms stay with the scheme.

* **Why banks look harder at a takeover:** a bank seldom lets a good borrower go, so the new bank asks why this one is moving. A lower rate, a larger limit or better service is a good reason. Trouble in repaying is not.
* **What happens:** the new bank pays the old bank directly, and the old bank releases the title deeds to the new one. The money never passes through the borrower, so that it closes the old loan and nothing else. Until the deeds arrive and the new mortgage is made, the new bank has paid and holds no security, so it arranges both for the same day where it can.
* **Repayment record:** banks read the old loan's statement for EMIs paid late, a loan rescheduled or one settled for less than was owed, because a borrower may be moving a loan that they can no longer repay.
* **Profit without one-time gains:** profit from selling land or a machine is left out, because it will not come again to pay the new loan.
* **A finished project:** banks usually wait until the project has started to earn, because taking over a half-built one means taking on the risk that it is never finished.
* **All the loans together:** where one property secures several loans at the old bank, the new bank usually takes over all of them. The old bank will not release the property while one is unpaid, and taking only the well-secured loan would leave the strained one behind.
* **Bills that a buyer is about to pay** are usually left with the old bank, because they close by themselves when the buyer pays.
* **Tenure:** usually no longer than what was left on the old loan. A longer one lowers the EMI, and can hide that the income no longer supports it.
* **Extra loan on top:** assessed as a new loan, on its own purpose and its own repayment.
* **A loan closed just before applying:** banks ask how it was closed. If another borrowing paid it off, the debt has only moved, and the case is a takeover by another name.
* **A home loan's first down payment:** banks check that it was the buyer's own money. If a personal loan paid it, the whole price was borrowed.
* **Private moneylenders:** banks usually refuse to repay one, because no record shows how that loan was being repaid.
* **The saving is net:** interest saved, less the old bank's pre-payment charge, the new bank's processing fee and stamp duty on the new mortgage. Where RBI allows no pre-payment charge is in `engine/data/scheme-rules.json` (the RBI pre-payment rows); never quote a charge without reading them.
* **After it:** the new bank reviews the loan sooner than usual, because its own record of the borrower is short.

### 3.10 Letters of Credit, Bank Guarantees and Bills
* **Letter of credit (LC):** the bank promises to pay the supplier when the supplier presents the right documents. **Bank guarantee (BG):** the bank promises to pay the other party if the borrower does not perform or pay.
* **Assessed with the same care as a loan**, because it becomes one on the day the bank has to pay.
* **The cost** is a commission, not interest, because the bank has not lent money yet. Banks also hold a **cash margin**, so that a part is already in hand if they have to pay, and ask for security for the rest.
* **If the borrower does not pay an LC on its due date** the bank pays the supplier, and the amount becomes money the borrower owes at once (**devolvement**). Banks treat it as an early sign that cash is short, and may keep a part of the cash credit limit free to meet the LC.
* **Due date against the cash cycle:** an LC due before the stock is sold and paid for must be met from other cash. One due long after gives the business the sale money first, and banks ask that it stays available for the LC.
* **A working-capital LC buys stock, not machinery.** Machinery earns back its cost over years, so its LC is paid from the term loan and the borrower's margin. That LC is only a way of paying out the term loan, so the total borrowed does not rise.
* **Three kinds of guarantee, three questions.** A **performance guarantee** asks whether the borrower can do the work, so banks look at past contracts, skill and orders in hand. A **financial guarantee** asks whether the borrower could pay at once if the other party claims, so banks look at cash over the contract's life. A **deferred payment guarantee** pays for a machine in instalments, which makes it a term loan in another form, so banks test the DSCR.
* **The guarantee's wording** must have an end date and a highest amount. Banks refuse one that renews by itself or has no limit even against a full cash margin, because no margin covers an amount without a limit.
* **The claim period of a BG** is the time after expiry in which the other party may still ask for payment. **Never write that the law requires 12 months.** Section 28 of the Indian Contract Act, 1872 is about the time to enforce a right before a court, and "does not deal with the said claim period" (Delhi High Court, W.P.(C) 7677/2019, 28-07-2021, paras 48 and 49). Write: "Many banks ask for 12 months, and keep the cash margin and charge commission until it ends. Ask the bank for the period before you agree the guarantee's wording."
* **An expired guarantee:** the bank may hold the margin until the original comes back or the other party confirms in writing, so that no claim can follow.
* **A contractor's limits** are read together against the contractor's own funds, because one failed contract can bring claims on several guarantees. An advance from a customer (**mobilisation advance**) is spent only on that customer's contract.
* **Bill discounting:** the bank pays the seller now and collects from the buyer on the due date. It needs a real sale behind the bill. A bill drawn only to raise money is an **accommodation bill**, and banks refuse it because no goods were sold to pay it. Sales to the owner's own firms are checked for the same reason, and export bills are checked against the customs record.
* **Documents with a mistake in them:** the bank may pay **under reserve**, which means it takes the money back if the other bank refuses the documents. Until they are accepted the risk is the borrower's own.
* **Foreign currency:** if the rupee falls, a loan or an LC in dollars costs more rupees to repay. Banks ask what covers it: export income in the same currency, or a forward contract.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Sight LC, usance LC** | Paid when the documents arrive; paid a stated number of days later. | The days show when the cash is needed. |
| **Invocation** | The other party asks the bank to pay under a guarantee. | The amount becomes a loan that day. |
| **Retiring a bill** | Paying a bill and taking its documents. | It shows that the sale or stock brought in cash on time. |
| **With recourse, without recourse** | If the buyer does not pay, the bank can, or cannot, take the money back from the seller. | It decides whose risk the bill is. |
| **SFMS confirmation** | The bank's own electronic message to the other party's bank that the guarantee is real. | A printed guarantee can be forged. |
| **Shipping bill, bill of entry** | The customs record of goods sent out; of goods brought in. | It proves that the trade took place. |
| **Packing credit (pre-shipment), post-shipment credit** | A loan to make the goods for an export order; a loan from shipping them until the buyer pays. | Each is repaid by the next step of the same order. |
| **Unhedged exposure** | The part of a foreign-currency debt that nothing covers. | A fall in the rupee adds to the debt with no rise in income. |

### 3.11 How a Bank Reads an Application
1. **Can it be repaid?** The cash the income or the business brings in, against every instalment (financial).
2. **Can the bank enforce its rights?** Clear ownership, a valid mortgage, a registered charge (legal).
3. **Will the asset work, and last?** Approved plans, a tested machine, a life longer than the loan (technical).
4. **What would it fetch if sold?** The value a buyer would pay, not the price asked (valuation).

**One answer never mends another.** A strong property does not make a weak cash flow able to pay, and a high income does not mend a faulty title. Cash repays the loan; security is there for when the cash fails. So a page:
* names the limit that decides first, then the others;
* puts each figure beside the level it is compared with;
* gives every shortfall as an amount in rupees, because "low" does not tell the reader what to arrange;
* keeps the amount the income supports apart from the amount the property supports;
* says which kind of security it means (3.15).

### 3.12 Working Capital
1. **The need.** A business pays for stock, then waits for its buyers to pay. The money tied up in between is its working capital, and the days are its **cash cycle**.
2. **Who pays for it.** Suppliers' credit covers a part. What is left is the **working capital gap**: current assets less current liabilities other than bank borrowing.
3. **The business pays a part of the gap from long-term funds**, which is its **net working capital**, and the bank lends the rest. If stock loses value or a buyer pays late, the first loss falls on the business's own money. Where the business already has more of its own money in it than the bank asks for, it needs a smaller limit. Some banks ask for a smaller part where other property covers the whole limit, because their own loss would be smaller.
4. **The method follows how cash comes in.** The **turnover method** takes a share of sales, because stock and debtors grow with sales. The **second method** works from the current assets themselves. The **cash budget method** takes the month with the largest shortfall, and fits a business paid by season or by stage of work: a contractor, a hotel, a school. Where stock sells within days for cash, a share of sales overstates the need. A bank that works out more than one method usually takes the lower result.
5. **The limit is a ceiling; drawing power is what may be drawn.** It is worked out again from each stock statement: stock that has been paid for and recent debtors, less the bank's margin. Unpaid stock is left out, because the supplier is already paying for it. Old debtors are left out, because an old bill is less likely to be paid.
6. **Days held, against past years.** More days of stock or debtors raise the limit with no rise in sales, so banks ask what has changed.
7. **Short-term funds used for long-term assets.** The change in net working capital is always long-term sources less long-term uses. When it falls, working-capital money has paid for a machine, a building, drawings, a loan to another firm or a loss. That money does not come back with the next sale, so the limit stays full. The cure is a term loan for the asset, more capital, or promoters' loans that stay in the business.
8. **Term-loan instalments due within the year** are current liabilities, so they lower the current ratio. Some banks leave them out when they work out the limit, because profit pays them and not stock.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Current ratio** | Current assets ÷ current liabilities. | Whether what turns into cash within the year covers what must be paid within it. |
| **Maximum permissible bank finance (MPBF)** | The most the bank lends for working capital once the business has paid its part. | It stops the business running only on borrowed money. |
| **Cash credit (CC)** | A limit to draw from and pay back into as sales come in. | Its balance should rise and fall with trade. |
| **Working capital demand loan (WCDL)** | A part of the limit taken as a loan for a fixed time. | A part of the need never goes away, and a fixed loan shows how much. |
| **Ad hoc limit** | A short extra limit for one season or one order. | It must come back from that season's sales. |
| **Stock and book-debt statement** | The list of stock, debtors and creditors sent to the bank at set times. | Drawing power is worked out from it. |
| **Stock audit** | The bank's check that the stock exists and can be sold. | The limit rests on that stock. |
| **Peak deficit** | The largest shortfall of cash in any month. | It is the real need where income is not even. |

### 3.13 Capital: the Owners' Own Money
1. **The owners' money takes the first loss**, so banks compare it with everything the business owes.
2. **Only what is really there counts.** Goodwill, a higher value written into the books, and money lent to or invested in the owners' other firms are left out, because none of them would pay a debt.
3. **Promoters' loans count as capital only if they stay.** The promoters agree in writing not to take them back before the bank is repaid, and interest on them is paid after the bank's. Money that can leave at any time is still a debt.
4. **Drawings are a cost that the accounts do not show.** A company pays its directors a salary before profit. A proprietor or partner lives on the profit, so drawings left at nil make the cash for the loan look larger than it is.
5. **One-time gains are taken out**, because a loan is repaid from profit that comes every year.
6. **The balance sheet must tally by itself.** Closing cash in the cash flow is the cash on the balance sheet, and the change in net working capital agrees with the fund flow. A figure typed in to make two sides agree hides a mistake.

| Term | What it means | What it tells the bank |
|---|---|---|
| **Tangible net worth; adjusted tangible net worth** | Capital and profits kept in the business, less what cannot be sold; the same, less money placed in the owners' other firms, plus promoters' loans that stay. | The cushion that stands before the bank's money. |
| **TOL/TNW** | Everything owed to others ÷ tangible net worth. | How many rupees of other people's money rest on each rupee of the owners'. |
| **Debt-equity ratio** | Long-term debt ÷ the owners' funds. | The same for long-term money. Say which debts are counted. |
| **Interest coverage ratio** | Profit before interest and tax ÷ interest. | Whether the business earns its interest, before any principal. |
| **Fixed asset coverage ratio** | Net value of fixed assets ÷ term loans outstanding. | Whether the loan falls at least as fast as the machine wears out. |
| **Quasi-equity** | Promoters' loans that count as capital (point 3). | More capital with no new cash, if the promoters commit it. |
| **Internal accruals** | Profit and depreciation kept in the business after drawings or dividend. | The source of the promoters' share for the next project. |

### 3.14 Term Loans and Projects
1. **Cost and means agree before any money goes out.** If a part of the cost has no source, the project can stop half-built, and a half-built project repays nothing.
2. **The promoters' money goes in first, or in step with the loan**, so that the bank is never the only one with money at risk.
3. **A cost overrun falls on the promoters**, or on a standby amount agreed at the start and already counted in the DSCR, because a second loan asked for midway arrives when the project is weakest.
4. **Interest during construction is a part of the cost.** Nothing is being earned yet, so someone must pay it: the promoters, or the loan.
5. **The moratorium ends soon after the project starts to earn.** Interest added to the loan during it raises the balance and leaves fewer months, so the DSCR is tested on the higher instalment.
6. **Cash for the loan** = profit after tax + depreciation + interest on term loans − drawings. **DSCR** = that cash ÷ principal and interest due in the year. Loans already running are counted in it, because the same cash pays them.
7. **The average can hide a weak year.** A first or last year with few instalments shows a very high DSCR and lifts the average, so give the lowest full year beside it.
8. **A DSCR that passes only through depreciation:** the business makes no profit, and pays the loan with the money that should replace its machines. Banks ask what will happen when a machine wears out.
9. **The asset outlasts the loan.** The years left after the last instalment are the room if repayment slips.
10. **DSCR and IRR answer different questions.** DSCR: can the loan be repaid? IRR against the cost of the money: is the project worth doing?
11. **A second-hand machine** has fewer years left and no list price, so an engineer certifies its life and value, and banks ask for a larger margin.
12. **Money already spent** can sometimes be repaid from the loan, if bills and bank statements prove it and it was spent recently. Older spending is settled, and a loan against it would be cash for some other use.
13. **Land and approvals first.** A road with no land or a plant with no power connection earns nothing, so banks hold the money until the main ones are in hand.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Means of finance; financial tie-up** | Where each rupee of the cost comes from; all of it arranged. | Point 1. |
| **Cash flow available for debt service (CFADS)** | The cash in point 6. | The top of the DSCR. |
| **Commercial operation date (COD)** | The day the project starts to sell. | Repayment is planned from it, so a delay must be agreed with the bank. |
| **Door-to-door tenure** | From the first rupee released to the last instalment, the moratorium included. | It is compared with the life of the asset. |
| **Tail period** | The project's years of life after the last instalment. | Point 9. |
| **Stepped or ballooning repayment** | Instalments that rise over time; the largest ones at the end. | It helps a slow start, and leaves more to repay late. |
| **Techno-economic viability (TEV) study** | An outside expert's view of whether the project works and sells. | The bank cannot judge every technology itself. |
| **Lender's independent engineer** | An engineer who certifies the work done before each release. | The money follows the work. |
| **Cost of capital (WACC)** | The average cost of the loan and the owners' money. | The project's IRR must be above it. |

### 3.15 Security and Title
1. **Name the kind of security.** **Primary security** is what the loan pays for. **Collateral** is other property given as well. A **personal guarantee** is a person's promise to pay. **Credit guarantee cover** is a trust's promise to pay the bank a part of its loss: it protects the bank, and the borrower still owes the whole loan.
2. **Who holds the asset.** **Hypothecation:** the borrower keeps and uses it (stock, machines, vehicles). **Pledge:** the bank holds it (gold, shares). **Mortgage:** land or a building; in an **equitable mortgage** the owner deposits the title deeds with the bank.
3. **Three values.** The market value, the lower value a seller can expect to realise, and the lowest one in a forced sale. Banks lend on the second, because they would be selling without time to wait. On a larger loan two valuers work apart, and a wide gap between them calls for a third.
4. **Others come first.** Earlier loans on the property and dues that the law ranks ahead are deducted before it counts as cover.
5. **The charge is registered** (CERSAI; the Registrar of Companies for a company), so that anyone who searches sees it and the same property cannot be mortgaged twice unseen.
6. **Title is traced back through each past sale**, because one faulty sale can undo every later one.
7. **Some property is hard to sell, which is not the same as worthless.** Agricultural land is outside the SARFAESI Act, which lets a bank sell without going to court first. A plot with no marked boundary, an unapproved colony, a trust's land, a hospital or a school finds few buyers.
8. **Leasehold land:** the lease must outlast the loan, and the authority that owns the land must allow the mortgage.
9. **A second loan on the same property** has only what is left: the value, less the first loan and the margin kept for it.
10. **After the last instalment** the bank returns the title deeds and removes the charge. RBI sets the time for it, and the bank pays the borrower for a delay it causes.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Security coverage ratio** | What the security would fetch ÷ the loan. | Whether a sale would repay it. |
| **First charge, second charge, pari passu charge** | Paid first from a sale; paid from what is left; paid side by side in proportion. | It decides what the bank would really receive. |
| **Encumbrance certificate** | The registrar's list of sales and mortgages on a property. | It shows a claim the owner did not mention. |
| **Clear and marketable title** | The owner can prove ownership, and a careful buyer would accept the proof. | Only such a title can be sold. |
| **Haircut** | A part of the value left out. | Prices can fall before the sale. |
| **Lien** | The right to hold a deposit until the debt is paid. | The quickest security to use. |
| **Extension of mortgage** | The same property made to secure a new loan too. | Point 9. |
| **No-objection certificate (NOC)** | Written consent from someone with a right over the asset. | Without it, that person can stop the mortgage or the sale. |

### 3.16 Documents, and How Banks Check Them
1. **The same sales in three places.** The accounts, the GST returns and the credits in the bank statement should tell one story. Where they differ, the bank uses the lowest or asks why, so give the reason before it is asked.
2. **A credit in the account is not always a sale.** Transfers between the owner's own accounts, loans received and one-time deposits are taken out first.
3. **Firms that stand or fall together are read as one.** If one controls another, buys most of its goods or guarantees its loan, one firm's trouble reaches the other, so the bank adds their loans together.
4. **The auditor's remarks are read before the ratios.** Loans to directors, unpaid statutory dues, or an auditor who resigned can matter more than a good current ratio.
5. **Past repayment is the best guide to future repayment**, so a bank reads the credit reports of the business and of each owner and guarantor.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Credit report; commercial credit rank** | A credit bureau's record of every loan and how it was repaid; its one-figure summary for a business. | The record comes from other banks, not from the applicant. |
| **Internal rating** | The bank's own marks for the business, its trade, its figures and its owners. | It sets the rate, and sometimes the security. |
| **UDIN** | The number that proves a chartered accountant signed the document. | Accounts can be forged. |
| **Related-party transaction** | A sale, loan or payment between the owner's own firms. | It can move profit or stock without a real buyer. |
| **Group exposure** | All the loans to firms that stand or fall together. | Point 3. |
| **Surrogate income** | Income worked out from GST sales or digital receipts where there is no tax return. | Only a part is counted, because sales are not profit. |
| **Due diligence** | The bank's own checks before it decides. | It relies on what it has seen for itself. |

### 3.17 After Sanction: How the Loan is Run
1. **A sanction does not wait for ever.** The figures behind it grow old, so a loan not taken in time is checked again, and its terms can change.
2. **The bank pays the supplier or the builder directly**, then checks the bills, the machine and the site, so that the loan buys what it was given for (**end use**).
3. **Sales come into the loan account.** A cash credit limit is repaid from sales, so a bank that sees no sales in the account asks where they are going.
4. **Regular means three things:** the balance is within the lower of the limit and the drawing power, interest is paid as it is charged, and the limit is renewed on time. A healthy business can still be marked irregular because the renewal documents are late, so send them early.
5. **Trouble is graded by days.** RBI grades an overdue loan by how long it has been overdue, as a **special mention account** first and a **non-performing asset** after that. Once one loan is non-performing, the borrower's other loans at the same bank are marked so too, because the borrower is judged and not the loan.
6. **Speak to the bank before an instalment is missed**, because there are fewer choices once it is overdue.
7. **The rate has two parts.** A benchmark that moves for everyone, and the bank's spread for its costs and the borrower's risk. So a rate can rise with no fault of the borrower, and a better record is a reason to ask for a lower spread.

| Term | What it means | Why a bank looks at it |
|---|---|---|
| **Disbursement; drawdown** | The bank releasing the loan; the borrower taking a part of it. | Each release follows work done or a bill. |
| **Terms of sanction** | What the borrower agrees to do for as long as the loan runs. | A broken one lets the bank change the terms or ask for its money. |
| **Conduct of the account** | How the account has been run: limits kept, interest paid, cheques honoured. | It is the first thing read at renewal. |
| **Out of order** | A cash credit account over its limit, or with too little paid in to cover its interest, for longer than RBI allows. | It makes the loan non-performing with no EMI missed. |
| **Standard account** | One that RBI's rules do not call non-performing. It can still be a few days overdue, so banks ask for the days as well. | Only such a loan is renewed, raised or taken over in the normal way. |
| **Restructured loan** | Terms eased because the borrower could not keep the old ones. | The record stays, and the next bank will ask about it. |
| **One-time settlement** | The bank accepts less than it is owed and closes the loan. | The loan is closed, but not repaid in full. |
| **Review, renewal, enhancement** | A check of the account; the same limit for another year; a higher limit. | Each needs new figures. |
| **Bank clause in the insurance** | The insurer pays the bank first. | If the asset is lost, the loan is still covered. |
| **Escrow account** | An account that receives the income and pays the loan before the owner. | The cash reaches the loan first. |
| **Foreclosure; part-prepayment** | Closing the loan early; paying a part early. | The borrower saves interest. Whether a charge is allowed depends on the loan and the borrower. |

### 3.18 Buying or Building a Home: How the Money Is Released
* **The bank pays the seller or the builder, not the buyer**, so that the loan can only buy the home.
* **The buyer's own money goes in first.** The price, stamp duty, registration and any GST, less the loan and the money in hand, is the amount still to be arranged. A sale cannot complete while any of it is missing.
* **A house under construction is paid for stage by stage**, after an engineer has seen each stage. If all the money went out at the start and the work stopped, neither the buyer nor the bank would have a house.
* **The approved plan decides what may be built.** A floor outside it can be ordered down, so it adds cost and no value to the loan. A completion or occupancy certificate proves that the finished building follows the plan.
* **A flat not yet built has no title to mortgage.** So the buyer, the builder and the bank sign a **tripartite agreement**: the builder gives the registered deed to the bank, and cannot cancel the booking without telling it. RERA registration lets the buyer see the project's approvals and dates.
* **A rise in a floating rate** is met by a longer tenure or a higher EMI. Near retirement there are no years to add, so the EMI rises, and banks check at the start that the income could bear it.
* **Commercial real estate is a question of where repayment comes from.** If rent or the sale of property repays the loan, the loan rises and falls with property prices, so banks treat it as real estate. An owner's own factory, hotel or clinic is repaid from its trade, so it is not.

### 3.19 When the Borrower Itself Lends (an NBFC or a Microfinance Company)
* **Its stock is money lent to others**, so banks look first at how much of it is being repaid on time (**portfolio at risk** is the part with an instalment overdue).
* **Its own capital** must cover loans that go bad, so its borrowings are compared with its own funds.
* **Timing:** if its borrowings fall due before its customers repay, it runs out of cash while still in profit. That gap is the **asset-liability mismatch**, and cash kept in hand covers it.
* **The margin** between what it earns and what it pays must cover its running costs and its bad loans.

### 3.20 What Bankers Say, and What They Mean
For reading a bank's letter or a sanction note. On a page, write the middle column; on an issued report, the standard term in the tables above.

| The banker says | It means | What the borrower does |
|---|---|---|
| "The account is irregular." | The balance is over the limit or the drawing power, or interest or a document is late. | Pay in the excess, or send the document. |
| "Regularise the account." | Bring the balance back within the limit, and pay what is overdue. | Do it before the days RBI counts run out. |
| "Service the interest." | Pay each month's interest when it is charged. | Keep that amount in the account on the day. |
| "There is not enough churning." | Too few sales pass through the account. | Send the sale receipts through it. |
| "The limit has become hard-core." | The balance never comes down, so a part of it is really a long-term loan. | Ask for a term loan for that part, or bring in capital. |
| "Your figures are stretched." | Sales, or days of stock and debtors, are above what past years support. | Show the orders or the new capacity behind them. |
| "Year-end window dressing." | The balance sheet was made to look better for that one day. | Have the monthly figures ready. |
| "The ratios need support." | One is below the bank's level. | Ask which, and the gap in rupees: capital, or promoters' loans that stay, often close it. |
| "We need some more comfort." | The bank wants more security, a guarantor or proof of income. | Ask which of the three. |
| "It is a deviation." | The case misses one of the bank's own levels, so a senior officer must agree. | Ask which level, and give the reason that it is safe. |
| "What is the mitigant?" | What makes this weak point less risky? | Name the fact: an order in hand, a deposit, a co-applicant. |
| "There is no headroom." | The figure is already at its limit, so any fall breaks it. | Ask for a little less, or a longer tenure. |
| "Tie up the means." | Prove where the rest of the cost comes from. | Show the balance, the deposit or the sanction letter. |
| "The unsecured loans must be subordinated." | Promoters' loans may not be taken back before the bank is repaid. | Sign the undertaking; they then count as capital. |
| "The charge is not perfected." | The mortgage is made but not yet registered, so others cannot see it. | Ask what is pending: a document, a fee or a filing. |
| "We will ring-fence the cash flow." | This income will pay this loan first. | Expect an escrow account. |
| "It is evergreening." | A new loan is only paying the old one. | Show what the new money will buy. |
| "It is a clean loan." | No security is given. | Expect a smaller amount and a higher rate. |
| "The LC has devolved." | It was not paid on its due date, so the bank paid and it is now a loan. | Pay it in at once, and say what delayed the cash. |
| "The vintage is low." | The business, or its account, is new. | Show the owner's years in the trade. |

---

## 4. Twelve Before/After Calibration Pairs (Train-by-Example)

| # | Scenario | Ban (AI Slop / Circular-ese) | Use (ArthaGanit Standard) |
|---|---|---|---|
| 1 | **Expected rent haircut** | `Expected rent a month is counted at ₹40,000 of ₹66,667 a month.` | `Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, subject to a valuer's rent estimate.` |
| 2 | **Retirement tenure cap** | `₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. An income that stops during the loan reduces eligibility.` | `Because the loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure.` |
| 3 | **Running EMI impact** | `Loan 1: ₹10,956 a month. Closing ₹30,696 a month in existing EMIs adds ₹52,86,000.` | `If you close Personal loan 1 (₹10,956 per month) and Vehicle loan 1 (₹11,152 per month), banks no longer deduct ₹22,108 per month from your repayment capacity, so your home loan can be up to ₹25.56 lakh larger, subject to the property's LTV limit.` |
| 4 | **Foreclosure gain** | `Loan closure net benefit positive.` | `If you pay ₹7.00 lakh to close Personal loan 1 (₹15,000 per month), its EMI is no longer deducted and your home loan can be ₹17.35 lakh larger over 20 years. After paying the ₹7.00 lakh, you have ₹10.35 lakh more for the purchase, which lowers your down payment.` |
| 5 | **Short-tenure EMI** | `Loan 2 ends in 9 months.` | `Vehicle loan 1 (₹8,500 per month) has only 9 EMIs left. Most banks exclude EMIs ending within 12 months from FOIR, so you may not need to close it before applying.` |
| 6 | **Salaried bonus** | `Bonus averaged at 50% a year.` | `Your average annual bonus over the entered years is ₹2,40,000. Banks typically count 50% of a regular annual bonus, which adds ₹10,000 per month to your eligible income.` |
| 7 | **Business cash profit** | `Gross income net of tax before depreciation reckoned.` | `We add back annual depreciation (₹3.50 lakh) to your net profit because it is a non-cash expense, raising your cash profit available for EMIs.` |
| 8 | **P&L interest add-back** | `Interest added back to avoid double count.` | `Because your business P&L already deducts ₹1.80 lakh per year in loan interest, we add that interest back before deducting your full running EMIs in FOIR, so the interest is not counted twice.` |
| 9 | **Equal principal** | `Equal principal: ₹39,101 → ₹13,808/mo (−₹10.79 L).` | `Starts at ₹39,101 per month in Month 1 and drops every month to ₹13,808 in the final month (fixed principal each month, shrinking interest). Saves ₹22.71 lakh in total interest, but reduces eligible loan by ₹10.79 lakh because banks test Month 1's higher payment against FOIR.` |
| 10 | **Zero headroom stress** | `Interest rate rise: +0.0% Very low.` | `At maximum eligibility, your FOIR is already at its ceiling. Any rise in interest rate or dip in income reduces the eligible loan as shown in the stress table below.` |
| 11 | **Moratorium notional EMI** | `Holiday period interest added to principal.` | `Adding 12 months of moratorium interest to the loan raises the starting balance and shortens repayment to the remaining months, so banks test eligibility on the higher notional EMI.` |
| 12 | **Stamp duty rule** | `Left out. A loan above ₹10 lakh does not cover them.` | `Stamp duty and registration charges are paid from your own funds; RBI guidelines allow adding them to project cost only when the house cost is ₹10 lakh or less.` |

---

## 5. Automated CI Copy-Hygiene Rules

`npm run hygiene` (`scripts/copy-hygiene.mjs`, tested in `tests/copy-hygiene.test.ts`) runs in CI over the source strings, the built `dist/` pages and scripts, the finished sentences of `docs/copy/deck.txt`, every issued report, and the skills.
1. **Unit check:** `a month` and `a year` fail unless the words before or after make them the ordinary noun ("once a year", "within a month", "a year's profit"). Write `per month` / `per year`, or `/mo` in a chip.
2. **Named-loan check:** a bare `Loan 1` or `Loan 2` fails, in a string and in a template that would print one. Write the type: `Personal loan 1 (₹10,956/mo)`, `Term loan 2`, `Existing loan 1` where no type is asked.
3. **Circular-ese blocklist:** `obtention`, `extant`, `availment`, `hereinabove`, `per mensem`, `requisite margin`, `in vogue`, and the US-isms and code words of section 2's "Ban" columns.
4. **Bank-agnostic guard:** a bank's name, a bank's own scheme name, or an internal sanctioning committee's acronym fails, in the pages, the reports and the skills. The names themselves are not written here: this repo is public.
5. **Three-part check:** every callout a tool can raise is read with its figures in and must state the rule, its reason, the user's figures and the action (section 1), on the ordinary cases and on those with a figure nil, halved or tripled. A callout with a part missing fails (`calloutGaps`, `scripts/copy-rules.mjs`; `tests/copy-deck.test.ts`).
6. **The examples add up:** the worked figures in section 4 are computed again by the annuity formula at 8.45% p.a. (`tests/copy-hygiene.test.ts`). The retirement pair was corrected on 31-12-2026: 22 years instead of 30 lowers a ₹61.42 lakh loan to ₹56.29 lakh, not to ₹47.14 lakh, which would take about 14 years 7 months.
