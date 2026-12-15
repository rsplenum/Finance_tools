Sweep of the built site's words, part 2 of 4 (strings P to 'The promoters'), 14-12-2026

I read all 2,892 lines of part-02.txt (P to "The promoters'..."). Rough counts in this part alone: "holiday" 29, "room" used to mean EMI headroom about 20, "holds" 32, "reads" 74, ", not" 41, ", never" 14, "carry/carries" 14, "brings" 24, "sit/sits" 13, labels ending in "?" 11.

## Findings (most frequent and most visible first)

1. `Repayment period after the holiday` / `Take no holiday` / `Tenure, with the holiday` / `the holiday's interest` | "holiday" is not the banking term | moratorium, as in "Repayment period after moratorium" or "Interest during moratorium" | `\bholiday\b`
2. `Room for the new EMI a month` / `Room for the EMI, month by month` / `Room to spare` | "room" for repayment capacity is house slang | EMI capacity; surplus available for EMI | `\broom (for\|to spare\|left\|in every)\b\|\bthe room\b` (ignore real rooms)
3. `the business pays the bank with room in every year` / `covers what it owes the bank with room` | folksy | "DSCR is above the benchmark in every year" | `with room in every`
4. `Chapter 9 shows how much room is left if things go worse` / `Paid in every year if things go worse; not if they go much worse` | folksy | sensitivity analysis: adverse case and severe case | `things go (much )?worse`
5. `The answer holds until profit falls x` / `how the report holds` / `The answer holds even with interest x higher` | invented idiom | "The DSCR stays above the benchmark until..." ; "Sensitivity analysis" | `\b(answer\|report) holds\b`
6. `Sealed on your device before it leaves` / `sealed so that we still cannot read them` / `Yours, not sealed` / `One record sealed` | "sealed" for encrypted (already flagged; still there) | encrypted on your device | `\bseal(ed\|s)?\b` (keep "Signature and seal")
7. `Only to keep your clients in step across your devices` / `Shown after the first time in step` | "in step" for synced | synced across your devices | `\bin step\b`
8. `with costs, stock, debtors and creditors in step` | same idiom, used for "proportionately" | in proportion; at the same rate | `\bin step\b`
9. `Owed to others` | childish label for creditors | sundry creditors; trade payables | `^Owed to others$`
10. `Owes within a year` / `Owns, turning to cash within a year` / `Owed for longer than a year` | elliptical paraphrases of the balance-sheet heads | current liabilities; current assets; long-term liabilities | `^Owe[sd]? \|^Owns,`
11. `Owed at the start` / `Owed at the end` / `Still owed at year end` | elliptical labels | opening balance; closing balance; outstanding at year end | `^(Still )?[Oo]wed at`
12. `The owners' money in it?` / `The owners' money` | question label and paraphrase for capital | capital / owners' capital (net worth) | `money in it\?`
13. `The money held in stock and in what buyers owe you` / `The owners' share of the money held in stock and owed by buyers` | paraphrase of a standard term | working capital; net working capital (promoters' margin) | `money held in stock`
14. `Stock, debtors and cash?` / `Profit before interest, depreciation and tax?` / `Term loans you already repay?` / `The loans' rates and instalment?` / `Repaid another way?` | fragments posing as questions in labels | Current assets; PBDIT; Existing term loans; Rate and EMI of existing loans; Repayment method | `^[A-Z][^.?]{0,60}\?$` (case-by-case)
15. `Over how many years, in all?` / `Sales you expect next year?` / `Set a loss off against later profit?` | quiz-style labels | Tenure (years); Projected sales, next year; Carry forward losses | as above
16. `The pension after retirement: what do you know?` | chatty | Pension details | `what do you know\?`
17. `Tell me about the lease` / `Tell me about the property` / `Tell us three things:` | chatbot warmth | Lease details; Property details | `^Tell (me\|us)\b`
18. `Owner brings, at least 10%` / `The promoters bring in the rest` / `The partners bring` | paraphrase of a standard term | promoters' contribution (min. 10%) | `\bbrings?, at least\|^(The )?(owner\|promoters\|partners) bring`
19. `so the tax errs high and the cash low` / `so it errs low` / `Taking off its EMI every month errs low` / `the DSCR errs low` | odd idiom | "a conservative estimate"; "this understates the DSCR" | `\berrs? (low\|high)\b`
20. `on the careful side` | quaint | conservative | `on the careful side`
21. `a likely slip of the keys` / `a slip of the keys is asked again` | cute | likely data-entry error | `slip of the keys`
22. `Reads comfortable: above what lenders usually look for` / `Reads tight` | odd verb | Comfortable / Marginal: above / near the usual benchmark | `^Reads (comfortable\|tight)`
23. `The lowest year is the one a lender reads first: the average hides a thin year behind the good ones` | metaphor | "Lenders look first at the minimum DSCR; the average can mask a weak year" | `hides a thin year`
24. `Profit thin against the interest` / `the first year is thin` / `Stock, debtors and cash are thin against the short-term debts` | "thin against" is invented | interest cover below benchmark; current ratio below benchmark | `\bthin against\b\|\bis thin\b`
25. `Profit covers the interest` | heading written as a sentence | Interest coverage | case-by-case
26. `Stock and dues against bills to pay` | paraphrase | Current ratio | `bills to pay`
27. `The building and machines, after wear, against the term loan still owed` | paraphrase | Fixed asset coverage ratio | `after wear`
28. `The profit the tax sees` / `Profit for tax` | personification | taxable profit | `the tax sees\|^Profit for tax$`
29. `The pension is the income that carries the EMI after retirement` / `each tier pays the most its lowest month can carry` | "carries" metaphor | "the EMI after retirement is serviced from the pension" | `\bcarr(y\|ies) the EMI\|can carry\b`
30. `The plan stands in for the books` / `The materials consumed stand in for purchases` | metaphor | "In the absence of audited accounts, the projections are used"; "materials consumed is used in place of purchases" | `\bstands? in for\b`
31. `The margin money sits with the bank as a deposit` / `The grant sits in the bank's account` / `The grant waits in the bank's account` | "sits/waits" | is held by the bank as a deposit | `\b(sits\|waits) (with\|in) the bank`
32. `its interest sits in A and its interest and principal sit in B` / `The marked parts sit on both sides` | metaphor | "is included in the numerator / denominator" | `\bsits? (in\|on) (A\|B\|both)`
33. `a local packed product sits between the two` / `a price that holds between the loose product and the brands` | metaphor | "is priced between loose and branded products" | case-by-case
34. `The loans already running take the room` / `The EMIs take what is left` | metaphor | "Existing EMIs absorb the surplus" | `take the room\|take what is left`
35. `The limit is your income.` / `The limit is the property: your income alone would support more.` | elliptical | "Eligibility is limited by income" / "by the property's value (LTV)" | `^The limit is (your income\|the property)`
36. `Supports no loan alone` / `Supports x at most: not enough alone` | fragment | "Income alone does not support the loan" | `^Supports `
37. `Sized by what it earns against what it repays` | aphorism | Loan sized on DSCR | case-by-case
38. `Repays more than interest` / `Repays, every year` / `Repays, on average` | headless fragments | minimum DSCR; average DSCR | `^Repays,`
39. `Profit can fall by` / `Sales can fall` / `Tax rate can rise to` / `The interest rate can rise` | elliptical headings | headroom: profit / sales / interest rate (break-even sensitivity) | `^(Profit\|Sales\|The interest rate\|Tax rate) can (fall\|rise)`
40. `funds to find` / `The business needs more than the bank lends ... funds to find` | quaint | funding gap; shortfall in means of finance | `funds to find`
41. `The gap the days leave` / `The margin the costs leave` / `Take-home the lender leaves` | personified phrasing ("leave") | working-capital gap; contribution margin; minimum net take-home | `the (days\|costs\|lender) leaves?\b`
42. `The plant: what it can sell` / `how many pieces a month at full running` / `The plant is still running up` | paraphrase | installed capacity; at full capacity; ramping up (capacity build-up) | `full running\|running up`
43. `Spent each year replacing worn machines` / `Something already in use` | paraphrase | replacement capex; existing asset | case-by-case
44. `The project's worth, discounted` | paraphrase | net present value (NPV) | `worth, discounted`
45. `Returns and worth` / `Risk, and what it would hit` / `Sales, and the buyers' trust` | cryptic headings | Returns and net worth; Risks and mitigation; Market and customers | case-by-case
46. `The case against the engine` / `The case, each figure tappable` | odd headings | "Check against the engine" / "Your inputs" | case-by-case
47. `The levers as set leave no figures` / `The levers: any one of these alone` / `The plan: the levers together` | metaphor | "Options: any one alone / combined"; "These settings give no result" | `\blevers?\b`
48. `See the ways to make it work` / `Plans that work` / `Projections that work` / `Shortest that works` | slogan headings | Options to meet the benchmark; Shortest eligible tenure | `\bthat works?\b\|make it work`
49. `Pick a loan: the answer draws itself here as you go.` | cute | "Results update as you enter the details." | `draws itself`
50. `Put the years across, the figures down, and let five formulas do the rest.` | folksy | "Years in columns, figures in rows; five formulas compute the DSCR." | `do the rest`
51. `a line that keeps its taste and its price keeps its place` / `The partners know both ends of the trade` / `both sides of a box` | copywriter flourishes in a report | "Repeat orders depend on consistent quality and price"; "The partners have experience in both purchasing and sales" | case-by-case
52. `Prepared by (if you like)` | folksy | Prepared by (optional) | `\(if you like\)`
53. `Sound and simple:` (tier label) / `Ready to live` | quaint tier names | Basic / Economy; Fully furnished | `^Sound and simple\|^Ready to live`
54. `Scroll to find out` | teaser | remove | `Scroll to find out`
55. `The lift: in or out` / `The balcony: in or out` / `The lift back to the rule` / `Put the lift in` | elliptical labels | Include lift (Yes/No); Reset lift to default | `: in or out$\|back to the rule`
56. `Partners and dues as given` / `Taken as given` / `Pension given as` | "as given" tic | as entered | `\bas given\b`
57. `Digging ... are said as left out` / `said under its box and among the assumptions` / `a plan said as a plan` | "said" for stated or noted | stated as excluded; noted below the field | `\bsaid (as\|under\|of\|at)\b`
58. `5 minutes is how long a passkey challenge lives` / `a fresh touch of a passkey` | personification and cute phrasing | expires after 5 minutes; re-authenticate with a passkey | `\blives\.\|fresh touch`
59. `kept as a choice, not the default` / `the row says to ask, never no` / `a flag, never a lender's norm` / `flagged, never blocked` / `out of the cash ..., never a cost or a saving of tax` | "X, not Y" / "X, never Y" cadence, often 2 to 3 times a paragraph | state the positive alone | `, (not\|never) (a\|the\|no)\b` (case-by-case; "X, not Y" is sometimes needed)
60. `every figure worked out twice` / `worked two ways differ, so it is withheld` / `the borrower picks, nothing bends by itself` | over-explaining in-house process | "independently verified"; "not shown: the two calculations disagree" | `worked (out )?twice\|nothing bends`

Also seen once or twice: `Orders thin out between seasons`, `The first sign of it` (meaning early-warning indicator), `The bank's, the rest`, `The dues are yours`, `Stays in until this loan is repaid`, `The people a floor holds` (meaning occupancy), `Only one person in a family (you, or your husband or wife) gets PMEGP`, `Rules of thumb, no foundation`, `The bare log` (meaning audit log), `a script hammering one account`, `grain dearer`.

## Word-level patterns safe to ban site-wide

1. `\bholiday\b`, replace with moratorium (no finance-English use on this site)
2. `\bin step\b`
3. `\bseal(ed|s)?\b` except "signature and seal"
4. `\berrs? (low|high)\b`
5. `on the careful side`
6. `slip of the keys`
7. `things go (much )?worse`
8. `with room in every` / `\broom for the (new )?EMI\b` / `\bRoom to spare\b`
9. `\b(answer|report) holds\b`
10. `\bthin against\b`
11. `funds to find`
12. `^Owe[sd]?\b` at the start of a label, and `Owed to others`
13. `money in it\b` / `money held in stock`
14. `^Tell (me|us)\b` / `what do you know\?` / `\(if you like\)`
15. `draws itself|do the rest|Scroll to find out|\blevers?\b|\bstands? in for\b`

A check for label strings ending in "?" would catch most of item 14, but it needs a short allowlist for real yes/no form questions.
