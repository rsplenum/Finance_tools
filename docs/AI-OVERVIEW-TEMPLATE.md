# The page standard for Google AI Overviews and E-E-A-T

Every guide is built or upgraded to this. It sets out in detail what `CLAUDE.md` ("SEO Page Standard") asks; where the two differ, `CLAUDE.md` wins. Which pages, and in what order: `docs/SEO-TODO.md`. First pages built to it: `/project-report/mudra/`, `/project-report/cgtmse/`, `/project-report/pmegp/`, `/project-report/msme-loan/` and `/repayment-schedule/term-loan-emi/` (December 2026).

**What Google says.** Google’s [AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (June 2026, read 28-12-2026) says AI Overviews and AI Mode draw on ordinary Search. A page that is indexed, can show a snippet and says something others do not is eligible; no special file or markup makes it so. The seven layers below are our way of meeting that. They are not a list Google published.

## Before writing

1. Read the page as it is now. Keep its address, its engine figures and its worked case.
2. Name the one job this page owns and the sibling that owns the rest. `npm run thin` fails when two guides share a paragraph.
3. Read each rule in its official source on the day. Put it in a dated file in `engine/data/` with its number, date and link. A figure from a news page or a blog is a lead to check, never a source.
4. Write the engine function first, with a test that checks each figure by a second method.

## The seven layers

### 1. Direct answer, 40 to 60 words

Straight under the `<h1>` and `Reviewed by Rahul Sharma` (linked to `/about/`), in the first HTML. It answers the main search in full: what the thing is, its limits in ₹, and the one condition people miss. The figure a reader came for belongs in it. A scheme that is paused or changing says so in the note right under it.

*In code:* `answer` on the page’s entry in `rule-pages.ts` or `scheme-pages.ts`. `tests/gate2-pages.test.ts` counts the words.

### 2. Calculator, directly below the answer

- It opens on the worked case, already filled. Nobody signs up or gives a phone number.
- Rupee boxes are typed and take Indian commas (`25,00,000`). Sliders are only for a bounded range: rate, tenure, moratorium.
- The result names what it means for the borrower: the level, the amount short, the extra interest. A ratio alone is not enough.
- One drawing carries the page’s main point: a split bar, a before-and-after pair, a fee ladder. Lines and light fills, no solid dark blocks.
- The address keeps the reader’s figures (`history.replaceState`), with a `Copy link` button. The canonical link stays on the clean address.

*In code:* a `…Bench.tsx` built on `use-bench.ts` and the parts in `workbench.tsx`.

### 3. Four to six sections, each on one follow-up question

List the questions a borrower, an accountant and a loan officer would ask next. Give each its own `<h2>`. A heading names the topic and is never put as a question (D-UX-445): "Guarantee cover by borrower", not "How much is covered?". Real questions stay in the Q&A block. A section that answers no question a reader asked is cut.

### 4. Worked example and comparisons

- One fictional business, its figures reconciled: the parts add to the total, and the same amount reads the same everywhere on the page.
- One table of four to seven rows whose rows load the calculator.
- One comparison of tiers, methods or schemes.
- The checks a bank makes that a general summary leaves out. Examples: household drawings before the EMI, the second-year DSCR after a moratorium, capital per worker under PMEGP.

### 5. Sources by name, number and date

The Source section gives the issuing body, the document’s number and date, the paragraph where it helps, the day we read it, and a link to the official page. Say what the bank decides for itself. When a portal’s status can change, say when it was checked and where to look today. Rule text is paraphrased; when our reading and a common belief differ, use the official words.

No repo file names, decision numbers, test talk or placeholders reach a reader. `npm run seo-guard` stops them.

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

Our 40 to 60 words is a habit that keeps the answer short for the reader. It is not a Google rule.

## Checks before the draft PR

1. `slop-reader` reads every new string, before any screenshot.
2. The issued bank papers are byte-identical to `main`, unless the row is about them.
3. The built HTML of each route holds the answer, the tables, the sources, the questions and valid structured data: `npm run seo-guard`, `npm run thin`, `npm run slop`.
4. `npm run clip` and `npm run smoke`, then a look at each page at 390 and 1440 px, light and dark.
5. `npm test`, then `npm run ship`. The PR stays a draft until Rahul says "merge".

After it is live, watch impressions and clicks in Search Console’s Performance report. Upgrade the next page on what it shows.
