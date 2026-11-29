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

- **Projections is in the menu and the footer, not on home's six.** D-UX-399 names only those two. Home's hero row and groups keep the six; say if Projections joins "For your business" there.
- **The project report and schedule films** (`site/public/film/report.*`, `schedule.*`) still end on "Soon", but no page shows them: they have no still yet, so home leaves them out. Whoever puts them on the site makes them again with the film rig, which reads the tools from `site.ts`, so they will list the seven.
- **The marked specimen** is the team's, read on the dev server; nothing of it is on the site or a preview.
