# LIB1: the report factory's core (done 22-11-2026)

The row: `docs/HANDOFF.md`. The target: SPEC4 (`docs/design-reference/report-specimen-4/`), whose `build.cjs` holds every piece's wording (lines 48–65 rules, 262–370 chapters, 373–424 annexes, 426–490 summary and cover). Rahul opens the result as the report's text for both cases on the preview.

## Done in the first session

- `engine/what-if.ts` `worse(x, {volumePct, variablePts, ratePts, lateMonths})`: units (or capacity, or typed sales) move, never the price; the variable share by points (via `costsOf`); both rates by points, as `moved()` does; a late start adds to `monthsToStart` and to the moratorium, so the first instalment still falls with the first sale (SPEC4's "a late start moves the last instalments into one more year"). Needs its test with a second computation.
- `engine/data/report/rules/standard.json`: chapters 1–12, A, B in order; the 25 rules with `says` and `when`; the nine credit questions (`accept`); the factory words.
- `engine/data/report/rules/manufacturing.json`, `service.json`: the cases' sizes and their words (`says`), marked assumed until a dated source.

## Done in the second session, as decided

- **Library** `engine/data/report/library/*.json` (cover-summary, borrower, money, close): `{title, date, source, pieces: [{id, v, rule, when?, says?, parts: {name: phrase}, data?}]}`. A phrase is a string or `[{when, text}]`, the first true variant wins; none true prints nothing (claim). `[cond?a|b]` alternates inline (`one`, `do`, `wc`, `monthly`); `{slot}` fills. A digit outside a slot throws, except chapter, page and annex numbers and `A.n`.
- **Conditions**, a closed list, each tested true and false: one, do, wc, beforeSales, idcAdded, payFromSale, monthly, reading.comfortable/tight/short, lowFirst, lowAbove, bepOver, bepAllClear, bepFallsEach, bepClearLater, bepFalls, profit1, profit2, patGrows, pricesFlat, written, severeSafe, downSafe, severeShort, downShort, irr, machines, lateCases, pack, quotes, slowestSaid.
- **Slots**: figures (cost, loan, promoter, promoter.pct, wc, rate, n, mor, drawn, start, instalment, idc, dscr.avg/low/low.fy, level.avg/low, fy.1, use.1, use.3, bep.1, bep.3, irr.project, down.low(.fy), severe.low(.fy), down.short(.first), severe.short, var); the borrower's words (name, promoter.name, who, whose, past, products, unit, slowest, risk.1, respond.severe, written.names); our words (written.lead, written.few, steps.n, product.count).
- **Compiler** `engine/report-compose.ts`, pure: `composeReport({input, facts, statements, trade}) → {cover, summary, chapters[{no, id, title, lede, blocks}], reading, needs, used}`. It runs `projectReport`, `worthOf` and `worse()` for the cases itself. Blocks: para (spans text / fig / typed), list (items with `see`), table, facts, picture (name, title, note, data); each carries `rule` and `piece@v`. A.1–A.4, A.6, A.7 come from the site's `viewOf` tables passed in (the engine cannot import site/); A.8 and A.5 are built from the years. Chapter 8's add-backs: any residual against `available` shows as its own line, tested zero for both cases.
- **Wording changes from SPEC4**, each because the old words claimed what the facts do not hold: "from savings" dropped; "as the lender has indicated" becomes the owners' own figure, the sanction letter decides; "from their buying" dropped; "Both partners" becomes "The partners"; "by more each year" only when break-even falls every year; the cases' fallback title neutral; "Worked out by the engine" becomes FinSight.
- **Facts** for both cases in `site/src/report/specimen.ts` (from `cases.cjs`; the scenario `why` split into the cause, the size words now in the trade file; `assumed` ids listed).
- **Preview** `/project-report/specimen/`, linked from `/site-map/` (MAP1 needs it there and in sitemap.xml): both cases, a clean copy and the marked copy (rule and piece beside each block, figures and typed words marked). Pictures as their title, note and figures in a small table; drawing them is PAPER2a.
- **Tests** `tests/report-compose.test.ts`: builds with AI off; same answers, same tree; each condition true and false (variants of the two cases); no slot unfilled; the nine questions; no factory word on the clean copy; A.5's rounded lines add within ₹1 and give the printed ratio; `worse()` worked a second way.
- `npm run rules-doc` also writes `docs/REPORT-LIBRARY.md`.

## As built, where it differs from the plan above

- `composeReport({input, story, statements, trade: {rules, pack}})` returns `{cover, summary, chapters, reading, used, missing}`, or the engine's Needs or Blocked. `missing` lists each fact that dropped a sentence (named `missing`, not `needs`, so it never reads as the engine's Needs). A chapter has no lede: its opening words are its first block.
- A stated assumption's reason (`why.*`) prints in brackets, "Assumed (…)"; a reason written as a site instruction ("Type them in…") is never printed: drawings carry their own words (`close.json`).
- The specimen's facts are `site/src/report/specimen-stories.json` (from `cases.cjs`) and `specimen.ts`; the day is fixed at 16-11-2026 so the preview reads the same on every build. Snacks reads comfortable, laundry tight; neither misses a fact.
- The preview is static (no script): `site/src/report/SpecimenCopy.tsx` renders each copy at build time. The marked copy puts the rule and `piece@version` in the margin, figures on a marigold highlight, the borrower's words with a dashed underline.

## Left for the next rows

- Drawing the pictures (they show as their title, note and figures in a table): PAPER2a.
- The trade packs beyond the two specimens' (process, usual terms, buyers): LIB2.
- The sizes of the cases of things going worse stay marked assumed until a dated source.
