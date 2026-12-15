Sweep of the built site's words, part 3 of 4 (strings 'The promoters' to the end), 14-12-2026

I read all 3,811 lines of part-03.txt. About a third is code, regexes, class names, PDF internals or quoted law and source notes, and I skipped those. The counts are rough grep counts in this file only.

**Findings** (most frequent or most visible first). Format: phrase | why it reads odd | professional replacement | pattern

1. "What backs the loan besides the project's own assets?" (3 copies) | rhetorical question as a heading | Collateral security | `^(What\|Who\|Where\|When\|Which\|Will\|How)\b[^.]{0,80}\?$` (headings and labels only; guide titles such as "What is ISCR…" can stay)
2. "What can go wrong?" / "What could go wrong, and what is done about it" | question or chatty heading | Risks and mitigants | same as 1
3. "Who will buy?" / "Who has said they will buy, and how firmly." | same | Market and firm orders (orders, LOIs) | same as 1
4. "What cash pays the instalments?" | same | Source of repayment | same as 1
5. "What will it cost?" / "What will it cost to set up?" / "What will it cost to run?" | same | Project cost / Operating costs | same as 1
6. "What it has borrowed?" / "What it owes to others?" | fragment ending in a question mark, and plain-speak for standard terms | Borrowings / Sundry creditors | `^What it [a-z ]+\?$`
7. "Your latest audited figures are for which year?" | inverted question used as a label | Year of latest audited accounts | case-by-case
8. "Unsure? 0 is the careful answer." / "A floating rate? Today's." / "Its audit not done yet? Pick the year before" / "Your business on the list?" / "Typing a projection from the start?" | elliptical questions built into the help text | If unsure, enter 0 (conservative) / For a floating rate, enter the current rate | `\b\w+\? [A-Z]`
9. "The two ways of working this out do not agree on x, so no figures are shown." (22) | long and odd; reads like a machine talking about itself | Cross-check failed for x; figures withheld. | `two ways of working this out`
10. "We work every figure twice, and this time the two did not agree." | false warmth | Internal cross-check failed; please report this. | case-by-case
11. "room" meaning repayment headroom: "The room for the new EMI", "each tier's EMI within its room", "Your running EMIs take that room", "no room for an EMI", "the least room" (about 30) | no banker says "room" here | surplus available for EMI / repayment capacity | `\b(least\|no\|its\|their\|that) room\b\|room (for\|to) (the\|an\|new) EMI`
12. "what the room carries" / "the income carries no more" / "the largest loan the books carry" | "carry" used as a metaphor | loan the surplus can service / maximum loan supported by the accounts | `\b(room\|income\|books) carr(y\|ies)\b`
13. "a client's projects are kept in step on your devices" / "· in step at x" / "stops keeping in step" | the owner's own example | synced across your devices / Last synced x | `\bin step\b`
14. "every line in step" / "every later year in step" | same idiom, finance sense | every line grows at the same rate | `\bin step\b`
15. "Your clients, sealed" / "x of x used, all sealed" / "sealed in your browser" / "Cloudflare's sealed backups" (13) | "sealed" for encrypted | encrypted | `\bsealed\b` (allow "Weighed, sealed and coded", which is packing)
16. "its answers travel" / "between them they travel sealed" | metaphor | are synced, encrypted | `\btravel(s)? sealed\b\|answers travel`
17. "Your firm's look" (5 or more) | odd | Your letterhead / firm branding | `firm.s look`
18. "not given" / "not yet given" / "not yet said" / "Your home, not described yet" / "not worked out yet" | already flagged as a class; still common | Not entered / Required | `not (yet )?(given\|said\|described)\|not worked out yet`
19. "still needed" / "still to fill" / "still to answer" / "x still x" (about 24) | clipped labels | Required: x / Pending | `still (needed\|to fill\|to answer)`
20. "Not said, they take the same share" | elliptical | If not entered, … | `\bNot said\b`
21. "The promoters' money" / "Your own money" / "the promoters put in no money of their own" (about 16) | plain-speak for a standard term | Promoters' contribution / capital | `\b(own\|promoters.?) money\b`
22. "Your own money kept in the business" | coined phrase | Unsecured loans from promoters (subordinated / retained) | `money kept in the business`
23. "Your own money's return" | coined | Return on equity / promoters' IRR | `own money.s return`
24. "The proprietor brings" / "You bring in the rest" / "What they bring" | folksy | Promoter's contribution (margin) | case-by-case
25. "What you take from the business a month to live on" (7) | wordy description of a standard term | Drawings (monthly) | `\bto live on\b`
26. "What the lender leaves you each month, after every EMI" / "What the applicants keep a month" | coined | Net monthly income after EMIs | `lender leaves you\|keep (a\|each) month`
27. "before interest, wear and tax" | "wear" for depreciation | before interest, depreciation and tax (EBITDA) | `\bwear and tax\b`
28. "the cash left after stock, unpaid bills and worn machines" | quaint | after working-capital needs and replacement capex | `worn machines`
29. "What the business owes for longer than a year, for every rupee the owners have in it, leaving out what no buyer would pay for." | a paraphrase in place of the ratio's name | Debt–equity ratio (on tangible net worth) | case-by-case
30. "What the business owns that turns to cash within a year, against what it owes within a year." | same | Current ratio | case-by-case
31. "What is left of each rupee of sales once the materials…" / "What is left as profit after tax from each rupee of sales" | same | Contribution margin (%) / Net profit margin (%) | `each rupee of (sales\|assets)`
32. "The sales each rupee of assets brings in a year." | same | Asset turnover ratio | same as 31
33. "how fast its money turns" | metaphor | turnover ratios | `money turns`
34. "the top divided by the bottom" | childish | numerator ÷ denominator, or name the ratio | `top divided by (the\|its) bottom`
35. "The share of the year's sales that only pays the costs" | coined | Break-even point (% of sales) | case-by-case
36. "the assets are x than what it owes and owns" | odd | than liabilities and capital | `owes and owns`
37. "net worth (the promoters' money and the profit kept)" | coined | capital and reserves (retained earnings) | `profit kept`
38. "so the answer leads with tiers" / "the pick: led with or not" / "The way the answer leads with" | invented jargon | Recommended: tiered repayment | `\bleads? with\b\|\bled with\b`
39. "This plan works." / "This one works." / "Ways that work" / "Make it work" / "no plan here makes it work" | cute | Meets all benchmarks / Options that meet the benchmarks / No option meets the benchmarks | `make[s]? it work\|ways that work\|This (one\|plan) works`
40. "the rate rise the plan can take" / "the fall in profit the answer can take" / "how far it can go before a benchmark misses" | metaphor | Sensitivity: maximum rate rise (or profit fall) before the DSCR falls below benchmark | `\b(plan\|answer\|year) can take\b`
41. "the month with the least to spare" / "the tightest stretch" / "the weakest year" | folksy | month with the lowest surplus / lowest-DSCR year | `least to spare\|tightest stretch`
42. "≤ x, the most you can" / "the most it can give to the EMI" | already flagged as a class | maximum | `the most (you\|they\|it) can`
43. "Usual for a new loan: at least 1.25" (8) | clipped | Benchmark (new loan): min. 1.25 | `^Usual for a new loan`
44. "The usual; a lender may add it to the loan instead." / "The usual for a term loan." / "The usual plot" | fragments | Standard assumption: … | `^The usual\b`
45. "The results are worked out from your figures, not advice" / "shown only, never written" / "Two tests, not one" / "never more" | "X, not Y" constructions | state it positively | `, (not\|never) [a-z]+[.;]?$`
46. "The years before are shown for the trend, not judged." / "is shown, not judged" | odd verb | shown for trend only; not tested against benchmarks | `not judged`
47. "The working-capital limit worked" / "cannot be worked" / "Work the grant" / "worked again" / "walked again" | clipped "worked" | calculated / recalculated | `\b(be\|is\|limit) worked\b\|^Work the\b\|walked again`
48. "Mend it with a holiday of x months" | quaint | To fix this, allow a moratorium of x months | `\bMend it\b`
49. "capital brought in or taken out, or a slip" | quaint | or an error | `\bor a slip\b`
50. "in pencil, from your books' own shape" / "Your own books' habit." | metaphor | provisional, projected from past trend | `in pencil\|own shape\|books.? own habit`
51. "Units of this kind usually find that…" / "also usually watch for" / "the risks it usually watches" | personifies the unit | Typical for this trade: … / Common risks in this trade | `Units of this kind\|usually watch`
52. "buyers or orders you have not told us of" | quaint | not disclosed | `told us of`
53. "Where the price sits against what buyers pay today" / "the grant sits in the bank's account" | "sits" | Pricing vs market rates / held in the subsidy reserve account | `\bsits?\b`
54. "CGFMU's guarantee stands in" / "The rates that have stood since" | "stands" | covered by the CGFMU guarantee / in force since | `stands in\b\|have stood`
55. "a part year it must not lean on" | metaphor | excluding the part year | `lean on`
56. "To stop floods, your internet address is counted" | metaphor | To prevent abuse (rate limiting) | `\bfloods?\b`
57. "We also keep a bare line for each thing done to the account" / "lapses on its own day" | quaint | an audit-log entry for each account action / deleted at the end of its retention period | `bare line\|its own day`
58. "funds to find in x" / "shown as cash below nil" | coined | funding gap in x | `funds to find`
59. "the instalment kept, finishing sooner" / "the end kept, a smaller instalment" | elliptical | Reduce tenure (same EMI) / Reduce EMI (same tenure) | `\b(instalment\|end) kept\b`
60. "the loan does not end at nothing" / "The property is the limit." / "What holds the loan" / "Three of us" | odd or terse | balance does not reach zero / Eligibility limited by LTV / Security / Number of partners | `end at nothing\|What holds the loan\|^(Two\|Three) of us$`

