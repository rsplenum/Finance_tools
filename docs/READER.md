# The reader: an outside AI reads one paper (SIM22, part two)

Section 12 of `docs/rows/SIM.md`. The coded questions (`engine/prove/questions.ts`) ask what we have already thought of, of every generated business. The reader finds what we have not: a model from another maker reads one paper the way a credit officer and a chartered accountant would. It is for our own work only. Nothing it says reaches a page or a paper, and none of its figures is ever used (rule 12).

## Making a pack

`npm run paper -- <case> --pack` writes `docs/packs/<case>.txt`. It holds the brief below, then the paper, and nothing else: no code, no notes of ours, no hint of where to look. Paste it whole into the outside AI, with no words of your own. Rahul does the pasting, into ChatGPT (D-TECH-134, no paid API): a session that wants a reading writes the pack, hands it to Rahul and adds a line to `docs/OWNER.md`; his answer comes back to a fresh session by the handoff's row READ.

- `moradabad-before-sim1p`: the Moradabad case (invented, D-BIZ-43) as the engine stood at commit 1c1644a, before SIM1p. This is the first pack.
- `moradabad`: the same case on today's engine.
- `seed:<n>`: a business of the proving ground, such as a finding's least case from `docs/PROVE.md`.

Without `--pack`, `npm run paper -- <case>` prints the paper with the examiner's questions under it, for us.

A pack kept in the repo holds invented businesses only (rule 19).

## The brief

<!-- brief -->
```text
Below is a project report for a bank loan, as the borrower downloaded it from an online tool, with what the tool suggests written under it. The business is invented.

Read it twice: once as a bank's credit officer deciding on the loan, and once as a chartered accountant who will sign the projections. For each answer the paper gives (a figure, a test, a verdict, a suggestion), ask whether it is what this business needs, or what a formula forced.

Give me at most ten questions, the most important first. For each one:
1. Quote, word for word, the lines of the paper it rests on.
2. Say in two or three sentences what doubt they raise, and why it matters to a lender or to the borrower.
3. Say what would settle it: a fact to ask the borrower, a rule to name, or a check to run.

Do not give me corrected figures to use. If you work out a figure to make your point, show the working so that it can be checked separately. Where the paper does not give a fact, say so rather than guess it.
```
<!-- /brief -->

## Taking a reading back: three gates

Write each of the reader's questions as one line in the readings log below, then take each one through the gates in order.

1. **Already settled?** Look for the question's words and its rule in `docs/DECISIONS.md` (`grep -n -i "<word>" docs/DECISIONS.md`, two or three words). If a decision answers it, drop it and note the decision's id. The exception is a question that gives a reason the decision's own row never weighed. Then it goes to Rahul once, beside his ruling and its reason. That is how D-UX-350 became D-POL-47.
2. **Does it hold?** Work it again yourself, by a short TypeScript script apart from the engine (scratchpad, `npx tsx`) or by hand, from the paper's own figures. Never use the reader's working. If it does not hold, drop it and say why in one line.
3. **A bug, or a rule?** A bug is something the engine does against a rule it already has: a row in `docs/HANDOFF.md`, or mend it in this row when it is small. A rule is a lending or tax choice nobody has made yet: one plain question to Rahul.

**The ratchet.** Every question that holds becomes a coded question: a check in `engine/prove/questions.ts`, with one made-up paper that raises it and one that does not (`tests/prove/questions.test.ts`), and its least case kept in `tests/prove/kept/`. We pay the reader once for each kind of fault; after that, code holds it. When there is no budget left for the code, it becomes a row.

## Readings

