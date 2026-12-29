# The page standard for Google AI Overviews and E-E-A-T

Every guide is built or upgraded to this. It sets out in detail what `CLAUDE.md` ("SEO Page Standard") asks; where the two differ, `CLAUDE.md` wins. Which pages, and in what order: `docs/SEO-TODO.md`. First pages built to it: `/project-report/mudra/`, `/project-report/cgtmse/`, `/project-report/pmegp/`, `/project-report/msme-loan/` and `/repayment-schedule/term-loan-emi/` (December 2026).

**What Google says.** Google’s [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (June 2026, read 28-12-2026) says AI Overviews and AI Mode draw on ordinary Search. A page that is indexed, can show a snippet and says something others do not is eligible; no special file or markup makes it so. The seven layers below are our way of meeting that. They are not a list Google published.

## Before writing

0. Load the skill `plain-finance-copy` (`.claude/skills/plain-finance-copy/SKILL.md`). It is mandatory for every word on the page and wins over this file on wording.
1. Read the page as it is now. Keep its address, its engine figures and its worked case.
2. Name the one job this page owns and the sibling that owns the rest. `npm run thin` fails when two guides share a paragraph.
3. Read each rule in its official source on the day. Put it in a dated file in `engine/data/` with its number, date and link. A figure from a news page or a blog is a lead to check, never a source.
4. Write the engine function first, with a test that checks each figure by a second method.

## The seven layers

### 1. Answer Box, in paragraphs of 75 words at most

Straight under the `<h1>` and `Reviewed by Rahul Sharma` (linked to `/about/`), in the first HTML. It must read as a clear, complete answer if Google lifts it word for word onto a search page (Rahul, 29-12-2026, D-UX-463):

- **Sentence 1 answers the exact question.** No distant setup, no definition the reader did not ask for.
- **Sentence 2 gives the cause or the official limit**: why the rule works, or what governs it.
- **Sentence 3 gives the decision or the consequence.**
- **No skipped step** (Rule A, D-UX-464). Each number, limit and term has its plain reason beside it, and every list opened is closed.
- **Rates and amounts** (Rule C): interest “p.a.” or “per year”; an amount “per month” or “Annual …”, never “% a year”.
- **Self-contained.** Never "below", "above", "this page" or "the calculator".
- **No figure from the page’s example.** Only universal statutory limits (RBI’s 90%, 80% and 75% loan-to-value bands, CGTMSE’s ₹10 crore at a commercial bank) or standard banking norms (an average DSCR of 1.50, a lowest year of 1.25).
- **Standard terms**, never a riddle in their place: variable cost, principal, existing EMI, loan-to-value.

The page’s structured data carries the same words. A scheme that is paused or changing says so in the note right under it.

*In code:* `answer` on the page’s entry in `rule-pages.ts` or `scheme-pages.ts`. `tests/answer-box.test.ts` holds every guide’s answer to these rules.

### 2. Calculator, directly below the answer

- It opens on the worked example, already filled, and names it by its plain type: "Example: a salaried borrower", "Example: a restaurant business". Never an invented name. Nobody signs up or gives a phone number.
- Rupee boxes are typed and take Indian commas (`25,00,000`). Sliders are only for a bounded range: rate, tenure, moratorium.
- The result names what it means for the borrower: the level, the amount short, the extra interest. A ratio alone is not enough.
- One drawing carries the page’s main point: a split bar, a before-and-after pair, a fee ladder. Lines and light fills, no solid dark blocks.
- The address keeps the reader’s figures (`history.replaceState`), with a `Copy link` button. The canonical link stays on the clean address.

*In code:* a `…Bench.tsx` built on `use-bench.ts` and the parts in `workbench.tsx`.

### 3. Four to six sections, each on one follow-up question

List the questions a borrower, an accountant and a loan officer would ask next. Give each its own `<h2>`. A heading names the topic and is never put as a question (D-UX-445): "Guarantee cover by borrower", not "How much is covered?". Real questions stay in the Q&A block. A section that answers no question a reader asked is cut.

### 4. Worked example and comparisons

- One business, named by its type ("a cloth shop"), its figures reconciled: the parts add to the total, and the same amount reads the same everywhere on the page.
- One table of four to seven rows whose rows load the calculator.
- One comparison of tiers, methods or schemes.
- The checks a bank makes that a general summary leaves out. Examples: household drawings before the EMI, the second-year DSCR after a moratorium, capital per worker under PMEGP.

### 5. Sources by name, number and date

The Source section gives the issuing body, the document’s number and date, the paragraph where it helps, the day we read it, and a link to the official page. Say what the bank decides for itself. When a portal’s status can change, say when it was checked and where to look today. Rule text is paraphrased; when our reading and a common belief differ, use the official words.

No repo file names, decision numbers, test talk or placeholders reach a reader. `npm run seo-guard` stops them.

#### Primary sources only: a binding contract (Rahul, 29-12-2026)

Every page, calculator rule and citation on arthaganit.com obeys this, with no exception.

**The Origin of Authority Test.** A source may be cited only if it is the authority that enacted the law, issued the circular or direction, runs the scheme, sets the statutory standard, or itself offers the exact product or rate described. Ask of each link: did this body make the rule, or is it repeating it? If it is repeating it, find the maker.

The kinds of source that pass. The names are examples, not the full list:

- **Governments, ministries, gazettes, tribunals and official scheme portals**: `*.gov.in` and `*.nic.in`, such as myscheme.gov.in, pib.gov.in, cbic.gov.in, gstcouncil.gov.in, incometaxindia.gov.in, msme.gov.in, mofpi.gov.in, pmfme.mofpi.gov.in, dahd.gov.in, foscos.fssai.gov.in, nidhi.tourism.gov.in, kviconline.gov.in, pmegp.msme.gov.in, the State DIC and MSME portals; and official portals on other domains, such as jansamarth.in, udyamimitra.in and ncgtc.in.
- **Regulators, development finance institutions, statutory bodies and guarantee trusts**: such as RBI, SEBI, IRDAI, PFRDA, NABARD, SIDBI, NHB, CGTMSE, DICGC, NPCI, ECGC and ICAI.
- **Regulated banks, NBFCs and insurers, for their own products only**: their own rates, charges, most important terms, tariff schedules and circulars, on their official `.bank.in`, `.fin.in` or institutional site. Rule b of `npm run seo-guard` still applies: no lender is named on a page.

Never allowed:

- A competitor, a loan or tax aggregator, a fintech, CA, accounting or law blog, a news article, a press summary, a forum or a wiki: not cited, not linked, and no figure taken from one.
- A blog or learning page of a bank or an insurer (`/blog/`, `/blogs/`, `/knowledge-center/`, `/learning-center/`), even on its official domain.
- A bank’s site for a rule of RBI, SEBI, IRDAI, PFRDA, the tax department or a ministry. Trace it to the circular or the notification.
- A number to fill a silence. Where no regulator fixes a lending practice, such as a usual DSCR or LTV for a sector, say that no regulator fixes it and that it varies by lender.

Use a bank’s `.bank.in` address, not its old `.co.in` or `.com` one, wherever it has moved.

A construction price is the seller’s own price for its own goods, so the seller is its origin; those live in `engine/data/sources.json` alone and the guard counts them apart.

**The pull request says so.** Each SEO pull request lists every new outside address that is not on `*.gov.in`, `*.nic.in`, `*.bank.in` or `*.fin.in`, with one line proving which primary authority publishes it. It names every primary document that could not be opened, so Rahul can check it before merge.

*In code:* `npm run source-guard` (`scripts/source-guard.mjs`, in CI after the build). It fails on a secondary site or a blog page anywhere in the built site or the rules, and prints the sign-off list. It holds no list of allowed sites: a new primary authority passes and is seen. Add a secondary site to its list when one turns up.

### 6. Questions, answers and the way into the tool

Four or five questions people type, each answered in two or three sentences with a figure or a plain yes or no. Do not repeat a sentence from the page above. Then one card into the parent tool. Its button carries the reader’s figures in the address wherever the boxes match, and a figure the tool cannot take is left out rather than guessed.

*In code:* `handoff()` in `use-bench.ts` for the project report, `scheduleHref()` in `schedule/carry.ts` for the repayment schedule.

### 7. Links, plain HTML and small screens

- Links to the hub and the siblings; the page is listed in its hub, `sitemap.xml` and `/site-map/`.
- No `nosnippet`, `max-snippet:0` or `noindex`.
- Every answer, table and question is in the built HTML with JavaScript off.
- Structured data says only what the page shows: `WebPage`, `BreadcrumbList`, `WebApplication` for the calculator, and `FAQPage` with the visible questions word for word. No type is added for AI’s sake.
- Mobile tables: words stack as cards; up to four short columns fit at 390 px, and so does a table by year of up to six (27-28 for the year); wider ones keep a 148 px wrapped first column and say `Swipe for more years →`.

## Out of scope: myths we skip

| Myth | What Google says | Where |
|---|---|---|
| Keep adding to `llms.txt` | Search does not use it | AI optimization guide |
| Cut the page into chunks for AI | Not needed; write for readers | AI optimization guide |
| Add every synonym and long-tail wording | Not needed; Search understands meaning | AI optimization guide |
| Special schema for AI answers | None is required | AI optimization guide |
| Plant mentions of the site elsewhere | Inauthentic mentions do not help | AI optimization guide |
| Write to a word count | No preferred count | [Helpful content guide](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) |
| Change the date to look fresh | A warning sign when the content has not changed | Helpful content guide |

We hold each paragraph to 75 words so a phone never shows a wall, and set no limit on the box (D-UX-466). Neither is a Google rule, and a step is never cut to meet one.

## Checks before the draft PR

1. Read every new Answer Box, heading and label against the five checks in `plain-finance-copy` section 3. Then `slop-reader` reads every new string, before any screenshot.
2. The issued bank papers are byte-identical to `main`, unless the row is about them.
3. The built HTML of each route holds the answer, the tables, the sources, the questions and valid structured data: `npm run seo-guard`, `npm run thin`, `npm run slop`.
   Every source passes the Origin of Authority Test: `npm run source-guard`, whose sign-off list goes in the pull request with a line of proof for each address, and with every primary document that could not be opened.
4. `npm run clip` and `npm run smoke`, then a look at each page at 390 and 1440 px, light and dark.
5. `npm test`, then `npm run ship`. The PR stays a draft until Rahul says "merge".

After it is live, watch impressions and clicks in Search Console’s Performance report. Upgrade the next page on what it shows.
