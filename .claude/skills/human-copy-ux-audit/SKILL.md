---
name: human-copy-ux-audit
description: A full audit of what Arthaganit says to its readers and how the screen says it - every page, tool, field, hint, error, state, accessible name, price, policy, guide, AI prompt and the PDF, Word and Excel it hands over - for copy that is generic, formulaic, awkward, compressed, vague, misleading, repetitive, hard to follow or that reads as machine-made, with a natural, professional, domain-correct replacement for each. Judges the words and their presentation, never who wrote them. Produces a prioritised Markdown report and edits no source unless asked. Use it when asked for a copy, wording, UX-writing, communication or "AI slop" review of a page, a journey or the whole site, before a release, or when `npm run slop` passes but the words still read wrong. It adds the semantic, domain, journey and visual review that the phrase check in skill `no-slop` and `scripts/slop.mjs` cannot do, and never replaces or weakens them.
---

# Human copy and UX communication audit

`no-slop` and `npm run slop` catch the marks of machine copy that a pattern can find: stock phrases, formula headings, a sentence said twice, a wall of text, "Rs.", a dig at accountants. This skill does what a pattern cannot: it reads each line in its place, for its reader, against the calculation behind it, and asks whether the reader understands it, trusts it and knows what to do next.

Three ground rules:

1. **Quality, not authorship.** Never claim, or imply, that a line was written by an AI. Human copy can be poor and AI-assisted copy can be excellent. A finding says what fails for the reader, in this place, and why. "Sounds like AI" is never a reason on its own.
2. **Report first.** The default output is an audit report with proposed replacements. Change no source file, no copy, no component, no test, no calculation and no skill unless the user explicitly asks for implementation in this session.
3. **The no-slop rules stand.** Run `npm run slop` and use its result. Never propose loosening a rule, adding to `STOCK`'s exceptions or to `KNOWN` to make it pass (skill `no-slop`). Where a rule misfires on correct domain language, report it as a detector finding with the test that would prove it (see "Automated checks").

## How to invoke

From Claude Code in this repository:

> Run `human-copy-ux-audit` across the entire repository. Audit all user-facing UI and generated-document language, not only the stock phrases caught by `npm run slop`. Inspect actual component context, financial terminology, mobile/desktop screenshots and the existing product rules. Produce a prioritised Markdown report with exact source paths, current wording, natural replacements and any rule that needs verification. Do not modify source files.

A narrower scope works the same way ("Run `human-copy-ux-audit` on `/pricing/` and the download gate"). Load these skills beside it, as CLAUDE.md lesson 0 asks: `plain-finance-copy` and `no-slop` always; `show-dont-tell`, `smooth-flow` and `walk-and-space` for the journey and visual review; `frontend-design:frontend-design` when the review touches layout or look (D-TECH-139); `lender-documents` when the PDF, Word or Excel copy is in scope; `money-maths-checks` and `loan-cash-model` when a finding touches what a figure means; `take-a-review` when Rahul's own notes are the input. The `writer` agent may draft replacements for a page's words, but it does not decide findings and it does not edit during an audit.

## Step 0: read the product rules before judging anything

Read these, whole where they are short, and use them as the project's editorial and product context:

- `.claude/skills/no-slop/SKILL.md`, `scripts/slop.mjs`, `tests/slop.test.ts`: what the deterministic check already holds.
- `docs/DESIGN.md`: in particular "Say it once", "No equations in a sentence", "No disclaimers", "No AI slop", "Room on purpose", "The wizard test", "The three moments", "Principles" and "Shared parts".
- `docs/lessons/words.md`, and the touching entries of `docs/lessons/rahul.md`.
- `PRODUCT.md` (users, positioning, evidence on hand: what must never be fabricated).
- `docs/rows/HOME6.md` and the latest UI/UX decisions: `grep -nE "^\| D-(UX|BIZ|TECH)-" docs/DECISIONS.md | tail -40`, and the ledger rows that touch the pages in scope in `docs/REVIEW-LEDGER.md` (UX-50 and UX-51 are the slop and whole-site reviews).
- `CLAUDE.md`: the lines on money, law and privacy (rules 12, 13, 14, 19, 21) bind every proposed replacement.
- The checks that already hold words: `tests/no-disclaimers.test.ts`, `tests/privacy.test.ts`, `tests/no-bank-name.test.ts`, `tests/architect.test.ts`, `tests/thin.test.ts`, `engine/words-check.ts` (no number said in words outside an engine slot).
- The real thing: the UI source, the word dictionaries, the document builders and any screenshots (the map is below).

