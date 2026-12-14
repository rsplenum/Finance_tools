---
name: no-slop
description: How to keep any page of this site from reading as AI slop - stock phrases, formula headings ("What / Why / How"), one template stretched over pages it does not fit, walls of prose, the same line said twice, no picture, and any comparison with or dig at accountants and consultants, who are our users. Use it whenever writing or changing the words or the layout of any page (Prices, About, Contact, the policies, a guide, the home, a tool's lead or headings), before handing a page to Rahul, and whenever `npm run slop` fails. Built from Rahul's review of 13-12-2026 (ledger UX-50, D-BIZ-56, D-TECH-144).
---

# No slop

Rahul, 13-12-2026, on Prices, Privacy, Terms, About and Contact: "the pricing page appears to be AI slop … i think they look like AI slop." Then: "dont do CA compare at all, CA are our potential client … record it and enforce checks for it so that we dont accidently build ai slop again in future. this is very important, top priority." Ledger UX-50, row SLOP1.

Slop is a page made by filling a template with prose, rather than by asking what this reader came to do here. It reads machine-made even when every sentence is true.

## The marks, and what to do in their place

1. **One template for every job.** Prices, About and Contact had the legal shell: "Arthaganit · Policies", "Last changed", 40 px headings over one paragraph each. Make each page for its job: Prices shows what you buy and a button to start; Contact gives the ways to reach us as buttons; About shows how a figure is made. Only the five legal pages (`LEGAL` in `scripts/slop.mjs`) use `Policy.astro`.
2. **Formula headings.** "What one payment opens / What stays free / How you pay", "Who we are / Why it exists", "X, never Y". Name the thing: "Payment", "Accounts", "Lenders decide". A question is fine when it is a step that asks the user something (D-UX-429).
3. **Stock phrases.** Seamless, unlock, empower, hassle-free, peace of mind, tailored, journey, robust, trusted by… (`STOCK` in the script). Say the plain fact instead.
4. **Said twice.** A lead repeated as the first line; four bullets that all end "its answer and its paper". Say it once, above the list (DESIGN.md "Say it once").
5. **A wall.** A paragraph of 280 words; a 6,000 px page with no contents. Split it; make a run of items a list; give a long page a contents list.
6. **No picture.** Five pages and not one image. Show the thing: the paper's real first page, what leaves the device as a drawing, the four steps of a figure (skill `show-dont-tell`).
7. **Hidden facts.** "Free today" was buried under prices, and the report's three levels had no word on what differs. Put first what the reader came for, and the difference beside each choice (`levels.json` `says`).
8. **Comparisons with accountants and consultants.** Never. No "instead of a CA", "pay someone and wait days", "a fraction of the fee", and on Prices no CA at all. They are our users (D-BIZ-56): About says the site is used by borrowers "and by the accountants and consultants who prepare papers for them".
9. **Invented warmth.** "We answer every message", "in Hindi or English" were promises no one had made. Write only what is true and kept; anything Rahul has not said is his to say.
10. **"Rs."** The tools say ₹ (the engine's `priceLine`).

## The check (D-TECH-144)

`npm run slop` reads every built page (`site/dist`, after `npm run build`): its text, title and description, Open Graph fields and the words in its attributes (`aria-label`, `title`, `alt`, `placeholder`), and the header and footer once a build. It also reads every string and template of two words or more in the built scripts, found by a real parser (`@babel/parser`, so an apostrophe never loses its place, and the data files inlined as `JSON.parse(...)` are read value by value): the words the tools draw in the browser and put in their PDF, Word and Excel copies. It runs in CI after the build (COPY7). It fails on: a stock phrase in the text, title or description, or in a tool's words ("paper" among them since UXR2: say report, statement, document or PDF; paper the stuff of a box passes); a dig at accountants or consultants, or a CA on Prices; more than two headings opening What/Why/How/Who/Where/When or one built "X, never Y"; a sentence of six words or more said twice on a page of prose; a list of four rows or more all ending in the same three words; a paragraph over 120 words; "Rs." before a figure, on a page or in a script; "Not understood" (say which figure, its unit and an example: `misread`); "Last changed" or "· Policies" off a legal page. Its rules are tested in `tests/slop.test.ts`.

When it fails, **rewrite the words**. Never loosen a rule, add to `STOCK`'s exceptions or to `KNOWN` to get green: `KNOWN` is empty since SLOP2 (13-12-2026) and stays so: a new finding is fixed, never listed. A rule that is wrong on plain words (a true false alarm) is changed with a test that shows the plain words passing, and named in the PR: "seamless joint" is a builder's word and passes, a row's name such as "PAPER1d" is not words (COPY7). A quote from a scheme's text that holds "Rs." is paraphrased in ₹, without quote marks.

The check catches marks, not taste. Before handing a page over, read it at 390 and 1440 px as the reader: does each block say something this reader needs, once, in the plainest words, with a picture where one says it faster? Rahul reviews the rest by eye.
