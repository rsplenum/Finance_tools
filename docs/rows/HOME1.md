# HOME1: the home page from Rahul's Claude Design demo

Size L, effort high. Ledger UX-3.2. Design: `docs/design-reference/home1/Home Review.dc.html`, **Turn 7 (7a), "The page moves only when you do"**, at 1440 and 390 px; turns 1 to 6 are its history. Turn 1 (1a) is the critique of today's home, 13 points, with `assets/crit/*.jpg`. `readme.md` is the design project's own notes (its "Ledger" system: Young Serif, Kalam, cream ruled paper is an earlier direction; 7a uses Anek and Figtree, as the site does).

Backup of the old site: main at **2e27acf** (02-12-2026), restorable from git at any time; Cloudflare Pages keeps every past deploy (one-click rollback). The session's proxy refused to push a tag `site-before-home1` (git push and the API both); a backup branch waits on Rahul's yes.

## Rahul's word (02-12-2026)

- Build 7a "as you recommend", with these changes.
- **Remove** "Free. No sign-up. Your figures stay in your browser" (it shows on the phone in 7a; it does not go on the desktop either).
- **The headline rewritten** (his ask): the tools are do-it-yourself, so no "we make"; the same four linked phrases.
- **Keep the old site as a backup**: the tag above.
- **The modules get the redesign too**: "the whole website should look coherent and cut from the same cloth". HOME1 sets the shared parts and the top bar and footer on every page; then a row per tool (below).

## The page (7a, with the recommended changes)

1. Top bar: the logo, "Artha" alternating English and अर्थ, "ganit" staying English; a quiet theme switch; on a phone one "Tools ▾" button.
2. Headline as the menu, 80 px desktop, 40 px phone. Words:
   "Make the *project report* your bank reads [pages], *show a new loan can be repaid* [1.36× odometer], get your *cash credit renewed* [↻] and work out *the home loan you can get* [₹48 L]."
   Links: report, dscr, projections, eligibility. Scroll plays each phrase's mark and rewinds it (ruled paper under the report, the cover line crossing 1.25 and turning green, marigold filling the renewal, the eligibility fill to its red line); off-register red and marigold settling into one print. Pointing lifts the tile; a click opens it.
   Under it on the phone (and desktop): "Understand your business. Plan your finances. Prepare for funding."
3. Seven tiles: 4 columns (report spans 2) / 2 on a phone; name, a small film on white, one big figure. Films play while hovered, or as the tile scrolls into view on a phone; they rest on their last frame.
   **Each tile's figure is an answer from its tool's fictional sample, worked by the engine** (rule 12): 7a's "3, I–VI, 5, +3, 4, EMI" are counts, not answers; only 1.36 and ₹48 L are. If the eligibility sample does not give ₹48 L, the page shows the engine's figure (headline pill too).
4. A tile opens in place, full width (view transition): the question, "It asks / You get / Made for", the sample sheet with its film, and **one real "Open the …" link**. No "Click again to open"; the close button is not nested inside a link.
5. Night closing band: "Read your business's figures, *know your loan*, and *have the papers ready* before you meet the lender." (links cma, schedule, report), then the seven tool buttons. **The footer's own tool list becomes one "All tools" link** (critique 13: the list showed four times).
6. Dark mode built too; reduced motion shows the final frame; one TypeScript clock, nothing moves unless the reader does.

Replaces today's wave, fan, typed statement and side-swapping rows (`site/src/home/`). Keep the approved DSCR film (FILM1c) where the DSCR tile opens.

## After HOME1: the same cloth on every tool

One row each, in this order, each in its own session: DSCR, project report, eligibility, schedule, estimate, projections, CMA. Each brings its first screen, result and buttons onto HOME1's shared parts (type, colours, tile, sheet card, night band, marks). Rows to add to `docs/HANDOFF.md` when HOME1 merges.

## Built 02-12-2026, for Rahul's word

