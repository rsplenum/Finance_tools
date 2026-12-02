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

Left: `home.ts`, `Scene.astro` and `scene.ts` are no longer on the home; `tests/home-story.test.ts` still reads them, so they go with the first tool row that drops that test. On a desktop the home's top bar has no tool list (the headline is the menu); every other page keeps it.
