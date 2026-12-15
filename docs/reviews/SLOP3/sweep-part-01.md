Sweep of the built site's words, part 1 of 4 (strings D to 'One'), 14-12-2026

I read all 3,226 lines of part-01.txt (strings D… to One…). I skipped code and PDF.js errors, product and source citations, scheme and legal quotes, and dev notes. Findings are ranked by how often they appear and how visible they are.

**Findings** (phrase | why it reads odd | replacement | pattern)

1. "Keep in step now" / "Keeping in step…" / "stay in step on your phone" / "in step on all your devices" / "Not in step just now" / "it stops keeping in step" | Made-up idiom for sync; 7 hits | "Sync now" / "Syncing…" / "synced across your devices" / "Not synced; will retry" | `\bin step\b`
2. "Grows in step with sales" | Same idiom | "Varies with sales" | `in step with`
3. "Kept with your clients, sealed" / "On all your devices, sealed" / "the sealed backups" / "Nothing here is sealed" | "sealed" used for encrypted | "encrypted" | `\bsealed\b`
4. "save those bare lines" / "save a bare log line" | Archaic "save" meaning "except" | "except" | `,\s*save (those|a|the)\b`
5. "leaving it out errs low" / "it errs high" / "so the DSCR errs low" (11 hits) | Not finance English | "is conservative" / "understates the DSCR" / "overstates" | `\berrs? (low\|high)\b`
6. "On the careful side:" / "errs low, on the careful side" | Folksy | "Conservative assumption:" | `on the careful side`
7. "the room is thin in" / "No room: any change misses a benchmark" / "Its EMI comes off the room" / "the room in the month with the least to spare" / "the loan is what its room repays" | "room" used for headroom or surplus | "headroom" / "surplus" / "repayment capacity" | case-by-case (clashes with real rooms)
8. "Does your business earn enough to repay the loan?" / "Does this CMA work for the bank?" / "Does this project work for the bank?" / "Do these projections meet the usual benchmarks?" / "How much loan can your income support?" / "How much can a bank lend?" / "How do the years stand?" / "How much money, and where does it go?" | Questions used as titles | "Repayment capacity" / "Bank appraisal check" / "Benchmark test" / "Loan eligibility" / "Year-wise position" / "Cost of project and means of finance" | heading text matching `^(Does\|Do\|Can\|How (much\|far\|do))\b.*\?$`
9. "How far can sales fall, costs rise or the rate climb?" / "How far can sales fall?" | Question used as a section title | "Sensitivity analysis" | as 8
10. "Its fixed assets?" / "Depreciation a year?" / "Interest, depreciation and tax?" / "Interest on working capital this year?" / "Last year's sales and other income?" / "Drawn in stages?" / "On a credit card?" | Verbless fragments with a question mark | "Fixed assets (₹)" / "Depreciation for the year" / "Disbursed in stages" | label ending `?` that does not start with an auxiliary verb or wh-word
11. "How it runs" / "How it sells" / "How they sell" / "How it adds up" / "How much it can do" / "How much work?" | Coy headings | "Operations" / "Marketing arrangements" / "Cost summary" / "Installed capacity" / "Scope of work" | `^How (it\|they) (runs\|sells\|sell\|adds up)$`
12. "How the business stands each year… what it owes against what it owns… how fast its money turns" | Paraphrase of standard terms | "Key financial ratios: solvency, profitability, turnover" | case-by-case
13. "at full running" / "running full" | Not English | "at full capacity" | `at full running\|running full`
14. "Hits: cash in the first year" (9 hits) | "Hits" as a risk-register label | "Impact:" | `^Hits:`
15. "Holds until costs rise" / "Holds until sales fall" / "Holds until the rate climbs" | Invented labels | "Maximum cost increase" / "Maximum fall in sales" / "Maximum rate increase" (all "before DSCR breaches") | `^Holds until`
16. "If things go worse" / "much worse" / "the cover falls to 1.45" | Folksy scenario names; "cover" alone for DSCR | "Downside case" / "Stress case"; "DSCR falls to 1.45" | `If things go (much )?worse\|\bthe cover (falls\|is)`
17. "the rate climb(s)" | Metaphor | "the interest rate rises" | `rate climbs?`
18. "Each in pencil until you change it" / "In pencil, from your books' own shape" / "yours in ink" | Pencil and ink as a metaphor for assumed versus entered | "Assumed; editable" / "Estimated from your books" / "Your figure" | `\bin (pencil\|ink)\b`
19. "Not said, so the holiday's interest counts as a cost" (7 hits) / "Not said: tax at the books' share" | "said" used for specified | "Not specified, so…" | `^Not said\b`
20. "It counts once it is said whether…" / "the report says this once" | Signposting | "It counts once you confirm whether…"; drop the second | `once it is said\|says this once`
21. "Nil, as you said" / "No lift, as you said" / "None, as typed" / "Flat, as typed" / "in the books typed" | Chatty read-back | "Nil (as entered)" / "the books entered" | `as you said\|, as typed\b\|books typed`
22. "Like Asha Traders." / "Like makes auto parts for car makers." / "Like a new CNC machine." / "Like 25 L or 1.2 Cr." | "Like" used for "e.g.", sometimes ungrammatical | "e.g. Asha Traders" / "e.g. manufactures auto parts" | `^Like\b`
23. "Kept to live on" / "take some money home to live on" | Quaint | "Household expenses (monthly)" / "Drawings" | `to live on`
24. "Kept in till repaid" / "No, it stays in" | Elliptical | "Subordinated to the bank loan" | case-by-case
25. "Kept for the loan of each ₹100 of sales" / "Left of each ₹100 of sales" / "Lost on each ₹100 of sales" | Roundabout | "Contribution (% of sales)" / "Loss (% of sales)" | `(Kept\|Left\|Lost) (for the loan )?(of\|on) each ₹100`
26. "How much of each year's sales only covers the costs" | Roundabout | "Break-even sales" | case-by-case
27. "Money kept in the business" / "Long-term loans against your own money" / "Money the owners lent the business" | Paraphrases of standard terms | "Retained profit" / "Debt-equity ratio" / "Unsecured loans from promoters" | `against your own money\|Money kept in the business`
28. "Funds to find" / "Funds still to find" / "Every benchmark met, but funds to find in x" | Odd | "Funding gap" / "Shortfall" | `funds (still )?to find`
29. "the working capital carries the gap" / "carries a month of costs" / "the two letters carry the first year" / "the proprietor carries it" | "carry" metaphor | "is funded from working capital" / "the letters of intent support first-year sales" / "borne by the proprietor" | case-by-case
30. "Your limit stands" / "The limit asked stands" / "the rates stand as they are" / "the tax rate given stands for it" / "its highest item stands for the levels above" | "stand" metaphor | "is unchanged" / "are used as given" / "is used for" | `(limit( asked)?\|rates?) stands?`
31. "it sits as cash" / "Every room sits inside one outline" | "sit" metaphor | "is held as idle cash" | case-by-case
32. "the net worth the bank reads" / "the norms a lender reads" / "The bank reads the same report" | "read" used for assess | "considers" / "applies" / "assesses" | `\b(bank\|lender) reads\b`
33. "Debt service coverage, as the lender works it" / "chosen when a lender works so" | Unidiomatic | "as computed by the lender" | `lender works (it\|so)`
34. "Goodwill, software, patents: what no buyer would pay for." | Folksy definition | "Intangible assets (deducted for TNW)" | case-by-case
35. "plus depreciation (a cost no one is paid)" | Quaint | "(a non-cash expense)" | `a cost no one is paid`
36. "You and the business are one purse." | Folksy | "For a proprietor, business and personal loans are taken together." | `one purse`
37. "First, show it is you:" | Odd | "Verify your identity" | `show it is you`
38. "For PMEGP, a little about you." | False warmth | "Applicant details (PMEGP)" | `a little about you`
39. "Look back before you look ahead" | Cute | "Past performance" | literal
40. "Keep the change" | Unintended pun | "Apply this change" | `^Keep the change$`
41. "Each cost peels off the year's sales in turn; what is left is the profit kept." | Metaphor | "Costs deducted from sales, step by step, to retained profit." | `peels off`
42. "No lever moves: nothing within its limit helps." | Metaphor | "No change within the allowed range meets the benchmark." | `No lever`
43. "a weak year pulls the ratios around" (4 hits) | Metaphor | "one weak year distorts the average" | `pulls the \w+ around`
44. "It is the loan's heaviest year." | Metaphor | "Year of peak debt service." | `heaviest year`
45. "Each year bears its own part of the fee" / "Each counts nowhere until you say where it goes" | Odd | "The fee is spread across the years" / "Unassigned: choose a head for each line" | case-by-case
46. "Its floor sets the frame…; its workers set the toilets" / "what it holds sets the parking" | Personified | "Floor area determines…; headcount determines…" | case-by-case
47. "Machines and building against the loan left" | Paraphrase | "Fixed asset cover (net block ÷ loan outstanding)" | case-by-case
48. "Line: x, the least a year should reach" | Clumsy | "Benchmark (minimum)" | case-by-case
49. "Earns enough to repay, every year" / "Earns too little for this loan" | Chatty verdict labels | "DSCR meets the benchmark in every year" / "DSCR below the benchmark" | `^Earns (enough\|too little)`
50. "Make an account" / "Making your account…" / "New here? Make an account" | Not standard UI English | "Create an account" | `Make an account\|Making your account`
51. "Give the fall a year" / "Give the rise a year" / "Give the sum you will have" / "Give your lender's take-home" | Elliptical | "Annual decrease (%)" / "Maturity value" / "Lender's minimum take-home pay" | `^Give the (fall\|rise\|sum)\b`
52. "Have it in parts? Net profit, interest, depreciation, tax" | Fragment | "Or enter the components: …" | literal
53. "It waits on" / "It asks for" / "It holds x" / "It names the costs asked next" / "It decides what else is asked" | Personified fragments | "Pending:" / "Required:" / "This determines the next questions" | `^It (waits on\|asks for\|holds\|names)\b`
54. "Lost a device? Sign it out here: it keeps what it held, but takes nothing new." | Odd | "Sign out a lost device; it will stop receiving updates." | case-by-case
55. "the pass that opens its files" / "the payment opens it" / "a plan opens them all" | "opens" used for unlocks; "pass" | "gives access to" / "licence" | `\b(pass\|payment\|plan) (that )?opens\b`
56. "Keep these books in the card" / "say who runs the business in the card" / "add… to the card" (9 hits) | "card" for client record | "client profile" | `\b(in\|to) the card\b`
57. "Each says its value and what backs it" (4 hits) | Odd | "supporting evidence" | `what backs it`
58. "Days you take to pay" / "Days buyers take to pay" / "Lump sums along the way" / "Instalments in run" | Folksy glosses beside standard terms | "Creditor days" / "Debtor days" / "Bullet repayments" / "Instalments remaining" | `take to pay\|along the way\|in run\b`
59. "Draw x % of each year's profit, not x %" / "Hold x days of stock, not x" / "never struck after a loan's interest" | The "X, not Y" tic (30 ", not" and 17 ", never" hits) | "Reduce drawings to x % of profit (from x %)" | `, (not\|never) [a-z]` case-by-case
60. "Draft preview — figures update live as you edit." / "In its favour" / "In the trade" / "Four of us" / "None of my own" / "Loan in mind" / "Each its own" / "One interest line, two kinds" / "Meets or misses" / "Fine-tune it yourself" / "Fit my budget" / "Fix it for me" | The only em dash, plus coy fragments | colon; "Strengths" / "Industry experience" / "Partners: 4" / "Own contribution: nil" / "Finance cost: term-loan and working-capital interest" / "Benchmark test" / "Adjust manually" | `—`; the rest case-by-case

