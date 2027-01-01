# The credit notes of 01-01-2027: what was taken and what was not

Rahul sent three files made with another AI (a 1,899-line `credit-lexicon.ts`, a 105-row word list in CSV, a JSON of credit rules) and asked: "Critically analyze everything before accepting it. Use what can help us, use what is really helpful. First assess the quality, then accept it." Each was run or read against the code, the decisions and the law before anything was taken. The files themselves are not in the repo.

| Part | What the check found | Done |
|---|---|---|
| Lease rental discounting | The sum is right: ₹1,95,16,680 and an EMI of ₹3,24,000, the same by a month-by-month balance. The method is the one Rahul set in D-POL-69. But margins were filled in by a tenant category with no source, a missing rate came back as "ineligible", and flags blocked the loan | Written afresh: `engine/lrd.ts`, with a second computation. A missing fact is asked for, margins are the borrower's, nothing blocks |
| The slop linter | Run over 86,136 strings of our source and 1,776 finished notes it found nothing, and it missed 4 of 8 sales lines written to test it, because it looks for whole phrases. Ours already held 10 of its 19 phrases | The words its other 9 turn on are in `STOCK` (`scripts/slop.mjs`), and every string of the source is read for the whole list on each `npm test` |
| The word list | Most of the 105 terms are in the reference in plainer words. The list breaks our own rules in places ("lender", "sized", "unlocks") | The missing subjects are in the reference: takeover (3.9), letters of credit and bank guarantees (3.10), two rows of terms |
| Takeover and LC or BG functions | One lender's numbers written as if every bank had them (2 years' standard conduct, 6 EMIs, a 30% cap on extra loan, 9 times net owned funds). Missing facts pass quietly. The brief calls two of the checks blockers; the code passes them. No page or planned row uses them | Not taken as code. The reasons are in the reference, with no numbers |
| "12-month claim period is a statutory floor" | Wrong. Delhi High Court, W.P.(C) 7677/2019, 28-07-2021, paras 48 and 49: section 28 "does not deal with the said claim period" | The right rule is in 3.10 |
| Income-tax sections | Those of the 1961 Act; our pages use the 2025 Act for tax year 2026-27 | Not taken |
| A new "canonical" source in CLAUDE.md | The reference is already that (rule 12a). A second one would drift from it | One line in `docs/DESK-ROLLOUT.md` points the coming desks at the reference |

## Open, for Rahul
1. **Where the numbers came from.** None of the three files names a source or a date, and much of it reads like one lender's credit policy. Rule 19 keeps such material out of this public repo, so the files stay out until Rahul says where the numbers are from.
2. **The 75-second script** the note offers to wire into the film was not in the files.
3. **The worked case** is model-worked until Rahul confirms it.
