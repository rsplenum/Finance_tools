# antigravity.google: our go-to reference for design, the product intro and UI/UX (D-UX-388)

Rahul, 23-11-2026: antigravity.google is "a goldmine of lessons", the go-to source for this project's design, product intro film and UI/UX, and "don't take anything at face value, we have to adapt everything to our peculiar use cases. Context is everything." So this file is read first for any look, motion, film or flow question, and every line of it ends in **what it means for us**, never in "do as they do".

Read on 23-11-2026 with Playwright at 390 and 1440 px: the home page, the product pages, the use-case pages (finance among them), pricing, the docs, the menus and the footer, plus their hero film and IDE loop frame by frame and Rahul's two screen recordings. Measured as text; the captures stayed in the session's scratchpad. Nothing of Google's is taken: no words, images, video, logo, font or code. **Their intro film is kept as the yardstick** (Rahul, 26-11-2026: "Save this video in repo. This is antigravity video intro to its product and we want our product to be introduced like it too."): `antigravity-intro.mp4` beside this file, Rahul's phone recording of it (23-11-2026; 1080 × 2424, 60 fps, 17.2 s), in this private repo only to measure our films against (video-studio's `measure`, and by eye); never on the site, never cut into a film of ours (D-UX-393). It is a reference for how a product is introduced, never a pattern to copy (Rahul, 26-11-2026: "Antigravity video is reference in terms of product intro, we will not copy is exactly at all."): our films keep their own look, case and words, and take from it only what serves a borrower or a CA, as this file's opening says. Earlier readings: AG1 (13-10-2026, the home page's order, kept at the end), D-UX-385 (O1's ring), D-UX-386 and D-UX-387 (the three quiet layers).

## Why they and we differ (read this before borrowing anything)

| | Antigravity | Us |
|---|---|---|
| Who reads | Developers, curious, on a desktop, wanting to be impressed | A borrower or a CA, often on a phone, often anxious about money, wanting to be sure |
| What the page sells | A feeling of the future; the download | Trust in a figure; a paper a lender will accept |
| What a mistake costs | A bored visitor | A wrong loan decision, a rejected file |
| Time on page | Seconds of browsing | Many minutes of typing figures |
| Rule set | Their brand | Our lines that do not bend: the engine's figures (12), no default (14), the question ceiling (17), never "architect" (21), accessibility |

So: their spectacle belongs on our first screens and our endings; our working steps stay quiet. Their motion is decoration as often as meaning; ours must act out a meaning or go.

## The jewellery map: each effect, where they wear it, what it says, and where it goes on us

"Head jewellery on the hand" (Rahul): an effect worn in the wrong place says the wrong thing. Each row reads: the effect, where they use it, what it tells their reader, where it goes wrong, and our adaptation.

| Effect | Where they wear it | What it says | Where it goes wrong | Ours |
|---|---|---|---|---|
| Speck sky that stirs at the cursor | Home hero, closing stage; never on pricing or docs | "This is alive, it is new" | Never rests; not stopped under reduced motion | `sky.ts`: first screens and the closing only, rests by 5 s, still under reduced motion, never printed. Never behind figures or a working step |
| Heading typed behind a gradient caret | Every marketing heading | "The product writes for you" | A fast scroller, a screenshot or print meets a blank | `write.ts`: words only, never a figure; the whole text is in the page from the start (blank never reaches print, a screenshot or a reader); each letter lands in full ink, as theirs does, never a lighter tail behind the caret (it reads as a grey wave) |
| Rainbow edge glow sweeping a panel | The IDE loop, while the agent works; a still one round every film on their home | "The AI is working on this"; round a film, "this is the product, on the page" | Loops forever | **On a working page, one meaning: the engine is working or has just answered.** On home, each film and picture sits on the page with no panel or frame, set apart only by a still glow, brighter while its film plays (HOME5, `[data-halo]`; Rahul, 27-11-2026, set aside the one meaning there). Under the example card (`data-aura`, brightening as its chart's last mark lands), and around a verdict as it lands (`data-land`: the DSCR's answer, the report's benchmarks; D-UX-389); fades to a still glow; never on a question |
| Bars rising into a bell curve | Finance use-case card ("code-backed numerical verification") | "Calculations run as code you can audit" | Endless loop (WCAG 2.2.2) | Our rule 12 made visible: each tool's example card acts out its own answer once (ANIM1, built 23-11-2026: about a second, at rest by 1.5 s; D-UX-389) |
| Cards lifting on entry, glyph tile, ghost icon | Use-case cards | "Each of these is a separate gift" | Lift on every card is noise | Home: everything below a heading rises softly as it comes into view, one after another (`data-settle="rise"`; Rahul's note 3, HOME4, set aside "one lift per section"); a glyph only if it carries the tool's own mark |
| Small text swept in by a soft edge, line by line | Lines under headings, card text | "It is being written for you", without a caret on every line | A blank for a fast scroller | `data-sweep` (HOME4): words only, about 200 letters a second, held by CSS from the first paint, whole in print and for a reader |
| Icon row floating on a travelling sine wave | Feature icons | "Light, lifting off" | Floats forever (WCAG 2.2.2) | The six tools' own marks in the hero (HOME4, `wave.ts`): floats 4.5 s each time it comes into view, rests at once under the pointer or focus, still under reduced motion |
| Video growing from a card to full width | Home film | "Step inside the product" | Heavy; nothing for a phone | Our film is the engine's own pages on a dark stage, small and real (FILM1) |
| Pill captions over the film, no narration | Hero film | Names a part of the UI as it acts | Small text on moving video | One pill per beat, held long enough to read twice; captions also in the page as text |
| One black pill per view, one ghost pill | Everywhere | "This is the one thing to do" | Nothing | Already our principle 6; keep it strict on every step |
| Mega menu with a one-sentence statement and a "see overview" pill | Top bar, desktop | "Here is the map, and why each place" | Dims the whole page | Our four tools, each with its one sentence of what it gives; no dimming on a phone |
| Phone CTA becomes "send a link to your desktop" | Phone hero | "This needs a big screen" | Fine for them | Device-aware end: on a phone, "send the papers to my email" or "open on the laptop", once the tool has an answer (needs Rahul's yes, privacy: no address kept without consent) |
| Giant wordmark whose letters rise, one tips over | Footer | The name has a character | Nothing | The name, once chosen, acted out once in the footer (a plumb line settling, a scale coming level), still under reduced motion |
| Sticky text left, media right | Product pages | Read one idea while you see it | Breaks on a phone | Our "control beside its effect" (principle 4); on a phone the media goes above, never beside |
| No specks, no glow, numbered footnotes | Pricing and docs | "Here we are serious" | Nothing | Our working steps, tables, check pages and papers: quiet, footnoted, sourced |
| Dark rounded panel as a stage | Closing sections, film | "Here is the show" | Nothing | Our `stage`: endings and the film only |

## Their tokens, measured (for scale, not to copy)

- Type: Google Sans Flex. Headings at weight 450 with negative tracking: h1 80/88, h2 42 (tracking -0.73 px), 32 (-0.15), h3 22; on a phone 37.6, 28, 20. Eyebrow labels 12 px, weight 600, tracking +0.72. We keep our own face (Figtree); what we take is the light weight at display sizes and the tight tracking.
- Colour: ink #121317 on a cool grey scale (#fff, #f8f9fc, #eff2f7, #e6eaf0, #e1e6ec, #cdd4dc, #b2bbc5, #45474d, #2f3034, #212226, #18191d, #121317); link blue #3279f9. One ink, many quiet greys; colour arrives only with motion or meaning. Ours keeps marigold, margin and spark as its three colours of meaning.
- Shape: everything pressable is a pill (radius 9999); panels have 24 to 32 px corners.
- Motion: 0.12 to 0.3 s transitions on cubic-bezier(0.165, 0.84, 0.44, 1) and (0.22, 1, 0.36, 1): fast out, a long soft landing. The hero's specks move about 9,000 px in the first 3 s and about 960 px in the next 6 s: a burst, then a near rest. This is the curve to copy in spirit: arrive with energy, settle to calm.
- Light only on the marketing pages; dark only in the docs. Ours keeps both themes (principle 11, D-UX-91).

## Their product intro film, taken apart

The hero film is 15 s, one continuous shot (a scene detector found no cut):
1. The logo forms out of specks.
2. The name lockup.
3. The real UI, small, on black: one task with a glowing frame and a pill caption naming the view.
4. The result the task made (a working app).
5. An inbox of parallel tasks, each finishing.

What makes it work: one shot, no cut, so the eye never resets; the real product, small enough to be a picture rather than a page to read; one caption at a time; no narration; no zoom into text; a result, then scale ("many at once"). The IDE loop (12 s) adds the meaning of the glow: it sweeps while the AI works.

**Ours (FILM1)**: one case, 15 s, one shot: the answers go in → the engine works (the glow sweeps) → the verdict lands (the glow settles) → the paper. Our real pages small on a dark stage, one pill caption per beat, every figure from the engine for that case (rule 12), checked against its worked test; never the word "architect" (rule 21). Where we got stuck before (VID6, the "slides" film): too many cuts, figures to read, no single motion carrying the eye. Their lesson is fewer, larger moves.

## The yardstick for every film of ours (Rahul, 23-11-2026: "All video work to be tested and evaluated against antigravity video")

Their two films, measured with the studio's `node studio.mjs measure <file.mp4>` (rsplenum/video-studio), the files fetched into a session's scratchpad and never kept:

| Film | Length | Cuts | Still frames | Longest hold | Colours covering 90% | Dark |
|---|---|---|---|---|---|---|
| Their IDE loop (`an-ai-ide-core.mp4`, 1350 × 1350) | 12.1 s | 0 | 78% | 4.4 s | 3 | 0% |
| Their hero film (`hero_video.mp4`, 1920 × 1080) | 15.1 s | 2 (the logo forming) | 71% | 2.0 s | 2 | 63% |

A film of ours is judged against them before Rahul sees it, every row the same way:
1. **One shot**: 0 cuts by the measure, as their IDE loop. A cut the measure finds inside the product part is a fault (FILM1's 52 s cut had 2: a screen shown, then slid in again).
2. **No screen twice**: the filming script stops if a slide brings back the screen that left (`swipe` in `scripts/film1-clip.mjs`).
3. **Read on a phone**: the page filmed at phone width, whole across; the words on film no smaller than on the phone itself.
4. **Moving or reading, never idle**: no hold longer than the line on screen needs (characters ÷ 15 s, plus 1 s); their longest is 4.4 s.
5. **Calm colour**: theirs is two or three colours; ours keeps the glow for "working" only, so most frames stay the page's own few.
6. **Words frame it**: a title opens and closes it; a line under the page says what happens; a figure and its ₹ never part.
7. **Our weak points theirs has not**: rests by itself (no endless loop), a still for reduced motion, every figure checked against its worked test.

The table under each film's row gives theirs and ours side by side.

## Where they are weak (we do better here, on purpose)

- Reduced motion is not honoured. Ours: everything still under reduced motion, the page whole without motion.
- Typed or revealed content is blank for fast scrollers, print and screenshots. Ours: text in the page from the start; motion only paints it in.
- Loops that never stop (WCAG 2.2.2). Ours: every motion rests by 5 s.
- The cookie banner covers a third of a phone screen. Ours: no banner, because we set no cookies (`site/src/privacy.ts`); keep it so.
- Small grey body text at 13 to 14 px. Ours: body at 16 px or more, 4.5:1 at least.

## How to use this file

1. Start from our reader and the result wanted (`CLAUDE.md` lesson 2), then look here for how they solved the like problem.
2. Find the effect in the jewellery map; read its "Ours" column; if the context differs, write the difference in the row's plan in one line.
3. Never copy a word, picture, font, film or code; take the principle, the proportion and the timing.
4. A new reading of their site adds rows here, dated, rather than a new file.

## Appendix: the earlier home-page reading (AG1, D-UX-66, D-UX-67), kept as the record

### AG1: the home page, section by section (13-10-2026)
Heights in screens at 1440 px (390 px where it differs). Type: Google Sans Flex; display type at weight 450, tracking about -0.02em. Ink rgb(18, 19, 23), second lines rgb(69, 71, 77). Buttons are pills, about 10 by 24 px of padding, 44 to 47 px tall: ink filled, or a soft grey fill.

| # | Section | Height | What it does |
|---|---|---|---|
| - | Top bar | - | Logo, menus, one ink pill, a language pill; fixed, it steps out of the way while reading down. A one-line notice under it can be closed. |
| 1 | Hero | 1.0 (0.61) | A field of short dashes on a canvas that moves with the pointer; a small logo; the h1, 72 px (44 px on a phone), typed with a caret; one ink pill. |
| 2 | Film | 0.89 | A rounded light panel with a "play" pill: the product shown working. |
| 3 | Statement | 1.0 | A row of round chips, then one sentence at 54 px (34 px), typed. |
| 4 | Features | 3.1 | Four rows: a 42 px title as a link and a short text on the left, a picture of the feature on the right; a soft pill after the last. |
| 5 | Uses | 1.4 | A two-line heading and a line under it; a row of cards that slides sideways, with previous and next buttons. |
| 6 | Two ways in | 0.93 | Two columns: a small label, a heading, a grey line, a pill each. |
| 7 | Latest | 0.87 | A row of square cards: the newest posts. |
| 8 | Closing | 0.95 | A black rounded panel, coloured dashes, a white typed heading, white pills. |
| - | Foot | - | A line, columns of links, the name across the page in very large type, a bottom row. |

Motion besides: smooth scrolling taken over by script, a custom cursor, blocks rising into view.

### Ours on that map (`site/src/pages/index.astro`, `site/src/home/`)

AG1's map, kept as the record. From AG2 (14-10-2026, D-UX-72) home is FinSight's own: its parts, order and motion are in `docs/design-reference/finsight.md` (the rules of the look), and `statement` became `figures`, after `uses`.

| # | Theirs | Ours (`data-ag`) | What it shows |
|---|---|---|---|
| - | Top bar | the new look's top bar (`Base.astro`) | FinSight; the four tools by their short names (on a phone, a second row); the theme; the ink pill "Start a DSCR"; the notice: CMA data, the newest tool. Steps away while reading down, back on the way up or on focus. |
| 1 | Hero | `hero` | Dashes in a ring around the words (`spark` tokens), drifting in over 2.4 s, then moving only away from the pointer; the h1 typed in 1.6 s; the answer in words (`data-answer`); the ink pill and a soft pill to the tools. |
| 2 | Film | `story` | In place of a film, a DSCR statement building from the seven answers: fictional case S (a firm; Rs. 4,50,000 this year, no growth; Rs. 12,00,000 at 12% for 5 years), the answers one by one, each year's bar against the 1.20 line, the engine's verdict, Make it viable's longer repayment (+20 instalments) and the bars again, meeting the target. Every figure is the engine's (`story.ts`), held by `tests/home-story.test.ts` to the hand working of `tests/dscr-plan.test.ts` and to `planCheck`. "Stop and show it all" ends it. |
| 3 | Statement | `statement` | Chips of what the tools give, drifting with the scroll; the sentence: worked out in your browser, from rules with their sources and dates, what you type not sent. |
| 4 | Features | `tools` | The four tools, one row each: the name as the link, `what` and `gives` (D-UX-65), and a picture made from the page's own facts: the story's bars, the estimate's five levels (`architect.json`), the report's three statements, the CMA's six forms. |
| 5 | Uses | `uses` | Four people and the tool each needs: a shop owner, a family building, a chartered accountant, a business renewing its cash credit. Cards scroll sideways; Previous and Next. |
| 6 | Two ways in | `try` | For borrowers (the DSCR, ink pill); for CAs and DSAs (the project report and CMA data, soft pill). No prices. |
| 7 | Latest | `checked` | The rule files behind the figures, newest first, each with its date and review-by date (`engine/data/*.json`). |
| 8 | Closing | `closing` | The `stage` panel, dashes drifting in, a typed heading, an on-stage pill and a soft one. |
| - | Foot | the new look's foot | "Loan papers, worked out."; the tools; what happens to the figures; FinSight across the page, rising a letter at a time; the year. |

Not taken: the custom cursor and the smooth scroll taken over by script (heavy, and against keyboard and phone users); the film until FILM1 (now on the home: our own DSCR page filmed live, in a card, played once and resting at its end); Google Sans (Figtree, open, of a like round geometric feel); the language pill (one language today). The forbidden list built from this reading: `docs/DESIGN.md`, "The forbidden list".
