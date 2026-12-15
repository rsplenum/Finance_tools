Sweep of the built site's words, part 0 of 4 (strings from digits to 'DSCR8'), 14-12-2026

I read all 2,778 lines of /tmp/claude-0/s/028815641712/scratchpad/part-00.txt and edited nothing. I skipped PDF and XML code, the regexes, the product lists and the quoted rules. The file ends at "DSCR8 A6", so it covers entries from digits through "D".

**Findings** (most visible first: headings, labels, account text, then running prose)

1. `keeps your clients in step on your own devices` (×3, also "in step across a person's devices") | invented idiom | "keeps your clients synced across your devices" | `\bin step\b`
2. `sealed so we cannot read them` / `Accounts and the sealed workspace` / `sealed on the device with a key` | "sealed" used for encrypted | "encrypted on your device; we cannot read it" | `\bsealed (so|on|workspace|with)\b`. The bare word also appears in construction text ("edges sealed").
3. `1. Can the business repay the loan?` / `8 Can the business repay the loan?` / `Can your business repay the loan?` / `Can your business support this loan?` / `Can it repay?` | a question used as a chapter heading | "Repayment capacity (DSCR)" | `^(\d+\.?\s+)?Can (the|your|this|it)\b.*\?$`
4. `Can the business pay what it owes, this year and over the loan` | a question heading with no question mark | "Liquidity and solvency" | `^Can the business\b`
5. `10 What could go wrong, and what is done about it` | folksy chapter title | "Risks and mitigants" | `What could go wrong`
6. `2 What it will do / make, and why here and now` | folksy | "Nature of the project and its rationale" | `why here and now`
7. `3 Who will buy, and at what price` | "Market and pricing" | `^\d* ?Who will buy`
8. `6 What it costs and how it is paid for` | the standard term exists and is used elsewhere | "Cost of the project and means of finance" | `how it is paid for`
9. `11 What the figures assume` | "Key assumptions" | `What the figures assume`
10. `12 What is still to be done, and the declaration` | "Pending approvals and declaration" | case-by-case
11. `4 How the unit will work` / `5 From the loan to the first sale` / `1 Who will run the business` | essay-style titles | "Process and operations" / "Implementation schedule" / "Promoters and management" | case-by-case
12. `2. If things go worse` / `9 If things go worse` / `its cases of things going worse` | folksy | "Sensitivity analysis" / "Stress scenarios" | `things go(ing)? worse`
13. `And the limit you have today?` / `And the loans in those accounts?` / `And the working capital?` / `And the year ahead?` / `And what it cost to run?` | elliptical "And …?" fragments used as labels | "Existing working-capital limit", "Loans outstanding", "Working capital", "Next year (projected)", "Operating costs" | `^And\b[^?]*\?$`
14. `An annual bonus?` / `A salary or commission as well?` / `A business of your own as well? Its net profit before tax` | fragments as field labels | "Annual bonus (if any)", "Salary or commission", "Business income: net profit before tax" | `as well\?|^(A|An) [^.?]{0,30}\?$`
15. `Any loans running now?` / `Are any loans running now?` / `Another income that can be proved?` / `Anything more about the business?` | chatty labels | "Existing loans", "Other verifiable income", "Additional information" | case-by-case
16. `A figure looks wrong?` | fragment | "Report an incorrect figure" | case-by-case
17. `Said once, on the answer, as an odd answer to look at` / `Said once, with the gap…` / `the report says this once` | over-explained signposting, and odd | delete it | `\b(said|says this|say it) once\b`
18. `and funds to find in x` / `shows as funds to find` | invented phrase | "funding gap" / "shortfall to be met by the promoters" | `funds to find`
19. `> x , the most you can: x over` / `past the most you can bring` | elliptical | "exceeds your maximum contribution by ₹x" | `the most (you|they) can`
20. `All the business owes to others, for every rupee the owners have in it, leaving out what no buyer would pay for.` | a paraphrase of a standard ratio | "Total outside liabilities to tangible net worth (TOL/TNW)" | `owes to others|no buyer would pay`
21. `on the net worth less what no buyer would pay for` | "tangible net worth (excluding intangible assets)" | same pattern
22. `All it has` / `All it owes and owns` | quaint labels | "Total assets" / "Balance sheet" | case-by-case
23. `Capital and the rest` | quaint | "Capital and reserves" / "Net worth" | `\band the rest$`
24. `Change: Money the owners lent the business` | the standard term is used elsewhere | "Unsecured loans from promoters" | `owners lent the business`
25. `Change: Extra income from what the loan buys` / `How the bank works it out` / `Loans you already repay` / `Profit as sales grow` | paraphrased labels | "Incremental income from the new asset", "DSCR method", "Existing loans", "Projected profit" | case-by-case
26. `: The profit the tax sees` | personification | "Taxable profit" | `the tax sees`
27. `so the loan errs low` / `the figures err low` / `the DSCR errs low` (×8) | unidiomatic | "is understated (conservative)" | `\berrs? (low|high)\b`
28. `this errs on the side of more` / `on the careful side` | quaint | "is conservative" | `errs on the side|the careful side`
29. `every ratio a lender reads` / `A lender reads the same on its pages` / `laid out as a lender reads them` | "reads" used for assesses | "lenders assess / examine" | `\b(lender|bank)s? reads?\b`
30. `The lowest full year, 2027-28, is the one to read.` | "the year to look at" | `the one to read`
31. `A proprietor and the business are one purse; a firm or a company has its own.` | metaphor | "A proprietorship is not a separate entity; a firm or company is." | `one purse`
32. `A proprietor lives on what the business makes, and money taken home cannot repay a loan` | folksy | "Drawings are deducted from the cash available for debt service." | `money taken home`
33. `the rest sits as cash and pays interest` / `that part sits as cash` | metaphor | "remains idle as cash and attracts interest" | `\bsits as cash\b`
34. `It holds even with interest x higher` | "holds" used for remains | "The DSCR stays above the benchmark at a rate x points higher." | `^\.? ?It holds\b`
35. `It weighs a thin year as much as a heavy one.` | metaphor | "It gives a weak year the same weight as a strong one." | `weighs a\b`
36. `the lower of what the income carries and what the property allows` | "the loan the income supports" | `income carries`
37. `Audited books carry one year; books not yet audited carry two` | "need one year's / two years' figures" | case-by-case
38. `the deductions holding the income tax` / `whether those deductions hold the income tax` | "whether TDS has been deducted from the salary" | `deductions hold(ing)?`
39. `Your limit stands` / `the limit asked stands` | "stands" used for remains unchanged | "is kept as entered" | `\b(limit|figure|answer)( asked)? stands\b`
40. `the one without the last part year is said beside it` / `the growth rate is read beside` | "said / read beside" used for shown alongside | "is shown alongside" | `\b(said|read) beside\b`
41. `with every instalment a tap away` | cute | "tap a year to see its instalments" | `a tap away`
42. `A thin short-term cushion` | metaphor as a finding | "Current ratio below benchmark (weak liquidity)" | `\bcushion\b`
43. `At x % a year, the loan's rate, the project is worth x less than it costs` | a paraphrase of NPV | "NPV at x%: −₹x" | `is worth .* (less|more) than it costs`
44. `its EMI comes off the room every month` / `The EMI's room is…` | "room" used for headroom | "EMI capacity / FOIR headroom" | `off the room|EMI'?s room`
45. `30 AI reads a month` / `the free reads of the day remain` | "read" as a countable noun | "30 AI extractions a month" | `\bAI reads?\b|free reads`
46. `Paid once for its days` / `a plan for its days` | quaint | "for its validity period" | `for its days`
47. `pick one to see what goes in and what comes out` | folksy | "select a sample to view its inputs and results" | `what goes in and what comes out`
48. `each worked again by hand in the site's tests` / `each worked again in full` | odd | "independently recomputed / verified" | `worked again`
49. `marked as a first figure` / `A first figure, from your sales alone` | "provisional estimate" | `first figure`
50. `x waiting for you` | false warmth | "x pending" | `waiting for you`
51. `your work is safe on this device, and goes up once they are back` | "goes up" used for synced | "will sync when accounts resume" | `goes up once`
52. `A copy of everything` / `Carried on from where it was kept.` | vague | "Export all data" / "Restored from your last session" | case-by-case
53. `in place of your size` / `, your size` / `your size for now` | elliptical | "the area you entered" | `\byour size\b`
54. `A loss from before the books typed` / `in the books typed` | "the financial statements entered" | `books typed`
55. `Banks also try your figures with a lower sales price` | "stress-test your projections" | `try your figures`
56. `Cash runs short before the sales come in, whatever the loan: keep ₹x more of your own ready.` | folksy | "Pre-operative cash shortfall of ₹x: promoters to bring additional margin." | `whatever the loan`
57. `A smaller loan, the x short from you` / `Bring your own money` | elliptical / chatty | "Reduce the loan; promoter to fund the ₹x gap" / "Promoter's contribution" | case-by-case
58. `A flag for the lender to look at, never a limit` / `Asked once for each year, never on each income` / `Near, not Falls short` (×43 ", never", ×30 ", not") | "X, never/not Y" tic | "For the lender's attention only; not a limit" | `, never (a|an|the|on)\b`
59. `(our rule)` (×8) / `as reported` (×24, often with no source named) | odd self-reference; vague attribution | "(our assumption)" / "per [source], [date]" | `\(our rule\)`; `as reported\.?$` is case-by-case
60. `A new line / unit rarely runs full at once` | folksy | "Capacity utilisation is usually lower in the initial years" | `rarely runs full`