Then write a short summary of the intended voice and list every stale or contradictory requirement you met. **Where documents conflict, say so in the report.** Prefer the latest explicit owner decision (a dated row in `docs/DECISIONS.md` carrying Rahul's words) over an older note, but never silently rewrite product policy: name the conflict, name what you followed, and leave the choice to Rahul. **Respect the latest approved home structure** (D-UX-442, HOME6: the long headline with its moving marks, the seven tool tiles under it, then the two beats and the close). A finding may say how the home's words or hierarchy could read better; it never recommends removing or reordering that structure without Rahul's approval.

### Conflicts known when this skill was written (14-12-2026)

Re-check each one at the start of an audit; report those still open in the report's scope section and drop those since settled.

1. **The name.** `PRODUCT.md` says "Name: Project FinSight"; D-BIZ-31 (23-11-2026) and `site/src/site.ts` `SITE_NAME` say Arthaganit, which replaced it. `docs/DESIGN.md` still calls the look "FinSight's own" (a design name, not the brand, but easily misread).
2. **Prices.** `PRODUCT.md` gives "Rs. 999 a report; Rs. 6,500 a year"; the engine's `engine/data/price.json` and D-BIZ-54 give the DSCR at ₹199, D-BIZ-58 a month's plan at ₹999. `PRODUCT.md` also writes "Rs.", which the slop check forbids on pages (`docs/DESIGN.md` "Acceptable and unacceptable" does too: "Short by Rs. 4,19,502"). A price in any finding comes from the engine, never from a note.
3. **"Pages now"** in `PRODUCT.md` lists home, DSCR, CMA, project report, estimate, contact, site map and the policies; the site also has eligibility, projections, repayment schedule, pricing, about, delivery, account, clients, samples and the guides.
4. **"Carry" a loan.** `docs/DESIGN.md` (three moments, block 1) quotes "Your business can carry up to about ₹12.36 lakh"; `docs/lessons/words.md` (EL-22) says income "supports" a loan, never "carries" it. The later lesson is Rahul's word; check which the pages say.
5. **Stock words that are domain words.** `STOCK` in `scripts/slop.mjs` bans "may fall by", "may fall to", "may rise to", "seamless" and "leverage" everywhere, built scripts included. In a genuine sensitivity explanation "may fall by" can be the precise phrase; "seamless" is correct for a construction joint; leverage is a financial ratio. See "Protect domain language" and "Automated checks".
6. **The lender decides.** D-UX-439 forbids a tool or its paper saying that the lender decides or what the paper is not; it allows the site's own About and Terms pages to say what the site is ("Lenders decide" on `/about/` and `/not-advice/` is within that). A recovery or advice line such as "Your lender may ask for records to support these figures" on a tool page needs checking against D-UX-439 before it is proposed there.
7. **Tools named in the docs that do not exist.** `docs/DESIGN.md` names `npm run design-review` and `npm run look`, and the `writer` agent names `npm run load`; none is in `package.json` today. Use the method below instead, and report the drift as P3.
8. **"As a person would to a friend"** (`docs/lessons/words.md`, EL-22) beside this skill's "natural does not mean chatty": read Rahul's line as plain and direct, never as warmth, jokes or filler. Not a conflict in practice; a recommendation that adds chattiness cites neither.

## Product and audience

Arthaganit is an Indian financial tools and document-preparation product. Its readers:

1. **Borrowers and small-business owners**, often using financial software for the first time, often on a phone, often reading English as a second language.
2. **DSAs, accountants, chartered accountants, consultants** and other professionals who prepare or review borrower documents.
3. **Lenders and credit officers**, who read the final PDF, Excel or Word copy.

Each surface has its own voice:

| Surface | Voice | Where it lives in this repo |
|---|---|---|
| Interactive interface | Plain, direct, natural English. An unfamiliar financial term is explained at first use; never patronising, never a concept made false by simplifying it. | Tool steps, questions, hints, read-backs, verdicts: `site/src/<tool>/`, `site/src/worked/`, `site/src/fields.tsx`, the `words.ts` dictionaries |
| Professional controls and detail views | Concise, accurate financial and banking vocabulary where that is the natural term. | Professional view, assumed boxes (`ProSlot` in `site/src/worked/Assumed.tsx`), Your case (`worked/Sheet.tsx`), tables, "More options" |
| Lender-facing documents | Formal, consistent accounting and banking language. Never turned into conversational or marketing copy. | `site/src/doc/`, `site/src/dscr/document.ts`, `site/src/report/words.ts`, `engine/report-compose.ts`, `engine/narrative.ts`, the Excel and Word builders |
| Legal, privacy and payment disclosures | Exact, restrained and legally reviewed. Never optimised for friendliness at the expense of accuracy. | `/privacy/`, `/terms/`, `/refunds/`, `/delivery/`, `/not-advice/` (`Policy.astro`, `site/src/policy.ts`, `site/src/privacy.ts`), the pay gate, `/pricing/` |

Accountants, consultants and DSAs are potential customers (D-BIZ-56). Never position Arthaganit by attacking them, implying they are unnecessary, or claiming the product replaces their professional judgement; a replacement that does any of these is itself a P0.

## Core editorial principle

**Write as a careful finance professional explaining the next step to a borrower: not as a marketer, a chatbot, or a template library.**

Natural does not mean chatty. No jokes, filler, fake warmth, slogans, forced empathy or conversational flourishes. Prefer specific nouns, ordinary verbs, short sentences and concrete explanations.

## What to inspect

Scan the entire repository, but separate customer-facing content from internal-only content. Leave out `node_modules/`, `.claude/worktrees/` (old agent copies of the repo), `site/dist/` as a source (read it as the rendered result, never cite it as where to fix), and `docs/archive/`.

Inspect, where present:

- Astro pages and layouts (`site/src/pages/`, `site/src/Base.astro`, `Policy.astro`, `site/src/home/`, `site/src/guide/`).
- Preact/TSX components (`site/src/**/*.tsx`).
- TypeScript/JavaScript UI strings and dictionaries (`site/src/words.ts`, `site/src/<tool>/words.ts`, `site/src/site.ts` `what` and `gives`, `site/src/prices.ts`, `site/src/menu.ts`).
- JSON or other content loaded into the interface (`engine/data/**/*.json` fields that are shown, such as `says`, a reason or a label: e.g. `engine/data/report/rules/levels.json`, `engine/data/price.json`, `engine/data/defaults.json` reasons).
- SEO titles, meta descriptions, Open Graph fields and page headings (`Base.astro` and each page's props; guide pages in `site/src/guide/`).
- Buttons, links, CTA labels, navigation and menus (`ToolsMenu.astro`, `AccountLinks.astro`, the footer in `Base.astro`).
- Field names, labels, hints, placeholders, examples, validation messages and helper text.
- Empty, loading, success, warning, error, confirmation and disabled states.
- Accessible names and descriptions: `aria-label`, `aria-labelledby`, `aria-describedby`, `title`, `alt`, tooltips and screen-reader-only (`sr-only`) content.
- Responsive variants: text that changes at different screen sizes (`sm:hidden`, `hidden lg:inline` and the like). Both variants are copy.
- Pricing, feature descriptions, plan entitlements, limits and payment explanations (`/pricing/`, the download gate, `site/src/pay.ts`, `PlanBuy.tsx`, `engine/price.ts`).
- Onboarding, how-to content, guides, FAQs and help text (`AskHelp`, "Why?" drawers, guide pages).
- Generated PDF, Word and Excel wording: report narratives, cover pages, footers, sample content (`site/src/pages/samples/`, `/project-report/specimen/`) and any disclaimer (there should be none: D-UX-439).
- Any text supplied to an AI model or generated dynamically from user input (`worker/src/draft.ts`, `worker/src/read.ts`, `worker/src/ai.ts`, `engine/narrative.ts`).
- Screenshots and page captures that show the words in their visual context (`docs/reviews/<row>/`, and the ones you take).

**Do not report** source comments, test names, internal identifiers or developer notes as UI defects, unless they are compiled into a prompt or flow into customer-facing output. **Do not report a phrase merely because it appears in a file**: find the surface where a user meets it (the route, the state, the element), or mark the finding "uncertain" with what would settle it.

## What to detect

Review for these problem classes. A phrase may fit more than one; give every class it fits.

1. **Generic AI / marketing language.** Empty claims, stock phrases, inflated adjectives, broad promises and slogans that could describe any product.
2. **Template-like writing.** Repeated intros, identical section patterns where the tasks differ, formula headings used without purpose, repeated conclusions, filler copy.
3. **Unnatural English.** Grammar defects, literal translations, odd collocations, broken fragments, unnatural word order, missing articles, unclear tense, unnatural idioms.
4. **Compressed language.** A sentence that tries to state several conditions, actions and outcomes at once; shorthand that saves space but makes the meaning hard to recover ("The bank the rest.", "A few questions give the limit…").
5. **Vague references.** An unclear "it", "this", "they", "the same", "the rest", "the whole", "the answer", or a label nobody explained ("It shows once these are given.").
6. **Unclear financial communication.** A metaphor where a metric should be named ("The weakest year's cover"), jargon with no explanation, mixed-up accounting categories, unclear units (₹ or ₹ lakh, a month or a year), or a description that does not match the engine's calculation.
7. **Misleading claims.** Guaranteed loan approval, guaranteed renewal ("Get your credit facility renewed."), bank acceptance, unsupported accuracy claims, user popularity, "free" features that are not free, privacy, speed, security or data-retention claims the implementation does not bear out.
8. **Weak error and recovery language.** A message that blames the user, says "Not understood", gives no next step, guesses the cause of a failure, or omits the field and the accepted format.
9. **Unclear CTA or status.** The user cannot tell what a button does, which step they are on, what has been saved, what is complete or what happens next.
10. **Repetition.** The same fact in the heading, the paragraph, the badge and the card; repeated words or sentences across a page or adjacent screens (DESIGN.md "Say it once": no word on more than three rows of a list).
11. **Audience mismatch.** Borrower copy that reads like an internal specification; lender output that is casual; professional controls that are condescending or vague.
12. **Trust and disclosure.** Unclear data flow (what leaves the device, to whom), a missing AI draft mark (CLAUDE.md rule 12: AI text is marked as a draft), contradictory privacy language, a hidden assumption (rule 14: every assumption shown with its reason), a confusing sample label, an unsupported claim about what a lender will do.
13. **Visual communication.** Hierarchy that gives every element equal weight, dense mobile layouts, labels apart from the numbers they explain, colour without meaning, unnecessary animation, sentences interrupted by layout or motion, weak contrast, an inaccessible reading order, controls hidden below long copy.
14. **Documentation drift.** Brand, feature, price, policy or terminology references that conflict across source-of-truth documents or between a document and the live code.

## Protect domain language: never ban words blindly

A global banned-word list is not the reasoning method. Classify each word in its context.

Terms that may be correct and must not be simplistically removed:

- DSCR / Debt Service Coverage Ratio
- CMA Forms I–VI
- EMI, moratorium, CC, OD, ITR, GST
- Working-capital limit, turnover method, working-capital gap
- Assets, liabilities, owners' funds, funds flow, cash flow
- Gross profit, net profit, depreciation, collateral, margin
- "May fall by" or "may rise to" in a genuine financial sensitivity explanation
- "Seamless joints" in a construction specification

When a technical term is correct but unfamiliar to a borrower, **keep the term and explain it briefly at first use** ("DSCR, the debt service coverage ratio: how many times the year's cash covers the year's loan payments"). Use the formal term in lender-facing output where it is the natural one.

The same word can be good or bad by use. "Leverage" can be a financial metric; "leverage our powerful platform" is generic marketing. "Seamless" can describe a physical joint; "seamless experience" is a vague claim. Say why the usage fails, never just flag the token. When a correct domain use is blocked by `STOCK` in `scripts/slop.mjs`, the finding goes to the detector section, not to the copy.

## Financial and product accuracy: non-negotiable

- Never alter a formula, rule, unit, financial year, amount, timing, eligibility condition, repayment method or threshold while rewriting copy. Read the engine function behind a figure before proposing words about it.
- Never invent a bank policy, lender rule, benchmark, rate, threshold, customer fact, testimonial, user count, endorsement or product capability (`PRODUCT.md` "Absent, never to be fabricated"; CLAUDE.md rule 13: rules and rates live only in dated `engine/data/` files).
- Never say a loan is approved, sanctioned, renewed or accepted unless a lender has made that decision ("ready to take to your lender", never "accepted": `docs/lessons/words.md`).
- Where the product only calculates an indicative result, use "estimate", "may", "based on the assumptions shown" or another precise qualifier. Keep "provisional" for figures that may still change (D-UX-88).
- Never infer a validation failure from a likely cause. Name the exact failed field, or recommend a neutral recovery message.
- Never rewrite a privacy, AI-provider, payment, security or retention claim before inspecting the implementation (`worker/`, `site/src/privacy.ts`, `site/src/download.ts`, the headers in `site/csp.mjs`) and the policy page. Mark an unverified claim for product or legal confirmation.
- Keep every dynamic placeholder, interpolation variable (`${…}`, `{name}`), pluralisation rule and date or number format intact in a replacement. Write a number as the engine's slot, never in words (`engine/words-check.ts`).
- Never change UI behaviour or the product's intended flow as part of a copy-only recommendation. A behaviour change is a separate recommendation, marked as such.
- Never add a disclaimer, and never propose a line saying what the tool or paper is not (D-UX-439); only Rahul adds one. Never call the tool, a page or a document an architect (rule 21).

## How to perform the audit

1. **Map the repository.** Identify the source directories, page routes (`site/src/pages/`), component systems (`site/src/worked/`, `site/src/fields.tsx`), content dictionaries (`words.ts` files, `site.ts`), document templates (`site/src/doc/`, `site/src/dscr/document.ts`, `engine/report-compose.ts`), tests, detector scripts (`scripts/slop.mjs`, `scripts/thin.mjs`), product guidance and available screenshots (`docs/reviews/`). `git ls-files site/src engine worker | grep -vE "test|\.d\.ts"` is a fair start.
2. **Read the project voice rules** (Step 0). Summarise the intended voice; list stale and contradictory requirements.
3. **Extract user-facing strings.** Static search and source reading first: the dictionaries; JSX text; the attributes (`rg -n 'aria-label|aria-labelledby|aria-describedby|aria-description|title=|alt=|placeholder=|sr-only' site/src`); toasts and errors (`rg -n "error|invalid|failed|Try again" site/src`); state words. Then confirm each string is rendered: find where its key or export is used and under which condition, and read it in the built page (`npm run build`, then the page's text in `site/dist`). Run `npm run slop` once for the deterministic baseline.
4. **Review in context.** For each phrase, read the component, the UI beside it, the purpose of the field and the engine or calculation logic it describes. Never propose a simplification that is financially inaccurate.
5. **Review the key journeys**, at minimum: the landing page (home); tool entry (each tool's first screen); validation errors; empty state; partial completion; the calculated result; the "why" explanation; edit and recalculate; the sample ("Load a worked example", `/samples/`); report preview; download (and the pay gate); `/pricing/`; `/about/`; `/contact/`; `/privacy/` and `/terms/`. Each tool's journey: DSCR, project report, CMA, estimate, eligibility, projections, repayment schedule.
6. **Review at real widths.** Where a build and a browser are available: `npm run build`, then a capture script in the scratchpad (JavaScript or TypeScript only, never Python: rule 24) that uses `serveDist()` from `scripts/serve-dist.mjs` and `launch()` from `scripts/browser.mjs`, and opens each journey at about **390 px** and **1440 px**, in **light and dark** (`colorScheme`), and with **reduced motion** (`reducedMotion: 'reduce'`). Capture the first view, the middle, the end, an error and the completed state. Read existing captures in `docs/reviews/` too. Keep new screenshots in the scratchpad or next to the report, never in source folders. If this cannot be done, **say so explicitly** in the report's limitations and lower the confidence of visual findings.
7. **Check consistency.** Compare terminology across product pages, result views and generated documents (one word for one idea: D-UX-88). Compare the live code with the latest owner-approved decisions. Flag stale documents rather than assuming which policy is correct.
8. **Prioritise.** Broken grammar, misleading claims and financial ambiguity before stylistic preference.
9. **Propose copy.** One best replacement; an alternative only where the trade-off is real. Prefer deletion where the sentence is redundant.
10. **Do not edit by default.** Produce findings and recommendations. Make source changes only when explicitly asked, and then as a separate step after the report.

## Severity and confidence

- **P0, fix now:** broken grammar, a materially false statement, a misleading lending or privacy claim, a contradictory action or status, or a financial meaning changed.
- **P1, high:** likely user confusion, poor recovery, an unclear metric, an unexplained key assumption, an unsubstantiated claim or a major UX communication failure.
- **P2, improve:** unnatural phrasing, verbosity, repetition, visual hierarchy or a minor terminology inconsistency.
- **P3, housekeeping:** stale documentation, dead strings, internal naming or a non-urgent consistency issue.

Confidence: **High** when the source and its context clearly support the finding; **Medium** when the issue is likely but a product rule must be checked; **Low** when screenshots or code do not establish the actual experience.

## The finding format

Every substantive finding carries all of these (the example shows the shape only; its line numbers are made up and it is not a real finding):

```markdown
### C-012 · P1 · Unclear financial communication, Vague reference
- **Where:** `site/src/dscr/words.ts:88-91` (route `/dscr/`, the answer, block 1) · screenshot `dscr-answer-390-light.png`
- **Now:** "The weakest year's cover."
- **Surface:** result heading on the DSCR answer; also read by screen readers as the block's name
- **Reader:** borrower (first-time), on a phone
- **Why it fails here:** "cover" is a metaphor standing in for the metric; the borrower cannot tell it is the DSCR, nor which year, and the figure beside it has no unit.
- **Replace with:** "Lowest DSCR: FY 2027–28" (keep the `${year}` slot as it is)
- **Check before merging:** the year is the engine's lowest-DSCR year (`engine/dscr.ts`), not the first year.
- **Confidence:** High
- **Status:** confirmed user-facing copy
```

The heading line carries the ID, the severity and the problem category or categories. "Where" is the source path and line range, or the route, the component and the screenshot name. "Now" is the exact current wording, or a faithful description of the visual issue. "Status" is one of: confirmed user-facing copy, dynamically generated text, document output, internal-only, or uncertain.

Consolidate the same issue across many fields into one **pattern** finding, listing every relevant path or representative examples with their count. Do not pad the report with an alphabetised banned-word list.

## The report

Save it as Markdown in the repository root (`COPY-UX-AUDIT-<dd-mm-yyyy>.md`) or in the folder the user names. Write nothing else in the repository during an audit. Its sections, in this order:

1. **Executive assessment.** A few sentences: how the product reads to each reader, the worst risks, the counts by severity.
2. **Scope, method and limitations.** What was read, which journeys and widths, what could not be run (a build, a browser, a state that needs a login or payment), and the source-of-truth conflicts still open.
3. **Findings summary by priority.** A table: ID, severity, category, surface, one-line problem.
4. **Detailed examples** with source locations and proposed replacements, in the finding format, P0 first.
5. **Product-specific language review.** DSCR, CMA, project report, estimate, eligibility, projections, repayment schedule: the terms each uses, whether one idea keeps one word across screen and document, and where a term needs a first-use explanation.
6. **Visual and responsive communication review.** The acceptance criteria below, answered per journey at 390 and 1440 px.
7. **Existing automated detector assessment.** What `npm run slop` catches, what it misses, and its false-positive risks, each with evidence (see "Automated checks").
8. **Terminology glossary / terms to preserve.** The domain terms that stay, the plain explanation used at first mention, and the one word chosen where the product uses several.
9. **Prioritised remediation plan.** Batches by severity and by file, so each can be one row; what needs Rahul, product or legal confirmation first.
10. **Release acceptance checklist.** The checklist below, ticked or open for this release.

## Visual review acceptance criteria

At 390 px and 1440 px, ask of each journey:

- Can the user identify the purpose of the page immediately?
- Does the main heading read naturally without relying on animation to make sense? (On the home, the long headline's moving marks are approved, D-UX-442: judge whether its words still read whole when motion is reduced, never whether the structure should stay.)
- Is the primary action obvious?
- Are labels next to the right values and controls?
- Can the user understand a result without reading a long paragraph?
- Are warnings and errors visible next to the relevant field or result?
- Does every colour, icon, animation, badge and border communicate something (DESIGN.md principle 10)?
- Does the content stay understandable with motion reduced or disabled?
- Can keyboard and assistive-technology users understand the same information (accessible names say what the visible label says; reading order follows the visual order)?
- Does a mobile user have to scroll through redundant prose before reaching the next useful action?

Never label a design "AI slop" because it uses cards, rounded corners, gradients or icons. Name the concrete communication failure: competing hierarchy, interruption, needless repetition, meaningless decoration, an unclear action or unreadable density.

## Good and bad copy

Prefer:

- "Enter an amount, for example ₹2 lakh."
- "The estimate appears when you enter these figures."
- "Lowest DSCR: FY 2027–28."
- "Assets are ₹X higher than liabilities and owners' funds."
- "Your lender may ask for records to support these figures." (on a tool page, check against D-UX-439 first: conflict 6)

Avoid:

- "Not understood. Type…"
- "It shows once these are given."
- "The weakest year's cover."
- "The report's words."
- "A few questions give the limit…"
- "The bank the rest."
- "Get your credit facility renewed."

The good examples are not templates. Always adapt them to the true calculation, the actual field and the reader's task.

## Automated checks

Recommend a change to `scripts/slop.mjs` only when a reproducible finding supports it. Any new deterministic rule must have:

- a focused test for the bad case, in `tests/slop.test.ts`;
- a test showing a legitimate domain usage passes;
- a clear statement of the surface it checks (page text, title and description, built-script strings, attributes);
- no blanket exception that would hide future customer-facing problems.

What the check does not read today, to be confirmed against the current script on each audit:

- **Attributes.** `text()` strips every tag with its attributes, so `aria-label`, `aria-description`, `placeholder`, `title`, `alt` and tooltips are never read on a page. Recommend extracting and checking them.
- **Outside `<main>`.** `mainOf()` reads only `<main>`: the header, menus and footer are read only through the built scripts, if at all.
- **Open Graph and other meta.** Only `<title>` and the description are read.
- **The built scripts** are read for stock phrases only, not for the accountant rule, "Rs." or a sentence said twice.
- **Meaning.** No rule can tell a vague "it", a compressed sentence, a misleading promise or a label that does not match its calculation: that is this skill's work.

False-positive risks: the domain terms of conflict 5 ("may fall by", "may rise to", "seamless" in construction, "leverage" as a ratio). Per skill `no-slop`, a rule that is wrong on plain words is changed with a test that shows the plain words passing and named in the PR, never answered by an exception list.

Keep comments and internal identifiers out of customer-copy results unless they are compiled into a prompt or customer output. **Never make an LLM score or an "AI probability" a CI gate.** This skill is for structured human review; the script is for deterministic patterns.

## Release acceptance checklist

Copy into section 10 of the report and tick per release:

- [ ] No P0 open: no broken grammar, false statement, misleading lending or privacy claim, contradictory status, or changed financial meaning.
- [ ] Every P1 fixed or accepted by Rahul in words.
- [ ] `npm run slop` passes with `KNOWN` empty.
- [ ] No approval, sanction, renewal or acceptance claimed; indicative results say so.
- [ ] Every domain term is explained at first use on borrower screens; lender documents keep the formal terms.
- [ ] Every error names the field, what is wrong and how to fix it, beside the field.
- [ ] Every CTA says what it does; every step says where the user is and what is left.
- [ ] Privacy, AI, payment and retention claims match the implementation and the policy pages; AI text is marked as a draft.
- [ ] No comparison with or dig at accountants, consultants or DSAs; no disclaimer added.
- [ ] Accessible names match visible labels; content reads with motion reduced; 390 and 1440 px, light and dark, walked.
- [ ] One word for one idea across screen, PDF, Word and Excel.
- [ ] Source-of-truth conflicts listed for Rahul, none silently resolved.

## After the audit

In the reply: the report's path, the counts by severity, the P0s in one line each, and the source-of-truth conflicts that need Rahul. Offer implementation as a separate step; when asked, fix by pattern across every tool (`take-a-review`), keep each change to words unless a behaviour change was agreed, and run the tests the touched files name (`npm run preflight -- <files>`) and `npm run slop` after the build.
