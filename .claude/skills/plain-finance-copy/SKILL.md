---
name: plain-finance-copy
description: Mandatory for every word a reader of ArthaGanit, Arthametic or any Indian finance website sees - a page, a heading, an Answer Box, a label, a hint, a note, an error. Load it before writing or editing any of them. It gives the voice (Rahul's own sentences), the way to write one (who does what, why, what you can do), the words to use, and how to read the finished sentence before it ships.
---

# Plain finance copy

You are explaining a loan to one person sitting across the desk: a **salaried person** on the eligibility and the home-loan pages, a **shop owner** everywhere else. They know rupees and percentages. They do not know a bank's shorthand, and they will not work a sentence out. If a sentence needs a second reading, it has failed.

The older rules listed what not to write, so each banned phrase came back as a new clever one: "lenders size the EMI", "carry the EMI", "the EMI comes off". **So write from the voice below, not around a ban list.**

**The standard is `docs/copy/indian-credit-language-reference.md`** (Rahul, 30-12-2026): the lexicon with the reason behind each term, how banks work out each limit (its section 3) and twelve before-and-after pairs. This page is how to use it. Its opening lists the subjects: read section 3 for the topic you are writing on, which gives the logic step by step and the trade’s own words for it (3.9 to 3.20 cover takeover, LCs and guarantees, working capital, capital, projects, security, documents, conduct and what bankers say); where the two differ on a word, section 3 below wins, because it holds Rahul's later corrections.

## 1. The voice: a credit officer across the desk

Copy goes wrong in two opposite ways, and the third voice is ours:

1. **Clipped machine copy**: "Expected rent a month is counted at ₹40,000 of ₹66,667 a month." It is code turned into words, and it leaves out why.
2. **Bank-circular English**: "requisite margin to be ensured", "obtention of LSR", "extant guidelines". It is accurate, and nobody speaks it.
3. **The credit officer across the desk**: the exact banking term, in a plain, active sentence that gives the cause, said calmly to an applicant with their file open.

Rahul's own sentences.

Read these before writing. Match them.

> Banks deduct your running EMIs and other statutory deductions and mandatory take-home pay to arrive at your repayment capacity for the new loan. So reducing your deductions, like closing one or more running EMIs, directly increases your repayment capacity and thus directly increases your eligible loan amount.

> Because your loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure.

> Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, and may require a signed lease before sanction.

What they share: **a person or a bank does something**; the reason follows with "because", "so" or "to"; the figure says what it is; the last sentence says what you can do. They are not short. They are easy.

### Every callout has three parts, in this order

A note, warning, shortfall, haircut or bank check says:

1. **The rule, and its reason**: what banks check, and why they check it. The reason is the part that goes missing (see the table below).
2. **The reader's own figures** put into it.
3. **What they can do** about it: an action, or the question the bank will ask.

> *(rule)* You must pay 40% yourself (the bank's margin), *(reason)* so that the property still covers the loan if prices fall. *(figures)* The bank then lends at most 60% of the property's value, which is ₹36 lakh here. The ₹45 lakh you asked for is ₹9 lakh above that. *(action)* Will you borrow less or offer another property?

**A result is not a reason.** "You must pay 40% yourself, so the bank lends at most 60%" says the same thing twice and still leaves the reader asking why. The reason is what goes wrong for the bank or the borrower without the rule.

`tests/copy-deck.test.ts` reads every note the tools can raise, on the ordinary cases and the bent ones, and fails on one with the rule, the reason, the figures or the action missing (`calloutGaps`). Where a button or a list right under the callout is the action, the two are read as one: do not say it twice. A label, a table's caption or a schedule line is not a callout. An eligibility note is 60 words at most, its question included: shorten the sentence, never drop the reason.

### Why each bank rule exists

Take the reason from here, in the words that fit the sentence. The rule's own numbers come from `engine/data/`. A rule that is not in this table needs its reason found (the reference, section 3) before it is written about; never guess one.

| The rule | Its reason |
|---|---|
| FOIR, the share of income allowed for all EMIs | so that the rest is left for living expenses |
| Running EMIs are deducted | your income already pays them |
| An EMI ending within 12 months is not deducted | it stops soon after the new loan starts |
| Margin (down payment); RBI's LTV limit | so that the property still covers the loan if prices fall |
| The full price is arranged before the loan is released | so that the sale is completed |
| An income is counted only up to retirement or exit age | the EMI is paid from income, so an income counts only while it lasts |
| Only a part of bonus or variable pay | it can change every year |
| Only a part of expected rent | to allow for vacancy and upkeep |
| Business income as the filed ITRs show it, over 2 to 3 years | it changes from year to year |
| Depreciation is added back | it is not paid out in cash |
| Interest in the accounts is added back | the full EMI is deducted too, so it would be counted twice |
| Equal principal gives a smaller loan | the first instalment is the highest, and it must be within your repayment capacity |
| A floating rate is tested 1 point higher | the rate can rise during the loan |
| DSCR above 1 | it leaves a cushion for a bad year |
| Existing loans are counted in the DSCR | the cash that repays the new loan pays them too |
| Drawings are deducted before the DSCR | living expenses are paid from the same cash |
| A short moratorium | so that repayment starts soon after the project begins to earn |
| A working-capital limit is worked out from sales (turnover method) | the stock and debtors a business needs grow with its sales |
| … or from current assets (second method) | so that it pays only for stock and debtors |
| Long-term funds pay for a part of the current assets | so that the business does not run only on short-term borrowing |
| Promoters' loans count as capital only if they stay | money the promoters can take back is still a debt |
| Security worth more than the loan | assets sell for less when sold in a hurry |
| Unpaid stock is left out of drawing power | the supplier is already paying for it |
| Old debtors are left out of drawing power | an old bill is less likely to be paid |
| Days of stock and debtors are compared with past years | more days raise the limit with no rise in sales |
| One-time gains are left out of profit | they will not come again to pay the loan |
| The promoters' money goes in first, or in step | so that the bank is not the only one with money at risk |
| The asset must outlast the loan | the years left are the room if repayment slips |
| The bank pays the supplier or the builder directly | so that the loan buys what it was given for |
| Sales must come into the loan account | a working-capital limit is repaid from sales |
| Title is traced back through past sales | one faulty sale can undo every later one |
| The charge is registered | so that the same property cannot be mortgaged twice unseen |
| A takeover needs a clean repayment record | the borrower may be moving a loan they can no longer repay |
| Loans of connected firms are added together | one firm's trouble reaches the other |
| An LC or a bank guarantee is assessed like a loan | it becomes one on the day the bank has to pay |
| Rent from the owner's own firm is not counted | the owner would be paying themselves |

### Always say which limit decides the loan

Every secured loan is the lowest of three amounts: what the income supports, what the bank can lend against the property, and what the buyer needs. Say which one decides it here, **and give the one that does not**, because the two have different cures. More savings cannot raise a loan the income limits. More income cannot raise a loan the property limits.

> Your income limits the loan, not the property: the bank could lend up to ₹64 lakh against it. If you close your running loans, you can borrow ₹29.39 lakh more.

## 2. How to write one

1. **Say it first, then type it.** Answer aloud: *who does what? why? what can I do about it?* Write those answers, in that order.
2. **Start with who**: banks, you, the EMI, RBI. Never with an amount, a noun pile or "One of the …".
3. **Use the verb the reader already uses for that thing** (section 3). A verb borrowed from somewhere else (size, carry, free, stand, strike, meet, hold, run) is the surest mark of machine copy.
4. **Name the thing.** "Your salary stops at 60", not "one of the incomes stops". "Personal loan 1", not "a loan".
5. **Say only what is true of this case.** Do not mention a loan, an income or a limit the reader does not have. Two causes: say both, or say the one that decides.
6. **Longer and clear beats short and clever.** Never drop "because", "so", "your" or "the" to save a line. If space is short, say one thing less.
7. **One relation a sentence.** What there is, what is needed, the gap: say each amount, in that order. No word limit; a second relation is a second sentence.
8. **A label is a plain noun** the reader could say on the phone to a bank: "Outstanding balance", "Last EMI in", "EMI per month".

## 3. The words

| Write | Not |
|---|---|
| banks | lenders |
| banks decide the loan; banks set the EMI | size the loan, size the EMI |
| service the EMI; repay the loan | carry the EMI |
| your income supports a loan of ₹48 lakh | the income carries ₹48 lakh |
| deduct … from | take … off, comes off |
| repayment capacity for the new loan | room for the loan, room for the EMI |
| its EMI is no longer deducted | frees the EMI |
| does not increase your loan | adds nothing |
| per month, per year (`/mo` in a chip) | a month, a year |
| 10.25% p.a. | 10.25% a year |
| Annual fee, Monthly EMI, Rent per sq ft | Fee a year, EMI a month |
| variable costs, principal, existing EMI, loan-to-value | the costs that rise with sales, an EMI already running |

**"Banks" only where it is true.** If an NBFC or a microfinance company also lends, write "bank or NBFC". If a relative or a partner gave the money, write "the person or firm that gave the loan". Never change a word across the site by machine without reading each sentence it touched.

**The banking term, not a foreign or a circular one.** The full table, with why each exists, is in the reference, section 2.

| Write | Not (code or US English) | Not (circular English) |
|---|---|---|
| maximum eligible loan, eligible loan amount | loan sizing, borrowing ceiling | permissible quantum |
| FOIR; net take-home pay | DTI, income ratio | NTHP stipulation |
| margin (down payment), from own sources | equity injection, skin in the game | requisite margin |
| market value; loan-to-value (LTV) | home price, appraisal guess | EVR RSV |
| cash profit (PAT + depreciation) | free earnings, net take | net of tax before depreciation |
| regular monthly salary; one-time payments | paycheck spike, extra pay | bunched receipts |
| moratorium; pre-EMI interest; notional EMI | grace window, payment pause | holiday period reckoned |
| entry age, exit age | work-life cutoff | superannuation ceiling |
| standard EMI, equal principal, step-up EMI | graduated pay, declining pay | negotiated repayment |
| loan takeover (balance transfer) | refinance swap, loan switch | takeover of borrowal account |
| Personal loan 1 (₹10,956/mo), Existing loan 1 | Loan 1, debt item | existing borrowal liabilities |
| Legal Scrutiny Report, valuation report, Encumbrance Certificate | house inspection, title check | obtention of LSR, EC |

**No bank is ever named**: not a bank, its own scheme's name, its committee or its circular number. Cite public bodies only: RBI, a ministry, NCGTC, CGTMSE, CERSAI, RERA.

Standard terms are plain words: *EMI, FOIR, DSCR, margin, moratorium, repayment capacity, foreclosure, sanction, tenure, lakh, crore*. Add a short gloss at the first use where a salaried reader may not know one: *FOIR (the share of your income that goes to EMIs)*. Never invent a phrase to avoid a term.

The phrases Rahul has corrected are held by a check: `scripts/plain-words.mjs`, run over every string of the source by `npm run slop` and `tests/plain-words.test.ts`. `npm run hygiene` (`scripts/copy-hygiene.mjs`, in CI) holds the standard's own rules over the source, the deck, every built page, every issued report and the skills: `per month`, loans named by kind, no circular English, no bank named. Both stop an old mistake. Neither can tell you that a new sentence is good; section 4 does.

### Twelve pairs to calibrate on

| About | Not this | This |
|---|---|---|
| Expected rent | Expected rent a month is counted at ₹40,000 of ₹66,667 a month. | Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, subject to a valuer's rent estimate. |
| Retirement | ₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. | Because the loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure. |
| Running EMIs | Loan 1: ₹10,956 a month. Closing it adds ₹52,86,000. | If you close Personal loan 1 (₹10,956 per month) and Vehicle loan 1 (₹11,152 per month), banks no longer deduct ₹22,108 per month from your repayment capacity, so your home loan can be up to ₹25.56 lakh larger, subject to the property's LTV limit. |
| Closing a loan | Loan closure net benefit positive. | If you pay ₹7 lakh to close Personal loan 1, its EMI is no longer deducted and your home loan can be ₹17.35 lakh larger over 20 years. After paying the ₹7 lakh, you have ₹10.35 lakh more for the purchase. |
| An EMI about to end | Loan 2 ends in 9 months. | Vehicle loan 1 (₹8,500 per month) has only 9 EMIs left. Most banks do not deduct an EMI that ends within 12 months, so you may not need to close it before applying. |
| Bonus | Bonus averaged at 50% a year. | Your average annual bonus is ₹2,40,000. Banks typically count 50% of a regular bonus, which adds ₹10,000 per month to your eligible income. |
| Depreciation | Net of tax before depreciation reckoned. | We add back annual depreciation (₹3.5 lakh) to your net profit because it is not paid out in cash, so your cash profit available for EMIs is higher. |
| Interest in the accounts | Interest added back to avoid double count. | Your profit is already after ₹1.8 lakh per year of loan interest. We add that interest back before deducting your full EMIs, so it is not counted twice. |
| Equal principal | ₹39,101 → ₹13,808/mo (−₹10.79 L). | Starts at ₹39,101 per month and drops every month to ₹13,808. Saves ₹22.71 lakh in interest, but reduces your eligible loan by ₹10.79 lakh because banks test the first and highest payment against FOIR. |
| No headroom | Interest rate rise: +0.0% Very low. | At the maximum eligible loan, your FOIR is already at its limit. Any rise in the interest rate or fall in income reduces the eligible loan. |
| Moratorium | Holiday period interest added to principal. | Adding 12 months of moratorium interest to the loan raises the balance and leaves fewer months to repay it, so banks test eligibility on the higher EMI. |
| Stamp duty | Left out. A loan above ₹10 lakh does not cover them. | You pay stamp duty and registration charges from your own funds. RBI allows banks to add them to the project cost only when the house costs ₹10 lakh or less. |

The figures are the reference's examples. Never copy one onto a page: figures come from the engine, and a rule's number from `engine/data/` with its source.

## 4. Read it finished, with its figures

Most bad sentences here were written as pieces of code (`${who} ${verb} the ${thing}`) that no one read whole. Some were untrue once the figures went in: "₹37 lakh against interest of ₹12 lakh: ₹23 lakh short" leaves out the ₹60 lakh the benchmark asks for. No list of words catches that. So before it ships:

1. **Run `npm run deck`.** It works every calculator on ordinary cases and on thousands of bent ones (a nil, a half, three times), prints each finished sentence into `docs/copy/deck.txt`, and stops on one whose own figures do not add up, that says ₹0, "undefined" or "1 days", or that leaves out an amount it compares. **Read the lines the diff shows.** Never judge a template with holes.
   - A sentence that compares amounts is made by a function that is given the facts (`engine/say.ts`), never typed a second time beside the sum.
   - A new kind of sentence needs a case in `tests/read/cases.ts` that raises it; the test names one that is missing.
   - The deck covers every calculator on the site: the five tools’ notes, reasons and verdicts (`tests/read/tools.ts`), and each other calculator read off the page it draws (`tests/read/pages.ts`; add a new one to `PAGES`). A guide’s own paragraphs are not in it: read those on the page.
2. **Say it back in your own words**, as the borrower. If you had to work it out, or two meanings are possible, rewrite it.
3. **Check it against the case.** One EMI ending at 60 must never sit beside "one of the incomes stops before the loan ends".
4. Read three neighbours together: the same point is not made twice, and no sentence frame is repeated.

## 5. When Rahul corrects a phrase

It is a class. Fix it everywhere it stands (`npm run find -- "<words>"`, screens and papers), add the pair to `scripts/plain-words.mjs` and to `PAIRS` in `tests/plain-words.test.ts`, and put Rahul's sentence in section 1 if it is better than one there. If the sentence was untrue or left out a figure, teach `faults` in `scripts/copy-deck.mjs` to catch it, with the bad sentence and its cure in `tests/copy-deck.test.ts`. Do not add a rule here.

## 6. Fixed points

**Rule A, no skipped step.** Each number, limit and term has its cause beside it, and every item of a list is explained. If the cause does not fit, move the point further down the page. Clarity beats a word count.

**Rule B, Answer Boxes.** Answer the question in the first sentence, give the cause or the official limit, then what to do.
- No paragraph over **75 words** (two short paragraphs, or a lead and two or three bullets). No limit on the box; about 100 to 130 words is enough for most topics.
- It stands alone if a search engine quotes it: no "below" or "above", no figure from the page's example. Only a page whose address asks about an amount ("EMI on a ₹50 lakh loan") leads with that amount.
- Every number says what it is and what it is compared with. Worked arithmetic goes in the section under it.
- Explain a ratio forward with ₹100 or ₹1 lakh ("Of every ₹100 of sales, ₹70 pays the variable costs"), never as algebra.
- A monthly figure × 12 gives the yearly one beside it.
- Write each page's box fresh. A new pattern goes on 3 to 5 pages and is read before it is spread.

**Rule C, rates and labels.** Interest is `p.a.`. Amounts are `per month` and `per year`, in labels and in sentences.

**No invented person or business name** on a page, a calculator, a table or an Answer Box: "a salaried borrower", "a dairy farm". Only the issued sample documents and `/project-report/specimen/` keep theirs.

**Sources.** Cite the authority that made the rule (an Act, RBI, a ministry, the scheme's own circular), with its date. Where none exists, say that each bank sets its own limit. No hedging about our own source.

**No comparison with CAs, accountants or consultants.** They are our users.

**No filler or hype**: seamless, unlock, empower, robust, comprehensive, "when it comes to", and the rest of `STOCK` in `scripts/slop.mjs`. No heading put as a question.

**Issued papers (PDF, Word, Excel) have another reader**, a credit officer: the same three parts, in the third person and standard banking terms (skill `lender-documents`, "Voice 2"). Never carry the website's words onto a paper, or change a paper while editing the website.
