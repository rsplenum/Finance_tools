# RC2: launch answers, then RC1's polish

The row: the orchestrator's lane of 29-11-2026, on Rahul's word for the whole lane (D-UX-399, D-BIZ-35). The site goes up on Monday 30-11-2026; every merge to `main` goes live at once.

- **RC2a** (S, branch `rc2-launch`): Projections in the menu and the footer, the repayment schedule live with no "coming soon" left on the site, the terms' GST invoice blank filled, the specimen's marked copy private.
- **RC2b** (M, branch `rc2-polish`): every bullet of RC1's "Significant and polish" (`docs/rows/RC1.md`) fixed as a class across the tools, but the DSCR's own bullet, which is DSCR8 8d's.

## RC2a: what was done

| Ask | Where | Done |
|---|---|---|
| Projections in the top menu and the footer | `site/src/site.ts` | A `Ready` tool after CMA data, so the menu, the footer, the 404 page and the site map read it from one list. At 1024 px the seven fit on one line (they end at 880 px). |
| The repayment schedule live | `site/src/site.ts`, `site/src/home/story.ts` | `Ready`; home's row has its button ("Open the schedule") and the "any loan" group reads "For anyone about to ask for a loan, and anyone repaying one." |
| Its sample paper on home | `site/src/home/samples.ts`, `tests/home-samples.test.ts` | The schedule's page example (₹25 lakh at 10.5%, 84 months, 6 months' holiday with the interest paid, 78 EMIs) as a PDF marked "Sample" on every page, its inside picture the "Every month" table. Worked by hand in the test: the holiday's interest ₹21,875 a month; EMI 44,358.1022, rounded up to ₹44,359; the last ₹44,255; the interest over the loan ₹10,91,148. |
| No "coming soon" anywhere | the films, `site/src/home/film.json`, `site/src/films/estimate.json` | The DSCR and estimate films on home ended on "Soon · Repayment schedule". Their closing card now lists all seven tools, drawn in the film rig's own style and laid over the last seconds (from 75.6 s and 66.9 s, a 0.4 s fade, under the title, which is untouched); the mp4 and webm made again with the rig's own settings, the webm a little smaller than before. The screen reader's last line says the same seven. The built site has no "soon" on any page. |
| The terms' GST invoice blank | `site/src/pages/terms.astro` | "We email you a GST invoice for each payment." |
| The specimen's marked copy private | `site/src/pages/project-report/specimen.astro`, `site/src/pages/site-map.astro` | The marked copies are drawn only by the dev server (`import.meta.env.DEV`): the build, every preview and the site have the three clean copies alone, with no word of a marked copy. The team reads them with `npm run dev` at `/project-report/specimen/`. The site map's line: "The report’s words for three fictional businesses, each as a lender reads it." |
| The site map | `site/src/pages/site-map.astro`, `docs/twins.json` | Its two hand-made links (the schedule before Ready, the projections) went: both come from `READY` now, each once. |

Checks run: `tests/home-samples`, `home-story`, `home-film`, `home-films` (pass); `npm run twins` (0 violations); `npm run map:take`; the build; the menu at 390, 1024, 1280 and 1440 px; home's "For any loan" group at 390 (light) and 1440 (dark); the footer.

## For Rahul

- **Projections is in the menu and the footer, not on home's six.** D-UX-399 names only those two. Home's hero row and groups keep the six. **Answered** (Rahul, 29-11-2026, D-UX-399): Projections stays in the menu and the footer, not in home's tool row.
- **The project report and schedule films** (`site/public/film/report.*`, `schedule.*`) still end on "Soon", but no page shows them: they have no still yet, so home leaves them out. Whoever puts them on the site makes them again with the film rig, which reads the tools from `site.ts`, so they will list the seven.
- **The marked specimen** is the team's, read on the dev server; nothing of it is on the site or a preview.

## RC2b: what was done

Each of RC1's "Significant and polish" points (`docs/REVIEW-LEDGER.md`, RC-1 to RC-10), fixed in the shared part where there is one, so it reaches every tool.

