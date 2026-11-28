# FILM1: the 15 s intro film, one shot of one case

The row: `docs/HANDOFF.md`. Written 23-11-2026.

**The 15 s intro film, one shot of one case** (D-UX-388; the file's "product intro film" section). Where the "slides" films stuck (VID3c, VID6): many cuts and figures to read. Theirs: one shot, the real product small on a dark stage, one pill caption per beat, no narration, a result and then scale. Ours, five beats in one camera move: (1) a borrower's seven answers go into the DSCR (small, fast); (2) the engine works: the glow sweeps the panel; (3) the verdict lands, the glow settles, the year chart draws (ANIM1's motion); (4) the paper comes off the page; (5) the same case across the four tools, each answer landing. Recorded with Playwright from the live pages (no mock-up), one fictional case from the tests (rule 15), every figure the engine's, checked against its worked test (rule 12); never "architect" (rule 21); silent; captions in plain words, held long enough to read twice. Plan first: a beat sheet with seconds, then a contact sheet of 15 frames for Rahul's yes, then the render (out of git, as VID6b's). Where it plays: the home's `story` slot only if Rahul prefers it to the built story; a still poster under reduced motion


## Rahul's note on the first plan (23-11-2026): rejected, "a slideshow"

"I didn't ask for a slideshow … screenshot in the video with so much empty space … shown on phone and the viewer won't be able to make out anything." Rahul's reference: a phone recording of antigravity.google's SDK film (`docs/lessons/rahul.md`, "A film is the product moving"). The plan below is kept for its case, figures, checks and traps, which stand; its stage, camera and stills do not.

**The redo, recommended:**
- **Frame**: a near-square card (1080 × 1080), the product filling it; no dark stage around a small page. The film plays in a card on the home and reads at 360 px wide.
- **Camera**: one part at a time, close. Open on the profit box with ₹4,50,000 being typed, large; pull back to the answer card as "See your answer" goes in, the glow running round it; close on "₹9.56 lakh" and the 1.00; the press on "Repay over longer"; the figure turns to ₹12.52 lakh and the year chart draws, cropped to the chart. Moving every second, eased, no cuts.
- **Recorded as motion**: Playwright video (or a screencast at device scale 2) of the live page in one run, the camera a crop and zoom over that recording in ffmpeg; no stills.
- **Shown to Rahul as a rough clip** (a 10 to 15 s MP4 or WebM on Rahul's page), never a contact sheet.
- **Scope**: one tool, one case, one loop, as theirs. The paper and the four tools drop out of this film (each tool's card can get its own later); Rahul can put them back.

## The rough clip (23-11-2026): made, waiting on Rahul's word

`scripts/film1-clip.mjs` films the live DSCR at 1080 × 1080 and 30 fps, 24 s. Rahul on the first cut (18 s, nine question screens in five seconds): "too fast … from one screen to another it is too fast to make any sense at all." So three question screens are shown, each held to read, with soft fades between them. The other answers go in off film:

| Beat | Time | On screen |
|---|---|---|
| 1 | 0–4 s | Close (2.4×) on the profit box; ₹450000 typed key by key; "Reads as ₹4.5 lakh" held |
| 2 | 4–8 s | Fade to the loan box; ₹1200000 typed; "Reads as ₹12 lakh" held |
| 3 | 8–13 s | Fade to "See your answer"; the press; the edge glow sweeps while the engine answers; ₹9.56 lakh, 1.24 and 1.00 held about 3 s |
| 4 | 13–18 s | The camera glides to "5 years → 7 years 7 months"; the press on "Use this"; a fade to ₹12.52 lakh, 1.63 and 1.30, held |
| 5 | 18–24 s | The year chart draws; the camera drifts down it to 2033-34 at 1.30 |

How it is filmed: the studio's way (video-studio `lib/render.mjs`). The page's clock is paused, and each frame moves it 1/30 s along with every Web Animation (the camera, the glow, the page's own motion), then takes one 1080 px shot. A real-time recording dropped frames and put the 540 px page in one corner. The camera is an eased CSS transform on whichever layer is showing (Simple's questions are their own full-screen layer). A ring shows each press. There is no caption in the film: Antigravity's title is page text under the card, and ours goes the same way. The run stops if any figure on screen differs from the worked test.

    npm run build && CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/film1-clip.mjs <out-dir>

Open for Rahul's word: the pace (24 s now, against the 15 s planned), whether a one-line caption goes under the card on the home, and the loop.

## Self-check against the reference (23-11-2026), after Rahul: "It should be communicative otherwise it loses its purpose"

| What makes theirs work | Theirs | Our 24 s cut |
|---|---|---|
| One idea | Type a word, the whole file writes itself | Five beats: profit, loan, verdict, fix, year chart |
| The story reads without reading the detail | A few letters turn into a full file: the shape tells it | The viewer must read labels and know what a DSCR is |
| Words frame it | Title and a line under the card say what it is | None, in the film or under it |
| Length | 17 s, two moves, loops | 24 s, three fades |
| Close and legible, continuous, the glow means "working" | Yes | Yes |

**The redo, recommended**: one idea, "how much loan can your business carry, and the one tap that gets it through", in three beats of about 5 s each, 15 s, looping:
1. Two figures typed: the profit, then the loan asked for.
2. The verdict as a picture: ₹9.56 lakh, and the bar falling short of the ₹12 lakh asked for, in red, close.
3. One tap: the bar fills past ₹12 lakh and the figure turns to ₹12.52 lakh; pull back with the glow stilling. The year chart drops out.

There is one large caption a beat, in plain words: "Type two figures" / "See what your business can carry" / "One tap gets your loan through". It sits in the film, because films get shared alone. On the home, the title and a line go under the card, as theirs do.

## The third cut (23-11-2026), on Rahul: "crops the frame and cuts important context … without narration, the user will be left guessing … the transitions of the antigravity video are much better than ours"

`scripts/film1-clip.mjs`, 52.5 s, 1080 × 1350 (4:5), 30 fps; the poster for reduced motion is the frame "Now it can carry ₹12.52 lakh". What changed and why:

- **Nothing cut at the sides.** The page is filmed at phone width (400 CSS px at 2.7×), whole across, so its words are phone size on a phone. No push-in past 1.0; the answer opens pulled back to 0.72 (the tabs, Simple, the card), then comes in.
- **A line of narration under the page**, a band in the site's ink with key figures in marigold. It opens as the title over the first question ("A new firm needs a ₹12 lakh loan. Can its profit repay it?"), shrinks into the band, and grows back into the closing title ("Loan papers, worked out." over DSCR · Estimate · Project report · CMA data). Ten lines, each held at least its characters ÷ 15 s plus 1 s; the run stops if a line is cut short, if a line says "architect", or if a figure on screen differs from the worked test.
- **No dissolves.** Skipped question screens slide off left the way a phone form moves; long moves on the answer pull back mid-way (the camera "dips" to 0.6–0.7) so the eye keeps its place; the camera is the only thing that moves the view (the page's own scrolling is held still while filming).
- **Every screen on film is the live page**: who, new business, profit (typed), loan (typed), rate and years (typed), "See your answer", the verdict ₹9.56 lakh and the weakest year 1.00, "Repay over longer" pressed, ₹12.52 lakh, the year chart to 2033-34 at 1.30.

| Line | On screen |
|---|---|
| (title) A new firm needs a ₹12 lakh loan. Can its profit repay it? | The first question, dimmed |
| It answers a few plain questions. | Who is borrowing; a new business |
| First, its profit in a year: ₹4.5 lakh. | 450000 typed, "Reads as ₹4.5 lakh" |
| No other loans. It asks for ₹12 lakh. | 1200000 typed |
| At 12% a year, repaid over 5 years. | The rate, then the years |
| Then it does the sums a bank does. | "See your answer"; the glow runs |
| It can carry ₹9.56 lakh. Not enough. | Pulled back on the page, then the card |
| In its weakest year, cash only just covers what is due. | Lowest year 1.00, benchmark 1.25 |
| A way that works: repay over 7 years 7 months. | The card; "Use this" pressed |
| Now it can carry ₹12.52 lakh. Enough. | The card, 1.63 and 1.30 |
| Every year now has the cushion a bank looks for. | The year chart down to 2033-34 |
| (title) Loan papers, worked out. | The page pulled back |

Open for Rahul's word: the length (52 s; communication first, trimmed only on their word), 4:5 in place of the square (the band needs the room), and the words of each line.

## Rahul's word on the third cut (23-11-2026)

- **Length**: "it can be any length as long as it takes for effective communication rooted in context." The 52 s stands; the lines are cut only when they stop telling.
- **Shape**: Rahul left it to us. 4:5 stays: it is the tallest frame a phone feed shows whole, and the narration band needs the room under the page.
- **Words**: the lines stand, but "the rupee symbol and rupee amount should be together". "It asks for ₹12 / lakh" broke across two lines; so did "7 / years 7 months". Every figure in a line is now set in one piece (`white-space: nowrap` on the band's figures), and the run stops if a figure or ₹ sits outside one.
- **Fixed**: "between 2nd slide and third slide … the 2nd and 3rd slide appears twice in succession." A choice that answers a question (who borrows, a new business) moved the form on at once, a hard jump, and then the slide played the same screen sliding in again. Now the screen is held as a picture before the press, the form moves on under it, and the next screen is seen once, as it slides in (`choose`); the answer page slides in the same way after "See your answer", where it used to jump. The run stops if a slide brings back the screen that left. The studio's measure found the two jumps as cuts: 2 before, 0 after.
- **Judged against Antigravity's films** (the yardstick in `docs/design-reference/antigravity.md`):

| Measure (the studio's `measure`) | Their IDE loop | Their hero film | Our cut Rahul saw | Our cut now |
|---|---|---|---|---|
| Length | 12.1 s | 15.1 s | 52.5 s | 52.4 s |
| Cuts | 0 | 2 | 2 (the doubled screens) | 0 |
| Still frames | 78% | 71% | 65% | 64% |
| Longest hold | 4.4 s | 2.0 s | 3.7 s | 3.7 s |
| Colours covering 90% | 3 | 2 | 16 | 16 (the glow round the answer; calmer only on Rahul's word) |

## On the home (23-11-2026): finished

The accepted cut, set in a card on the home between the opening and the four tools (`site/src/home/Film.astro`, `film.ts`):

- **The card**: the film at 4:5, at most 26 rem wide (the width of a phone's screen on a desktop too), with its title "One loan, worked out" and one line under it, as Antigravity's. A "Read the film's words" list under it gives the twelve lines with their times (a screen reader, or anyone who would rather read; WCAG 1.2.1), and "Try it with your figures" opens the DSCR.
- **The motion**: plays once, muted, when half the card is in view; pauses when scrolled away and goes on when back; rests on its closing title with "Play again" (no endless loop). One button, Play or Pause, beside the title (WCAG 2.2.2). Under reduced motion only the still shows (the answer after the fix, ₹12.52 lakh) until the button is pressed. Without script, the browser's own controls.
- **The files**: `node scripts/film1-clip.mjs <out> --site` writes `site/public/film/dscr.webm` (AV1, 2.6 MB), `dscr.mp4` (H.264, 3.7 MB, for browsers without AV1), the still `dscr.jpg`, and `site/src/home/film.json` (the lines and their times, as said in that same run). Nothing loads until the card nears the screen (`preload="none"`).
- **Set aside**: "the render out of git". The home fetches nothing from another host (the site check), so the web copies live in git beside the page. The master stays out of git.
- **Checks**: `tests/home-film.test.ts` holds the listed words to case S's figures, the ₹ with its amount, and never "architect". The site check now fails a film that plays with no Pause button in sight, or that plays at all under reduced motion.

## D-POL-25 (26-11-2026): the film still shows the old rule

Case S now carries ₹9.11 lakh (was ₹9.56 lakh), and the shortest repayment that works is 7 years 10 months, 94 EMIs of ₹19,751.65 (was 7 years 7 months); 8 years gives 1.60, 1.53 without 2034-35, lowest 1.36. The film and its still, `site/src/home/film.json`, `CASE_S` in `tests/home-film.test.ts` and the lists of figures in `scripts/film1.mjs` and `scripts/film1-clip.mjs` all still hold the old figures: they agree with one another, not with the page. FILM1c's retake changes them in one run. Better still, let `tests/home-film.test.ts` take case S's figures from the engine, so the film can never fall behind the page again.

## FILM1c (26-11-2026): the retake for F-1

Done in one run of `node scripts/film1-clip.mjs <out> --site`, which rewrote the film, its still and `site/src/home/film.json`. The D-POL-25 section above is answered: every figure the film says, `scripts/film1.mjs` checks and `tests/home-film.test.ts` holds now comes from the map (`say()`, `scripts/figures.mjs`; `docs/twins.json`, held to the engine by `tests/map.test.ts`), so none is typed and the film cannot fall behind the page unnoticed.

- **Point 5, a caption once its figure is whole**: a figure the user types is a dashed blank in its line (`b.later`) and lands when the box holds all of it.
- **Points 4 and 10, eleven questions on film**: "It answers eleven plain questions.", the count read off the page's first screen; screens 4 to 7 pass as a quick flick, each answer pressed, under one line; the run stops if the counter skips a number.
- **D-POL-25**: "Use this" now gives 8 whole years; the film says ₹12.26 lakh, average 1.60 (1.53 without 2034-35), lowest 1.36.
- **Point 3, the paper**: the film types the made-up borrower and lender, downloads the PDF the page makes, holds its first page; the run stops unless that page shows the film's figures and the paper the largest loan (`pdftotext`).
- **Point 2, the close**: "Arthaganit. Loan papers, worked out.", the four ready tools and the two coming, arthaganit.com, each read from `site/src/site.ts` and `astro.config.mjs`.
- **Point 1, no word cut**: the site check's `clipSweep` (`scripts/design-checks.mjs`), on every state of every tool at 360, 390, 768, 1024, 1280 and 1440 px. Its first run found the year axis slicing a label, the charts on a sheet spilling at page size, and thumbnails slicing their last line; all three fixed as a class (the ledger, F-1 point 1).
- **Traps**: a press sent while the camera moves lands on what passes under it (`reach(el)` waits it out); `docs/GOTCHAS.md`.

**The figures, each worked a second way** (rule 15; the engine's own in `docs/twins.json`, held by `tests/map.test.ts`):

| On film | The engine | Second computation |
|---|---|---|
| EMI over 5 years | ₹26,693.34 | 12,00,000 × 0.01 ÷ (1 − 1.01^−60) = 26,693.34 |
| Interest over 5 years | ₹4,01,600 | 26,693.34 × 60 − 12,00,000 = 4,01,600.40 |
| Can carry, 5 years | ₹9.11 lakh | the D-POL-25 run (`tests/dscr-plan.test.ts`) |
| Average, lowest, 5 years | 1.24, 1.00 | the same |
| "Use this" | 8 years, 96 EMIs | whole years first (D-POL-24); 94 EMIs is the least that passes |
| EMI over 8 years | ₹19,503.41 | 12,00,000 × 0.01 ÷ (1 − 1.01^−96) = 19,503.41 |
| Interest over 8 years | ₹6,72,327 | 19,503.41 × 96 − 12,00,000 = 6,72,327.36 |
| Can carry, 8 years | ₹12.26 lakh (₹12,25,916) | worked again in Python this session: 12,25,916 |
| Average, without the last part year, lowest | 1.60, 1.53, 1.36 | the same Python run |

## FILM1d (demos made, 26-11-2026): the film made with video-studio

**Demos made, 26-11-2026, for Rahul's pick** (rsplenum/video-studio PR #19, branch `film1d-demos`; `node studio.mjs dscr-walkthrough --draft --demo <name>`). Three demos of the live DSCR page (case S), 4:5 at 1080×1350 with FILM1c's band of 104, every figure from the map, no sound; `GREENLIGHT.md` holds "Give me demos first", for draft demos only:
- (a) `work`, Make it work, 44.9 s: no cuts, still 74%, holds 2.71 s on average (longest 5.1 s).
- (b) `modes`, Simple's eleven questions to the answer, then the same case in Professional (its steps, the lender's checks, what we filled in), 40.7 s: no cuts, still 60%, holds 1.55 s (4.37 s).
- (c) `graphics`, each graphic whole, then "How it adds up", the loan's life and the paper with both benchmarks passed, 44.8 s: no cuts, still 63%, holds 2.28 s (4.07 s).
- Beside FILM1c (81.1 s, 3 cuts, still 65%, holds 1.7 s, 15 colours, 14% dark) and Antigravity's (17.25 s at 60 fps, no cuts, still 100%, holds 3.43 s, longest 8.63 s, 6 colours): no demo cuts, and (a) rests longest, nearest Antigravity's calm.

**The rig** (video-studio `lib/live.mjs`, point 14 as a class): on every frame at rest, no word and no marked box is shown in part, or the render stops (`partsCut`). The camera rests with the frame's edges in gaps; a stretch taller than the frame is shown smaller, never cut (`wholeRest`: the year by year and "How it adds up" rest smaller). A target with no box (hidden, or in a closed fold) stops the run. The trap, met three times: a press that re-lays the page (Professional, a fold opening, "Use this") is followed at once by framing what it opens, never a hold.

**Not on film yet**: Professional's last step (its year by year and the Excel, Word and PDF copies show only there; pressing it and waiting for the chart timed out, cause not found); the linked sliders and "See round N" (only for a plan, until TWIN2); the target's two levels (`site/src/dscr/Levels.tsx`); the pictures beside the answer (`Pictures.tsx`, not shown at 400 px).

**Found on the page**: the Simple button says "10 questions" (`AUDITED_WALK.length`, `site/src/dscr/Worked.tsx:267`), but a business without audited accounts, as case S, walks the plan's 11 ("1 of 11"). Not changed here; for Rahul or the writer: "10 or 11 questions" or the count once the year is known.

**Rahul's review of the demos (F-2, 26-11-2026; `docs/REVIEW-LEDGER.md`, "Films")**: an outside review he passed on (word for word: `docs/design-reviews/2026-11-26-film1d-demos-review.md`) and his own notes. The length stays ("I don't agree with shortening the duration"); the rest holds: balanced pace with placed pauses, an informative open and close, camera work far beyond a scroll and a zoom (a floating card on a soft canvas, depth carousel, rack focus, blur only in motion, a tactile "Use this"), what looks chosen is what is chosen, nothing in part on any frame (moves too), every Professional step glimpsed; and "experiment … not only what I can tell". No demo is picked: FILM1e makes new demos with all of it first.

**Next**: FILM1e in a fresh session: new demos built on F-2, several variants tried, then Rahul's word, then the film.


Rahul's notes on FILM1c, each a row of F-1 in `docs/REVIEW-LEDGER.md` (points 11 to 15), in his words:
- 11: "The make it work section needs to be discussed more in the video and we should use video studio tool we made." "The video should not look like a slide show."
- 12: "Show that we offer simple and professional mode also and how it caters to professionals also."
- 13: "All the cool graphics we have used in the dscr module should be shown in the video."
- 14: "If a frame is shown, make sure there is nothing important that is cropped. As it looks bad when you see part of something."
- 15: "Don't worry about video length." "Focus on quality and sophistication."
- Meanwhile: "Keep the new work and put it up on the site." FILM1c is the home's film until FILM1d replaces it.

**Rahul at the start (26-11-2026), on the first concept (a borrower's day, a story):** "This is our reference. Remember Antigravity.google. We evaluate us with that reference. We don't want radically different direction. Give me demos first." "We are not doing a story." And, on `film1-redo.mp4` (the third cut, 52.5 s, made by `scripts/film1-clip.mjs`, which borrows the studio's frame-by-frame method but lives here): "This is not new direction, we produced the attached file." And: "Remember I said this is our best work so far" (at its merge, 23-11-2026: "our best video intro so far"). FILM1c is that film retaken for F-1 and the one on the site now (81 s, `site/public/film/dscr.mp4`; "Keep the new work and put it up on the site"). FILM1c is FILM1d's base, never a new film: its look, pace, 4:5 frame, line under the page and method stay, and FILM1d adds what points 11 to 15 ask (Make it work told fully, Simple and Professional, every graphic whole, nothing cropped); each demo is judged first beside FILM1c, then beside Antigravity's. FILM1d keeps FILM1's direction; "use video studio" means the studio's renderer, measure and checks take over that script's work. The creative department's three concepts and story stages, which this plan put first, were a wrong turn and are set aside for this film (one concept was made, `films/dscr-walkthrough/concepts.md`, kept as a record). The way now:
1. **Demos first**: two or three rough clips, 20 to 40 s each, of the live DSCR page (case S) in video-studio's renderer (`lib/render.mjs`, frame by frame), each one part of the film in Antigravity's way: the product filling the frame, close, moving every second, no cuts, a line in plain words under it. Recommended: (a) Make it work: the miss, the plans with their price, the sliders, the pass; (b) Simple, then the same case in Professional; (c) the graphics, each whole. Each measured with the studio's `measure` beside FILM1c and Antigravity's films (`docs/design-reference/antigravity.md`) before Rahul sees it.
2. **Rahul picks** from the demos; then the whole film, built from the demo he picks, judged the same way.
3. **The studio's film gate** refuses a render until `films/dscr-walkthrough/GREENLIGHT.md` holds Rahul's words: write "Give me demos first" there for draft demos only, and say so to Rahul in a line.
4. **The reference**: Rahul's phone recording of Antigravity's intro is kept at `docs/design-reference/antigravity-intro.mp4` (26-11-2026, on his word; D-UX-393): every demo and film is measured beside it.

Earlier plan, set aside: **How**: in a fresh session with `rsplenum/video-studio` attached, its creative department first (three concepts from makers who never see each other, a reviewer, then the story, boards and an animatic for Rahul's word), production only after. Case S, every figure from the map (`say()`, `scripts/figures.mjs`), the real page and the real paper, never "architect" (rule 21). FILM1c's checks still hold (`scripts/film1-clip.mjs`): a figure shows only once whole, the counter 1 to 11, the paper read back, the close.

**The heart, making the loan work** (point 11): it misses (weakest year 1.00 against 1.25); why, as the target's two levels; the ways that work with the price of each (8 whole years: ₹2,70,727 more interest; the shortest, 7 years 10 months); which to pick and why; what the bank then sees.

**Both ways in** (point 12): Simple, eleven plain questions to an answer; Professional, the same case opened by a professional: every field in guided steps, the lender's four checks each a fold, what was assumed and its Change, the past audited years, the statement and the year by year, the Excel and Word copies to work on.

**Every DSCR graphic on film** (point 13; each part's file, so the maker can find it):

| Graphic | Where |
|---|---|
| The answer: who, the one figure large, the bar of what the business carries against the ask | `site/src/dscr/Case.tsx` (`Answer`) |
| "Reads as ₹12 lakh" under each figure as it is typed | `site/src/worked/Ask.tsx`, its words in `site/src/dscr/words.ts` |
| The year by year: cash for the loan against what falls due, one rupee scale, the tightest year marked, the part years muted | `site/src/worked/YearChart.tsx`, `Bars.tsx` |
| The ratio by year against the bank's line, a year below it told three ways | `site/src/worked/Levels.tsx`, `level-scale.ts` |
| Why it does not work yet: the target's two levels as bars | `site/src/dscr/Levels.tsx` |
| Make it work: the ready plans with their cost, the linked sliders, "See round N" | `site/src/dscr/MakeItWork.tsx`, `site/src/MakeItWork.tsx` |
| The pictures beside the answer: met or missed, the room to move and its grid of instalments | `site/src/dscr/Pictures.tsx` |
| What we filled in, as a term sheet, each line with Change | `site/src/dscr/Worked.tsx` |
| The schedule as the loan's life: the loan and the whole interest as one bar, the years on one axis | `site/src/dscr/Schedule.tsx`, `site/src/worked/schedule.ts` |
| One question at a time in a sheet that rides the keyboard; the steps with the live answer at the foot | `site/src/worked/Sheet.tsx`, `Steps.tsx` |
| The swipe between cards | `site/src/worked/swipe.ts` |
| The paper: page 1 one picture, the chapters as the lender's questions | `site/src/dscr/document.ts`, `site/src/doc/layout.ts` |

Read each part before boarding it; this list is a start, not the set (rule 16): a graphic found on the page and missing here goes on film too.

**No part of anything** (point 14, a class for every film): a frame shows a figure, a chart, a card, a sheet or a word whole, or not at all. The rig checks it on every frame, as the site's `clipSweep` does on a page: each marked box whole inside the frame, or the run stops.

**Length and finish** (point 15): no cap on the tool's film; the 30-second silent hero stays HERO1's (D-UX-390). Judged on quality against the yardstick (`docs/design-reference/antigravity.md`).

## The Monday films (D-UX-394, 26-11-2026): FILM1f, FILM2, FILM3, FILM4, HERO1, one at a time

Rahul, 26-11-2026: "Fix the bugs in the dscr video currently on the website. Make a video for project report cma and construction estimate and Hero video. Do it as efficiently as possible." The site goes up on Monday 30-11-2026. Rahul chose one session at a time: each starts when the last has finished.

**For every film.** One film, no variants, no demos (video-studio's bold-variants skill is set aside this round). The base is FILM1c, the DSCR film on the site (`site/public/film/dscr.mp4`; video-studio `videos/dscr-walkthrough` at commit f7e5da0; "The third cut" and "FILM1c" above): each new film is its sibling, the same look, camera, captions, pace and close, so the films read as one family. Never FILM1e's rig (`lib/live.mjs`, `scenes/dscr-live/demos.mjs`), its floating card, carousel, deck or lifts. Inspiration for transitions and pace: Antigravity's intro (`docs/design-reference/antigravity-intro.mp4`, `antigravity.md`), taken only where it plainly beats FILM1c. F-1 and F-2 in `docs/REVIEW-LEDGER.md`: nothing important cut by the frame's edge on any frame, readable on a phone, quality over length, no slideshow. Every figure from the page's worked test (rules 12, 15); never "architect" (rule 21). Steps: add rsplenum/video-studio (add_repo), a branch from its main, reproduce FILM1c's recipe, make `videos/<film>` from it, render, check every frame, send Rahul the mp4 itself (SendUserFile) the moment a full draft exists; then put it on its page (`site/public/film/<film>.mp4`, `.webm`, poster, held the way the DSCR page holds FILM1c), `npm run ship`, draft PR, ready when CI is green; PR the video-studio branch too. Touch only your film's folder and your row; shared code only for a real bug, in its own commit. Budget M each.

| Row | The film | The case (checked against) | The one idea |
|---|---|---|---|
| FILM1f | FILM1c's bugs fixed, its look, pace and length kept: frame by frame, anything cut by the frame's edge (F-1 point 14), a step skipped or the counter jumping (point 10), text too small for a phone, a figure unlike the page's, a glitch; then mark FILM1e archived in video-studio (`films/dscr-walkthrough/GREENLIGHT.md`, `CLAUDE.md`: FILM1c is the base; a bold choice must beat the approved film side by side before Rahul sees it) | case S (`tests/home-story.test.ts`, `tests/dscr-plan.test.ts`) | as FILM1c |
| FILM2 | the project report page, live at phone width (`videos/project-report`, `report.mp4`) | the snack maker, `tests/report-example.test.ts` | a few answers about the business become a bank-ready report: the year table, cash against repayments, the paper |
| FILM3 | the estimate page (`videos/estimate`, `estimate.mp4`) | the Pune flat, `site/src/home/story.ts` and its test | what the work will cost, trade by trade, before anyone quotes |
| FILM4 | the CMA page (`videos/cma`, `cma.mp4`) | the electrical trader, `site/src/cma/home-case.ts` and its test | the bank's CMA forms filled from the firm's own figures, each tied together |
| HERO1 | about 30 s, silent, the four tools a few seconds each, their best shots from FILM1f to FILM4 (`videos/hero`), in the home's hero slot (HOME2); rests at its end, still under reduced motion; Antigravity's intro is the bar here most of all | each tool's case above | your figures in, a bank-ready answer out |

Starter prompt for each: "Read 'The Monday films' in `docs/rows/FILM1.md`, then build <row>."

## FILM1f (27-11-2026): FILM1c's bugs fixed, frame by frame

**Kept:** FILM1c's look, pace, words and length (80.7 s, 2,421 frames at 30 fps; FILM1c was 81.1 s). Same recipe, `scripts/film1-clip.mjs`; FILM1e's rig and demos unused.

**How the bugs were found.** The script now checks every frame at rest (no camera move, no slide, no title or paper over the page) for point 14: each line of words and each box with its own fill, border or shadow must be whole inside the frame (from 0 to the band's top) or wholly out of it. `FILM_CUTS=list` lists them; a plain run stops at the first. The first run with the check found 834 such frames; after the fixes, none.

**What was cut, and the fix:**
1. **A question's help picture cut by the band** (most frames). The question screens now end at the last gap above the band: a help picture that would be cut is not shown, the screen's own fill below it.
2. **Camera rests across a line or a box** (the answer, the year bars, Repay over longer, the report form). The camera's rest now slides from the focus asked for to the nearest place where both edges of the frame fall in gaps and the element flown to stays whole. Rows that touch (the year bars) are tried at their exact edges.
3. **The page re-laid under a still camera:** "Use this" and "Get the report" open what is below them, and the lender's box commits its words on leaving it. The camera now leaves at once after each press, and the box is left before the camera moves, so the move happens on film rather than under a resting frame.
4. **The PDF close-up** cut a row of figures: it now rests between the paper's rows, read by `pdftotext`.

The check ignores text for screen readers only and anything inside a closed fold (it is not drawn).

**Steps and figures:** all 11 questions seen, in order; every figure on screen and on the paper agrees with the map (`docs/twins.json`, held to the engine by `tests/map.test.ts`), as before.

**Seen, not changed:** faint 1-px vertical lines on some frames (e.g. beside "The report" heading), as in FILM1c. Most likely Chromium's paint of masked layers at the film's 2.7 scale, not part of the page; left as they were.

**For Rahul:**
- video-studio could not be reached from this session (adding the repository was refused), so FILM1e's archive note there is not written. FILM1f and FILM6 are made with this repo's scripts.
- Still open from the handoff: the Simple button says "10 questions", case S asks 11 (the film says eleven, which is what it shows).

### FILM1f, second pass (28-11-2026): today's page filmed again

The film merged on 27-11 (PR #276) was of the page before NEW4, TWIN2, RATIOS and TAX1. Filmed again from today's page with the same script, look, words and pace (79.9 s; it was 80.7 s). Found frame by frame, with the fix:

1. **Make it work, 46.2 to 48.7 s of the first retake (not in the merged film): the next plan cut by the band.** Today's page has "Bring your own money" right under "Repay over longer"; the card above is almost as tall as the frame, so no rest at full size had both edges in gaps, and the camera rested with the new card sliced by the band for 2.4 s (74 frames). Fix, as a class: when no clean rest exists at the scale asked, the camera stands back a touch, at most a tenth, until one does (`fly`, `scripts/film1-clip.mjs`).
2. **The paper's close-up, 70.5 to 74.7 s: the form behind showed over its top.** The close-up's window reached above the paper's top edge, so the page's "Prepared by" and half of its box showed in a strip over the paper. Fix: the close-up never reaches above the paper's top or below its foot.
3. **The close, 74.7 s: "Loan eligibility" listed as Soon.** It is Ready on today's site (`site/src/site.ts`); read afresh by the same run.
4. **The band, 18 to 34 s of the second retake: the words gone.** Caught in review: "It asks for ₹12 lakh", "At 12% a year, over 5 years" and "Drawn in October 2026…" showed only as their figures landed, the band empty the rest of the time, though the run had set every line. A line's fade-out, cancelled on the band's own box, stayed painted at nothing in Chrome's layers. Fix: each line fades on its own span, never the box; and a check of the rendered film (white words in the band through every line's reading time, letters ÷ 15 s + 1 s) passes on the merged film and on this one.
5. **The answer, 34.5 s: the page's top no longer showed above the verdict.** Today's page has the Simple/Professional switch above the answer, so the camera, aimed from the card, no longer reached the top. Fix: it aims where the page's top sits at the frame's top, as the merged film opens.

Checked and fine: all 11 questions seen, in order; every figure on screen and on the paper agrees with the map (case S unchanged by TAX1: no loss year); no frame at rest cuts a line or a box (the per-frame check, zero after the fixes); the band's words at 23 px read at about 20 px in the home's card on a 390 px phone.

**For Rahul (FILM1f):** video-studio could not be reached again: adding it was refused by this session's safety guard and a plain clone has no access, so nothing is pushed there and FILM1e's archive note in it is still unwritten. The film is made, as before, with this repo's `scripts/film1-clip.mjs`.

## FILM1e (demos made, 26-11-2026): F-2 built, six demos for Rahul's pick

**Archived by Rahul, 26-11-2026** (D-UX-394): "All demos are a big big downgrade from the video that is currently on the website." FILM1c is the base; what follows is kept as a record, not a plan.

**Demos made, 26-11-2026** (rsplenum/video-studio PR #21, branch `film1e`, on the film skills of PR #20; `node studio.mjs make videos/dscr-walkthrough --draft --demo <name>`). Case S on the live page at phone width, 4:5 at 1080×1350, the band of 104, every figure from the map, no sound. The page is a rounded card floating on a soft canvas with a shadow that grows as it lifts; each demo but `modes` and `graphics` is one film with one beat changed, so a pick is a flag:

| Demo | What changes | Length | Still | Holds (longest) | Cut frames |
|---|---|---|---|---|---|
| `film` | the film: the cold open, the carousel, the press, the payoff, two closes | 52.9 s | 89% | 3.21 s (5.43 s) | 0 (42 frames mid-move, edges faded) |
| `choice-deck` | the ways dealt as a deck | 52.9 s | 89% | 3.21 s (5.43 s) | 0 (42) |
| `open-land` | the card landing in place of the cold open | 52.9 s | 89% | 3.49 s (5.43 s) | 0 (47) |
| `payoff-proof` | the miss and the pass side by side after the press | 59.6 s | 89% | 3.14 s (5.43 s) | 0 (42) |
| `modes` | Simple's every question, then every Professional step to its last | 67.7 s | 79% | 1.58 s (4.87 s) | 0 (185) |
| `graphics` | every graphic whole | 44.9 s | 85% | 2.07 s (4.1 s) | 0 (373); the cut the measure reads at 16.17 s is a fast move |

Beside FILM1c (81.1 s, still 65%, holds 1.7 s) and Antigravity's (17.25 s, still 100%, holds 3.43 s, longest 8.63 s).

**The film** (`film`): frame 1 is the miss lifted off the page, large and sharp over the page blurred behind it, the line already there ("A new firm asks ₹12 lakh. It can carry ₹9.11 lakh."); it settles home, the two ratios marked amber; "Ways that work" lift off the page into a depth carousel, each card with its price; "Use this" is pressed as a finger would (the dot first, the button down to 96%, a ripple), and the new figures land whole as the camera arrives (the old ones blur out, never a roll: F-2 point 11); the glow comes only now, behind the card, and the marks turn green; then close A, a seamless loop for the site (its own file, `-loop.mp4`), and close B, the lockup: Arthaganit, the home page's line read live, and arthaganit.com.

**The variants, one beat each**: `choice-deck` the ways as a stacked deck dealt one by one; `open-land` the card landing (a step back and down, settled in 450 ms) instead of the cold open; `payoff-proof` the miss and the pass side by side for a beat after the press (the unasked one: proof, not claims). `modes`: Simple's every question, each swap blurring through, then the same case in Professional, each of its five steps glimpsed from its top to its Next, the answer, the year by year chart, "How it adds up" opened, and the report's three copies (F-2 point 7). `graphics`: FILM1d's (c) on the new rig, to the PDF's benchmarks.

**My pick**: `payoff-proof`. The same firm, ₹9.11 lakh before and ₹12.26 lakh over 8 years, side by side for a beat, is the one frame that shows what the tool does with no claim in words; it costs 6.8 s, inside the length Rahul kept. Of the other beats: the dealt deck reads well but slower than the carousel; the landing is quieter than the cold open and loses frame 1's line, so the cold open stays.

**The rig** (video-studio `lib/live.mjs`): the floating card, lifts (a piece of the page taken off and placed in depth), the depth carousel and deck, the press, the glow, two closes; the point-14 check on every frame, moves included, with the edges faded only mid-move; the focus-ring check (what looks chosen is chosen, F-2 point 5); every camera move 500 ms or less, eased, long travel with a dip (a pull back mid-flight). Found and fixed: the check read a move with a pull back as a rest, because it measured speed at the layer's origin, which holds still while the card's edges move; it now measures at the card's edges (`edgeSpeed`, tested), and a card shown in part mid-dip no longer fails as cut. A panel's bare strip at a frame's edge (the years chart's dark foot, a pale box's top) passed because no word was cut; a box with its own fill, border or shadow now counts, crossed by an edge only through its content (`boxesOf`, `boxBands`, tested). A piece lifted from below the view came out as its button alone: the site writes headings in and settles blocks only once in view, so a picture is taken with the letters let go, the blocks settled and the pinned header hidden (`snap`); and a block still hanging 1.5rem up when a rest was chosen landed through the frame's edge, so blocks in reach drop into place first (`settleIn`, tested); and a rest whose edge stopped exactly at the foot of a box's words showed its bare strip whole (the paper's "Address, purpose and GSTIN" in `modes`), so each box's empty band now reaches 2 px into its content (tested).

**Not changed, for Rahul or the writer**: the Simple button still says "10 questions" and case S walks 11 (FILM1d's finding); the film's lines give no count. In Professional the figures are the same as Simple's (1.24 and 1.00), as they should be.

**Next**: Rahul picks (one demo, or a beat from each); then the film is rendered final, put on the site in FILM1c's place (`site/public/film/dscr.mp4`, the home's slot), and FILM2 to FILM4 follow it.

## FILM2 to FILM4: the kit first (moved from the handoff, 26-11-2026)
**Set aside by Rahul, 26-11-2026** (F-1 point 11): no kit in this repo; each film is made with `rsplenum/video-studio` as FILM1d: its renderer, demos first, no story (D-UX-392). What FILM1c's script checks (figures whole before they show, every question on film, the paper read back, the close) moves with it.

Rahul, 23-11-2026: "similar videos for project report, estimate and CMA data". First lift FILM1's camera, line, slide, press and checks out of `scripts/film1-clip.mjs` into one kit (`scripts/film/kit.mjs`) that all four films use, so a fix lands in all; then a beat sheet as a table of lines, a rough clip for Rahul, judged against Antigravity's films (the yardstick) before Rahul sees it. The case, the idea and the yardstick of each are in its row in `docs/HANDOFF.md`.

## The beat sheet (23-11-2026, first plan, rejected as a slideshow)

One case: **case S** of `tests/home-story.test.ts` and `tests/dscr-plan.test.ts`, a new partnership firm, profit before interest, depreciation and tax ₹4,50,000 a year with no growth, asking ₹12 lakh at 12% over 5 years, drawn October 2026, by EMI. It answers Simple's eleven new-business questions (D-UX-384) exactly as the test types them. One camera move on a dark stage (`--desk`), the page in the light theme, small; one pill caption at the foot, each held at least twice its characters ÷ 15 s (needs 2.5, 2.1, 3.2, 2.7 and 3.2 s; gets 2.8, 2.3, 3.9, 2.8 and 3.2, then rests).

| Beat | Seconds | Caption (held ≥ 2 × characters ÷ 15 s) | What the camera sees |
|---|---|---|---|
| 1 | 0.0 – 2.8 | A few plain answers | The DSCR's questions, small, the answers going in fast (who, new business, profit, loan, rate, years, when). Zoom 0.56 → 0.64 |
| 2 | 2.8 – 5.1 | It does the sums | "See your answer" pressed; the glow sweeps once round the panel (the conic glow of `[data-aura]`) |
| 3 | 5.1 – 9.0 | It finds the way to pass | The verdict lands: can carry about ₹9.56 lakh of ₹12 lakh; average 1.24, lowest 1.00 in 2030-31. The glow settles. One press on "Repay over longer: 7 years 7 months" and it passes: ₹12.52 lakh, 1.63 and 1.30. The year chart draws (ANIM1's motion), 2.74 … 1.30 in 2033-34 |
| 4 | 9.0 – 11.8 | A paper for the bank | The page dims; the real PDF's first page (borrower "Asha Traders", lender "Example Bank, Pune") lifts off it and grows |
| 5 | 11.8 – 15.0 | Loan papers, worked out. | The paper takes the first place; the estimate, the project report and the CMA example cards land beside it one after another, each acting out its answer. Rests at 15.0 s: this last frame is the poster |

Under reduced motion the poster (frame 15) shows, still. Silent. Never "architect" (the script throws if a card says it).

**The figures, each with its second computation** (rule 12, 15). The script `scripts/film1.mjs` fails unless the live page says every one; independent Python checks, this session:

| On screen | The engine's page | Second computation |
|---|---|---|
| EMI over 60 | ₹26,693.34 | 26,693.3372 |
| Interest over 60 | ₹4,01,600 | 4,01,600.23 |
| Can carry | ₹9.56 lakh (borrow ₹9,55,644) | 9,55,644.87 at the lowest year's 1.25 |
| Average, lowest | 1.24, 1.00 in 2030-31 | 3,21,236 ÷ 3,20,320 = 1.00 (the test's sums) |
| The fix | 7 years 7 months (91 instalments) | the test's "+31 instalments" |
| EMI over 91 | ₹20,145.98 | 20,145.9814 |
| Interest over 91 | ₹6,33,284 | 6,33,284.31 |
| Can carry after | ₹12.52 lakh | 12,51,722.34 |
| Average, lowest after | 1.63, 1.30 in 2033-34 | 3,14,983 ÷ 2,41,752 = 1.30; years 2.744, 1.451 … 1.303, 15.37 |
| The paper | Asha Traders, 1.30, 1.63 | read back by `pdftotext` from the downloaded PDF |

The other three cards are each their own worked case (the 2BHK in Pune, the snack maker, the electrical trader), checked by ANIM1's tests. Until CASE1 makes one case run through all four tools, beat 5 never claims "the same case": the caption names the product, not the case.

**For Rahul's yes** (the contact sheet: the link in `docs/HANDOFF.md`'s FILM1 row):
1. Beat 3 shows a miss, then one press that makes it pass. Recommended: it is the product's best moment and Simple cannot type 91 instalments directly.
2. Beat 5: case S's paper plus the three tools' own examples, until CASE1.
3. The end line is the site's own "Loan papers, worked out."; the name is not chosen yet.

**The render, after the yes** (out of git, as VID6b's): `scripts/film1.mjs` is the beat sheet as code. Record each state with Playwright's `recordVideo` at 1440×900, place it on the 1920×1080 stage by the same camera (zoom and focus point per frame, eased between), compose with ffmpeg at 30 fps, H.264 and a WebM; the poster is frame 15 as AVIF and JPEG. Then the home's `story` slot only if Rahul prefers it to the built story.

**Traps met** (also in `docs/GOTCHAS.md`): Playwright's `setFixedTime` freezes the typed headings blank, use `clock.install`; Simple's buttons are found by `main button:visible` with `hasText`, not by role name; three "Use this" buttons, so the fix is `getByTestId('use-longer')`; a shot taken under 900 ms after scrolling to "Year by year" catches its heading half typed; the script must live in `scripts/` (ESM resolution) and launch Chromium from `CHROMIUM_PATH`.

Run: `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/film1.mjs <out>` after `npm run build`; it writes 15 frames, `frames.json` and the shots, and fails if any figure on screen differs from the worked test.