| Date | Pack | Reader | Asked about the price? | What held, after the gates |
|---|---|---|---|---|
| 05-12-2026 | `moradabad-before-sim1p` | Four blind readers on our own maker's models (two Opus, Sonnet, Fable), the pack alone: not another maker | Yes, all four, first: 2027-28's three months of sales and its interest cover | (a) to (e) in SIM22's "Built" (`docs/rows/SIM.md`). SIM22b: (a) settled (CONV2, CONVENTIONS row 40); (b) a rule, asked of Rahul, coded as question 10; (c) printed among the assumed, coded in question 8; (d) a rule (CONVENTIONS Q6), coded as question 11; (e) a bug, mended (the project IRR 10.59% to 9.36%), coded as question 9, its least case kept (seed 140) |
| 05-12-2026 | `moradabad-before-sim1p` | ChatGPT, pasted by Rahul; its answer kept whole in `docs/readings/chatgpt-moradabad-before-sim1p.md` | Only in its closing, as a commercial doubt ("repair the financial outcome by changing a commercial assumption"); never traced to 2027-28's three months or interest cover | Through the gates in SIM22b. 1, held, a small bug: the 2027-28 interest of ₹12,70,423 is ₹9,55,720 before the first sale (in the cost, D-POL-47) and ₹3,14,704 in the profit, a split the paper never prints: row SIM22c. 2, the borrower's evidence, not the engine: dropped. 3 and 4, held, a rule: the limit asked (₹50 L) against the assessed gap (₹20,95,890), drawn in full while cash builds (`wcUsed`): (b), asked of Rahul, question 10. 5, settled (D-POL-47 point 3, done in SIM1p). 6, settled (SIM1p's books and tax, printed with the written-down values). 7, settled (CONVENTIONS Q7, the paper's "Drawings and dividends: None"); whether the money is there is the borrower's evidence. 8, held, a small bug: the security cover (2.44 in 2029-30, worked again by hand) had no working on the paper; mended, the annex now prints each ratio's. 9, D-POL-17 by design; its working-capital part was (e), mended. 10, settled (D-UX-188: the paper keeps its "Provisional" box until the facts are in). Unprompted, it found SIM1p's other half: its question 5, interest before sales belongs in the assets' cost (AS 16; D-POL-47 point 3) |
| 05-12-2026 | `moradabad` | ChatGPT, pasted by Rahul; kept whole in `docs/readings/chatgpt-moradabad.md` | As a commercial doubt in its 2 and 9 (can 100 pieces a month sell at ₹25,000; is a price rise real), never as a figure the tool forced | Row READ (`docs/rows/SIM.md`). Dropped as settled: 1 (D-UX-188), 2 (the borrower's evidence; the use of capacity is typed year by year), 3 (D-POL-17; the paper already names the hurdle), 7 (CONVENTIONS Q7, already with Rahul). Held: 4 in part (the paper names no method beside the typed limit: SIM22e); 5 reconciles, but the promoters' share carrying the ₹13,80,484 paid before sales goes unsaid (SIM22c); 6 held, a repeat of the first reading's 6: mended, the tax's depreciation printed as the bridge to the profit for tax, coded as question 12; 8 mended (the paper now says "beside the project's assets"); 9 in part, mended: the pack now carries the promoters' ₹37,62,464 more beside the smaller loan (ChatGPT's ₹41.69 lakh was its own working); 10 held, a rule: the all-borrowings DSCR's lowest year, 1.23, below 1.25 with no word, asked of Rahul. Our own, at gate 2: fifteen ₹1 non-footings (row CAST). |
| 13-12-2026 | ChatGPT's eligibility cases, batches 1 and 2 (elig-01 to 20, on `/cases/`) | ChatGPT, pasted by Rahul: its own review of its cases against the engine | n/a | Row ELIG21, point by point in `docs/REVIEW-LEDGER.md` (Eligibility). Settled: a blank tenure takes the longest (UX-19.1); odd answers said, never refused (PROVE1). Held, mended: a typed 0 or negative tenure taken as blank; a second pension dropped and one ticked false counted (D-POL-71); income all ticked out said nothing; a tenure cut by the exit age never said; the case sheet hid the tenure, the pension's tax and take-home and each line. Held by the engine: zero interest, one year, ELIG10 on every other loan. Its own elig-05 and elig-08 figures were its errors |