Also seen, lower frequency, all case-by-case:
- "each year weighs by its size" → weighted by debt service
- "on the careful side" → conservatively
- "Year by year shows once every box is filled" / "its figures wait for x" → Shown when all inputs are entered / Requires: x
- "pages gather into a pile" → cut it
- "What moves in with you" → Furniture and appliances
- "if you like" / "Take the fitting term if you wish" → cut them
- "Your figures, as they stand" → Your figures

**Safe site-wide bans** (word level; low risk of false alarms on normal finance English)

1. `\bin step\b`
2. `\bsealed\b`, with one allowlist entry: "sealed and coded" (packing)
3. `two ways of working this out`
4. `\b(answer\|it) leads with\b|\bled with\b`
5. `\bmakes? it work\b|\bways that work\b`
6. `\bleast to spare\b|\btightest stretch\b`
7. `\bthe most (you|they|it) can\b`
8. `\bwear and tax\b|\bworn machines\b`
9. `\bowes and owns\b|\bowes to others\b`
10. `\bto live on\b`
11. `\bnot (yet )?(given|said|described)\b|\bnot worked out yet\b`
12. `\btold us of\b`
13. `\bfirm.s look\b`
14. `\b(least|no) room\b|\broom carries\b|\broom (for|to) (the|an|new) EMI\b`
15. `\bnot judged\b|\bor a slip\b|\bin pencil\b|\bMend it\b|\bmoney turns\b|\bprofit kept\b|\bfunds to find\b|\bstands in\b`

One check that is structural rather than word-level, kept out of the list: no question mark at the end of any heading, legend, table header or form label. The regex in item 1 does it if run on heading and label strings only. Guide-article titles have to be exempt.
