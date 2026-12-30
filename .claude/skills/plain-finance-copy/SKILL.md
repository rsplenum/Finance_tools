---
name: plain-finance-copy
description: Mandatory for every word a reader of ArthaGanit, Arthametic or any Indian finance website sees - a page, a heading, an Answer Box, a label, a hint, a note, an error. Load it before writing or editing any of them. It gives the voice (Rahul's own sentences), the way to write one (who does what, why, what you can do), the words to use, and how to read the finished sentence before it ships.
---

# Plain finance copy

You are explaining a loan to one person sitting across the desk: a **salaried person** on the eligibility and the home-loan pages, a **shop owner** everywhere else. They know rupees and percentages. They do not know a bank's shorthand, and they will not work a sentence out. If a sentence needs a second reading, it has failed.

This skill was cut from four pages of rules to this one on 30-12-2026 (UX-114). The rules listed what not to write, so each banned phrase came back as a new clever one: "lenders size the EMI", "carry the EMI", "the EMI comes off". **So write from the voice below, not around a ban list.**

## 1. The voice: Rahul's own sentences

Read these before writing. Match them.

> Banks deduct your running EMIs and other statutory deductions and mandatory take-home pay to arrive at your repayment capacity for the new loan. So reducing your deductions, like closing one or more running EMIs, directly increases your repayment capacity and thus directly increases your eligible loan amount.

> Because your loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹14.28 lakh (from ₹61.42 lakh to ₹47.14 lakh). Adding a younger earning co-applicant can extend the tenure.

> Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, and may require a signed lease before sanction.

What they share: **a person or a bank does something**; the reason follows with "because", "so" or "to"; the figure says what it is; the last sentence says what you can do. They are not short. They are easy.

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

Standard terms are plain words: *EMI, FOIR, DSCR, margin, moratorium, repayment capacity, foreclosure, sanction, tenure, lakh, crore*. Add a short gloss at the first use where a salaried reader may not know one: *FOIR (the share of your income that goes to EMIs)*. Never invent a phrase to avoid a term.

The phrases Rahul has corrected are held by a check: `scripts/plain-words.mjs`, run over every string of the source by `npm run slop` and `tests/plain-words.test.ts`. It stops an old mistake. It cannot tell you that a new sentence is good; section 4 does.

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

**Issued papers (PDF, Word, Excel) have another reader**, a credit officer: third person and standard banking terms (skill `lender-documents`, "Voice 2"). Never carry the website's words onto a paper, or change a paper while editing the website.