Before and after: https://claude.ai/artifact/96AEsgajSupQPpejhDShkr (private to Rahul). Parts: `site/src/home/` (`Headline.astro`, `Tiles.astro`, `tiles.ts`, `tile-films.ts`, `tile-icons.ts`, `clock.ts`, `home.css`), the top bar and footer in `Base.astro`, the theme sign in `ThemeToggle.astro`. Each tile's figure is held against a hand computation in `tests/home-tiles.test.ts`; the eligibility's sample gives ₹1.41 crore, so the pill says that, not 7a's ₹48 L. The site check's HOME1 block holds the links, the seven tiles, one link in an open tile, the footer's one "All tools" and the last frame under reduced motion.

## Rahul's review 1 (02-12-2026, on #365's preview), ledger UX-4: the plan

Size M, on this branch and PR #365. Fixes, each walked at 390 and 1440 px, light and dark, under reduced motion too:

1. **Scroll drives the marks (UX-4.1).** Nothing in the headline plays on landing: the page opens on each phrase's mark at its start, and each mark advances and rewinds with the scroll, in step with it (`clock.ts`: `--p` from the scroll position alone, no time-eased intro; a pinned headline over a run of scroll if a desktop's first screen leaves too little to scroll). The night band's marks the same. Tile films keep to pointing (desktop) and to the tile's place on the screen (phone), scrubbed by scroll on a phone, not timed. Reduced motion: the last frame, as now. The site check's HOME1 block gains: at scroll 0, every `--p` is 0.
2. **The logo (UX-4.2).** "Artha" alternates English and अर्थ; "ganit" stays English in a second colour (the marigold or red of the marks, measured AA on light and dark), the same in the top bar and the footer on every page (`Base.astro`, `global.css`).
3. **The footer (UX-4.3)** redesigned in 7a's cloth (paper, Anek heads, the marks' colours, the logo), on every page; still one "All tools" link.
4. **The tools menu (UX-4.4)**: the phone's dark "Tools ▾" pill and the list it opens, and the desktop's tool list on the other pages, redesigned in the same cloth: each tool with its icon from `tile-icons.ts`, one part for every page.
5. **The report first and two wide (UX-4.5)**: the tiles' order report, DSCR, CMA, estimate, projections, eligibility, schedule (`tiles.ts`, `tests/home-tiles.test.ts`), the night band's buttons in the same order.


## Rahul's review 1: built (02-12-2026, #365)

All five on this branch, walked at 390 and 1440 px, light and dark, the dark menu and the tool pages too:

1. **Marks with the scroll.** The hero headline and its line stand pinned under the bar (`[data-stage]`, `home.css`); the tiles rise over them as one opaque sheet. `--p` is the scroll over the measured run (`clock.ts`: the tiles' top meeting the headline's foot, about 0.38 of a phone's screen and 0.4 of a desktop's), so it is 0 on landing, whole as the tiles arrive, and rewinds. Tile films: pointed at on a desktop, scrubbed by place on a phone.
2. **The name**, one part (`Logo.astro`, `logo.ts`): "Artha" and अर्थ turn each 160 px and on pointing; "ganit" in `--logo-2`, red on paper (5.2:1), marigold at night (10:1); the box fits each word.
3. **The footer** on every page: the name, the promise in Anek with a marigold underline, caps labels, the ink "All tools →" pill, the privacy line; home ends on the name, page-wide.
4. **The tools menu**, one part (`ToolsMenu.astro`) from one list (`tool-cards.ts`, which the tiles now read too): chips in the tiles' colours with their icons; a sheet from the ink pill below 1280 px (1024 on home), the bar's list above it on tool pages.
5. **Order**: report, DSCR, CMA, estimate, projections, eligibility, schedule; the report two wide on every width.

The site check now fails a mark above 0 at scroll 0, one not whole after most of a screen, one not rewound, a name without its second colour, and a menu out of order or without chips.

Left: `home.ts`, `Scene.astro` and `scene.ts` are no longer on the home; `tests/home-story.test.ts` still reads them, so they go with the first tool row that drops that test. On a desktop the home's top bar has no tool list (the headline is the menu); every other page keeps it.