| Point | Where | Done |
|---|---|---|
| RC-1 keypads | `fields.tsx` `keypad`, every ₹ box | An amount box opens the full keyboard, since "25 L" and "1.2 Cr" need letters; rates and counts keep the number pad. A test guards it. |
| RC-2 a red line far from its way forward | the report's bar, the CMA's verdict, the eligibility | The report's red bar leads to its plans from every step; the CMA's red verdict has **Make it viable** under it, and a plan that still fails offers no **Use this plan**; the eligibility short of the loan wanted lists what could carry it, each opening its question, and the smaller loan that fits. |
| RC-3 the report's headline | `report/model.ts` | When a plan's lower loan is the one that passes, the headline says "At a loan of ₹…" and the passing line names it, as **Make it work**'s **Borrow less** does. |
| RC-4 the CMA | `cma/Cma.tsx`, `Board.tsx`, `fields.tsx` `keepYears`, `cma/Front.tsx` | The gap leads the red verdict; the status counts what still waits (the security cover) instead of "All questions answered"; one word, **benchmark**, on every tool's pages and papers (the DSCR's own words are DSCR8's); a financial year never breaks at its hyphen (`keepYears`, in the report's check, What if and plans, the reading, the ratio years, every field's hint and source note (`yearsIn`) and the DSCR's largest loan and fewest years, and every DSCR hint line that names a year (the losses carried in, the start, the past years, the pro forma) too; the five-year picture shows "23-24" on a phone, the full year read out). |
| RC-5 the estimate | `estimate/PlanEstimate.tsx`, `plan-model.ts` | The provisional state shows a line of what comes, not dashes; each line is one button that opens it (no **Change** repeated), its room said only when the section is another; the range is a band with a tick, not a slider; "94 of the 101 rates checked against their source". |
| RC-6 the eligibility | `eligibility/*`, `Fold.tsx` | A shorter lead and the other cases folded raise the first question; one short spoken line replaces the whole answer as a live region; "the month with the least to spare" for "tightest"; a space between an applicant's name and its note (shared in `Fold.tsx`). |
| RC-7 the projections | `worked/RatioYears.tsx` | The year-by-year count no longer gives a second total beside the answer's: it names the ratios that miss, or says every one meets (the answer's 8 include the average DSCR, read once). Shared with the report and the CMA. |
| RC-8 the schedule | `schedule/RepaySchedule.tsx`, `schedule/model.ts` | The EMI (or the first instalment) is the answer's large figure with how long it runs; an answer bar under the questions carries it on a phone and is the one line read out. |
| RC-9 the specimen | `pages/project-report/specimen.astro`, `report/SpecimenCopy.tsx` | Each copy has its chapters linked under its heading, and a **Contents** link stays in the corner (an arrow on a phone); prose keeps to about 70 characters a line (30em), tables take the width; the "picture in the printed report" note went; a space after each chapter's number (and in the report's reader). |
| RC-10 everywhere | `global.css`, `worked/Ask.tsx`, `schedule/RepaySchedule.tsx`, `scripts/site-check.mjs` | 14 px notes read at line height 1.5; the question card under a page title is an h2 and the schedule's answer has its h2, so no heading skips a level; the site check now fails a year broken at its hyphen and a heading that skips a level, on every page and step it walks. |

Checks run: `npx tsc`; `npx vitest run` (108 files, 2168 tests, all pass; one timing test failed once while the site check loaded the machine and passed on two reruns); `npm run twins` (0 violations); `npm run map:take`; the build; the site check on the estimate, eligibility, projections, CMA, project report, specimen and schedule; a sweep of 14 pages at 390 and 1280 px for lines past 85 characters, 14 px notes at a tight line height and skipped headings (none left); the schedule, eligibility, specimen, CMA and estimate walked at 360 and 1440 px dark, 390 and 1440 px light.

**The report PDF's tap on a slow phone** (Q1; the orchestrator, 29-11-2026: 1614 and 1536 ms on CI against the 1500 cap): a CPU profile of the tap found the PDF writer turning its text into bytes through `Uint8Array.from` with a function per byte, and `wrap` measuring each line again, glyph by glyph, for every word. A plain loop and widths kept per character and added word by word (`site/src/doc/pdf.ts`, `face.ts`) take the PDF from 75 to 21 ms on a laptop, the same bytes; the tap from about 900 to 520 ms at CPU ×4. Every tool's PDF and Word copy gains, since all go through them. No second try in `saver()`: the tap now sits well under the cap.

The orchestrator’s review of #328 (rule 12): the CMA page worked out the red verdict’s gap and the balance sheet’s difference itself. The engine now gives both (`overLimit` and `Cma.over`; `Subtotals.differs`, assets less liabilities, nil within half a paisa), read by the CMA’s grid, rail and books screen and by Projections’ balance line; a plan equal to the limit, give or take a crumb, shows no gap (tests/cma.test.ts, tests/flow-cma.test.ts).

## For Rahul (RC2b)

- **"Benchmark" is now the one word** on every tool's pages and papers, the report library's money chapter and the cover's "Can it repay?" column included (`engine/data/report/library/money.json`, `cover-summary.json`): "benchmark" where a label said "usual level", "norm" or "Lenders usually look for". The prose that explains it ("above the 1.25 lenders usually look for") stays. The DSCR's own words wait for DSCR8.
- **The estimate still shows no figure until the first section is answered.** D-UX-358 lets a figure show from the first fact, marked with what it leaves out; RC2b made the waiting lines say what comes, but the early figure is a row of its own.
- **On a phone, years in tight columns read "23-24"** (the CMA's five-year picture, the ratio years' column heads); the screen reader hears "2023-24", and from 640 px the year shows whole.
- **The schedule's large figure** is "The EMI" (or "The first instalment" when instalments step), with how long it runs: "₹44,359 a month for 77 months".