**Patterns a site-wide check could ban** (none appeared in normal finance or construction lines in this file)

1. `\bin step\b`
2. `\bsealed (so|on|workspace|with)\b`
3. `\b(said|says this|say it) once\b`
4. `\berrs? (low|high|on the side)\b` and `\bthe careful side\b`
5. `\bfunds to find\b`
6. `\bthe most (you|they) can\b`
7. `^(\d+\.?\s+)?(Can|Will|Is|Does) (the|your|this|it)\b[^?]*\?$` (question headings)
8. `^And\b[^?]*\?$` (elliptical "And …?" labels)
9. `\bthings go(ing)? worse\b` and `\bwhy here and now\b`
10. `\b(lender|bank)s? reads?\b` and `\bthe one to read\b`
11. `\bthe tax sees\b`, `\bone purse\b`, `\bmoney taken home\b`
12. `\b(owes to others|no buyer would pay|owners lent the business)\b`
13. `\ba tap away\b`, `\bwaiting for you\b`, `\bwhat goes in and what comes out\b`
14. `\bworked again\b` and `\bfirst figure\b`
15. `\(our rule\)` and `\b(said|read) beside\b`

The question-heading pattern (7) should run on headings only. The file also has real form questions, such as "Are last year's books audited?" and "At what interest rate?", which are acceptable as field prompts. The standard heading for "Who is the borrower?" is "Constitution of the borrower".