## Rahul's review 2 (02-12-2026, #365), ledger UX-5: built

Rahul: the text's motion and colour must lower the load and draw focus, not distract; the name turns on its own, not with the scroll; are the underlines, shadows and yellow blocks focus or noise? Walked mid-scroll at 390 and 1440 px, light and dark, before and after.

1. **One mark (UX-5.1, UX-5.3).** Six kinds of mark in one sentence (ruled paper, the cover line, two marigold blocks, a ruler, words changing colour) and red and marigold shadows doubling each marked word while it drew are gone (they set aside 7a's per-phrase marks). Every tool phrase now has one marigold underline, drawn under its words with the scroll in reading order (`home.css`, `.hl-d`); pointing or focus turns it to ink and dims the other phrases. The words stay full ink. Each tool's own picture is its pill.
2. **The pills' figures (UX-5.3).** The odometer rolled from "0.00×" and "₹0.00Cr", figures no tool gave: each pill now shows its engine figure from the first frame.
3. **The name (UX-5.2).** `logo.ts`: its own clock, Artha 5.2 s, अर्थ 2.8 s, the first turn at 2.4 s; pointing or focus holds it (WCAG 2.2.2's pause); it rests while the tab is hidden and, under reduced motion, does not turn by itself. It no longer reads the scroll.

Ideas not built, for Rahul's word (UX-5.4):
- **Reading light**: words not yet reached in a paler ink, darkening in reading order as the scroll reaches them, so the eye has one place to be. Cost: the first screen opens half pale.
- **Marigold for one meaning on the whole page**: the report's tile is a marigold block as large as the headline; in ink or paper it would leave marigold to "opens a tool".
- **The name rests after a few turns** (say four, then only on pointing), if its turning keeps catching the eye while reading.

## Rahul's review 3 (02-12-2026, #365), ledger UX-6: built

Rahul accepted the three ideas above, and asked: no navy in light mode, a gap above the headline, better icons than the pills that spread the line, and a new colour for the report. Walked at 390 and 1440 px, light and dark, at rest and mid-scroll.

1. **Reading light (UX-6.1).** `Headline.astro` gives each word its place (`--i`); one reading head `--h` runs from the clause read on landing (the hero's first seven words) to past the last word with the scroll. A word not yet reached stands at half ink (the floor for 3:1 contrast on a large headline, both modes; 24% failed the site check) and comes to full ink half a word ahead of the head. Punctuation follows its word. Without script or under reduced motion every word stands in ink.
2. **Icons, not pills (UX-6.4).** Each tool phrase ends with its tool's icon (`tile-icons.ts`, `ICON_PATHS`), raised like a footnote mark, 0.46 em, its room held from the first frame and tied to the last word. The marigold line is drawn per word (a background, so it breaks with the lines), and the icon draws itself stroke by stroke after it. Nothing moves the line.
3. **One light ground (UX-6.2).** The night band and the DSCR's years band take navy only in dark mode.
4. **The gap (UX-6.3).** The pinned headline sits 2.25 to 3 rem under the bar, and as far from the top when the bar hides.
5. **The report in green (UX-6.5).** New tokens `--t-green` and `--t-mint`; marigold on home is now only "this opens a tool".
6. **The name rests (UX-6.1).** After four turns it stays on "Artha"; pointing turns it.

Left: the DSCR film's poster keeps its navy frame (the approved FILM1c; a new render would change it). The DSCR and eligibility tiles keep small marigold figures on ink.

## Rahul's correction (02-12-2026, #365), ledger UX-6.4 reopened: built

Rahul: "I meant I wanted it this way but done better", with a video of reboot.studio (glossy objects open room in the sentence as the reading reaches them). We had read UX-6.4's "spreading" as the fault.

- **The tile.** Each tool phrase ends in a small app-style tile, 0.8 em, in its tool's colour (`tool-cards.ts`, new `tile`: report green, DSCR ink, CMA and estimate red, projections sky, eligibility indigo, schedule amber; pale looks deepened so a white mark reads), lit from the top left with a bright edge, a coloured glow and a contact shadow on the line; the mark from `tile-icons.ts` in white. `aria-hidden`: the phrase is the link.
- **The motion.** Room opens after the phrase's last word with the reading head (`--h`, scrubbed with the clock's catch-up, eased by a smoothstep over about one word). Once two-thirds open, `clock.ts` marks it `data-in` (out again a quarter-word earlier, so a page at rest never flickers) and the tile springs in on its own 0.8 s clock: from a third of its size, turned 16°, a damped spring with a 9% overshoot (`linear()`, a cubic-bezier where unsupported); its strokes draw after, one by one. Back up the page it drops in 0.2 s and the room closes with the scroll. The report's tile stands in from the first frame (its phrase is in the clause read on landing), so nothing springs on landing.
- **The line.** The comma or stop after a tile rides in the same unbreakable span, so neither a tile nor a comma starts a line alone. The pinned headline's run is measured with every room open, so the rising tiles stop below the extra line an opened room can make.
- **Kept**: the reading light, the underline, the light ground, the top gap, the green report.
- **Reduced motion and no script**: every room open, every tile still, its mark drawn.

Walked at 390 and 1440 px, light and dark, at the top, mid-scroll and at the end, and frame by frame through one spring (70 ms apart). The site check's UX-6.4 lines now find the icon inside its tile and fail a room open at the top or after scrolling back, one not open, in and lit once read, and one not open and still under reduced motion.

## Rahul's review 4 (02-12-2026, after #365 merged), ledger UX-7: built

1. **The gap (UX-7.1).** The tiles start about an eighth of the screen under the headline (`max(5rem, 12svh)` on a phone, `max(6rem, 14svh)` from 1024 px), not 30%; the reading run is the distance to the headline's foot, floor 80 px. The stage keeps 3 rem under the headline so its last line never peeks below the tiles.
2. **The line under the headline (UX-7.2)** removed: the closing sentence carries it.
3. **The bottom (UX-7.3).** The closing band is Rahul's sentence alone; it reads to the end by the page's last scroll. The footer on every page is one strip: privacy line; the name, the year; policies and site map in one grid. `Logo.astro` lost its `big` form, `global.css` the `foot-*` and `wordmark` styles.
4. **The DSCR's different line (UX-7.4).** The "answers kept" line of the DSCR, project report, estimate and CMA moved from their first screen's foot to under the intro, as `ToolHead.astro` does for the rest: the same bottom on every page.

Walked at 390 and 1440 px, light and dark, home and the DSCR; the four first screens at 390 and 1440 px.

## Rahul's review 5 (04-12-2026, a recording of reboot.studio scrolled whole), ledger UX-10: built

"What refinement can you do on the home screen." A repeat of UX-8.1 and UX-6.4. Read beside the recording, frame by frame, two things set reboot apart from ours:

1. **Its small things are the thing itself, doing what the sentence says** (a score ring that fills to 100, a calendar that turns its month, the team's faces), each a different shape. Ours were one rounded square in seven colours with a line mark. Now `home/objects.ts` draws an object a tool from its tile's sample, every length and figure the engine's: the report's pages fan and take a tick; the DSCR's ring sweeps past the benchmark's notch to 1.36×, the figure standing from the first frame (UX-5.3); a calendar's leaf turns from 26-27 to 27-28 and a renewal mark lands; a house rises, its roof drops on, its door lights; a lens comes to rest on the CMA's limit; the loan's years stand as bars of principal and interest. An object lands on the old spring, then its parts act once, each at its own time, and stand still (under a second and a half). `TILE_MARKS` is gone; the menu's icons are untouched.
2. **It is read at the scroll's own pace.** Ours was pinned, read in about 100 px of scroll, then covered by the tiles (UX-4.1's stage, UX-7.1's short gap). Now the headline goes up the screen with the scroll; its reading head runs until its last line stands three-tenths of the way down (about 190 px on a phone, 200 on a desktop), so the line being read stays in the upper part of the screen; the tiles follow. The headline keeps the height it has with every room open, so an opening room never moves the tiles.

Kept: the marigold line under each phrase (it says "this opens a tool"; reboot has none), pale words at half ink (the contrast floor), nothing playing on landing, the report's object standing on landing. The lines' leading went from 1.04 to 1.08 (the night band's 1.02 to 1.06) to seat the objects, now 1.04em tall.

Not touched, open for Rahul's word: the tiles below; a fixed foot button like reboot's pill.

The site check now holds: each phrase ends on its own object, no two tools the same; the headline goes up with the scroll, never pinned. Walked at 390 and 1440 px, light and dark, reduced motion; a clip of today beside the new, the same scroll, went to Rahul with the PR.

## Rahul's review 6 (05-12-2026, two desktop recordings: ours and reboot.studio), ledger UX-16: built

"The desktop version homepage has finishing issues ... Identify what needs polish and refinement in out design and do it." A repeat of UX-10, UX-8.1 and UX-6.4: those refined the headline and left the tiles. Read side by side, the reference keeps everything on one grid, straight and sharp; ours did not, in seven places (the ledger has each):

1. **One calm grid.** On a desktop the report tile lies sideways, figure left and picture right, so both rows are one height; labels sit under their figures; a picture's words show only where they can be read (a box of 21rem or more), else the shapes alone.
2. **A tile opens under its row.** The tile stays, marked open; its panel takes the whole width below that row with a notch at the tile (`--r2`, `--r4` in `Tiles.astro` order the grid; `openTiles()` in `clock.ts`). This sets aside 7a's "the tile is replaced by its panel": that left a hole and a lone tile. Nothing scrolls while the panel opens; the page settles after.
3. **The sheet is straight, and all seven alike.** No tilt; on Rahul's word the DSCR's sheet shows its drawing, not the old video (`Film.astro`, `film.ts`, `films.ts` and `site/public/film/` are left in the repo, unused by the home).
4. **Small things.** No ring left after a mouse close; no band edge under the closing sentence in dark; the comma against the lens.

The site check now holds: an opened tile stays in place above its panel, and no opened panel shows a video. Walked at 390, 1100, 1440 and 1536 px, light and dark, with motion, reduced motion and no script.

## Rahul's review 7 (05-12-2026, on #384), ledger UX-17: built

"It looks odd, like you are sitting in the front row seat of a theatre and the screen looks giant." Review 6 compared the two recordings part by part and never measured them for size. Measured at the same 1536 px: the reference's sentence is about 40 px in a column 860 px wide (56% of the screen), objects twice the words' height; ours was about 88 px across 1420 px (92%), tiles edge to edge.

Now, from 1024 px (the phone is unchanged): the sentence is 48 px in a column of 56rem, leading 1.5, each object 1.5em tall in a room one line high (`home.css`); the page is one centred column of 70rem (`WIDE` in `index.astro`; the bar and the foot follow through `--page-w` in `Base.astro`); the tiles' names, figures and padding and the opened tile's type come down with it. The headline and both tile rows stand in one screen of 1536 by 800. This sets aside 7a's "80 px at 1440".

Not changed, for Rahul's word: the tools' first screens set their short headline at 72 px (`--text-hero` in `global.css`).

## Reviews 6 and 7, the end (05-12-2026, #384, on Rahul's "Merge")

- **Merged:** the desktop home on one calm grid, a tile opening under its row, the sheets straight and alike (UX-16); and from 1024 px the whole page smaller, in one centred column, the headline and both tile rows in one screen (UX-17). The phone is unchanged.
- **Carried:** nothing new; `Film.astro`, `film.ts`, `films.ts` and `site/public/film/` stay in the repo, unused by the home.
- **For Rahul:** the tools' first screens still set their short headline at 72 px (`--text-hero`); say the word and they come down like the home.