**Patterns a deterministic check can ban site-wide** (low false-alarm risk in finance English)

1. `\bin step\b`
2. `\bsealed\b`
3. `\berrs? (low|high)\b`
4. `\bon the careful side\b`
5. `\bin (pencil|ink)\b`
6. `\bat full running\b|\brunning full\b`
7. `^(Hits|Holds until)\b`
8. `^Not said\b|\bas you said\b|\bsays this once\b|\bonce it is said\b|\bsaid once\b`
9. `^Like\b` (in hints and placeholders)
10. `\bfunds (still )?to find\b`
11. `\b(Kept|Left|Lost) (for the loan )?(of|on) each ₹100\b`
12. `\bpulls the \w+ around\b|\bpeels off\b|\bheaviest year\b|\bNo lever\b`
13. `\brate climbs?\b|\bthe cover (falls|is|stays)\b|\bIf things go (much )?worse\b`
14. `\b(bank|lender) reads\b|\blender works (it|so)\b|\bwhat backs it\b`
15. `\bto live on\b|\bone purse\b|\ba little about you\b|\bshow it is you\b|\bMake an account\b|,\s*save (those|a|the)\b|—`

"room", "stands", "carries", "sits" and question headings cannot be banned safely as plain regex, because of house plans and normal usage. Check them only in headings, or only next to finance nouns (DSCR, limit, loan, cash).
