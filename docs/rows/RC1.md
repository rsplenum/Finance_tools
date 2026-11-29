# RC1: the release check before Monday

The row: `docs/HANDOFF.md` and `docs/HANDOFF-ARCHIVE.md` ("Rows waiting, kept whole"); `docs/ROADMAP.md` row 9. Written 29-11-2026 (IST), on `main` at 9478318 (the merge of #319, DSCR8c), every Monday PR merged. The site goes up on Monday 30-11-2026.

## What was checked

- **Every page by the critic at once**: six critics side by side over the 17 pages, each state the design review drives, at 360 and 1280 px, light and dark.
- **The three newer tools had no states in the design review** (`/eligibility/`, `/projections/`, `/repayment-schedule/`): the review stopped with "no states for …", so no critic had ever walked them. They have them now (`scripts/design-checks.mjs` `STATES`): the eligibility empty, part answered and case R1's result; the projections empty and case P's result; the schedule empty and its worked example put back as a saved draft (`kept`, read as a page load by the focus test). `/404` joined the pages read as they load. Case P and the R1 walk are now one copy each in `scripts/design-checks.mjs` (`PROJ_P`, `projectionsP`, `eligR1`, `walkEligibility`), which the site check imports instead of keeping its own.
- **Every page measured again after the fixes**: the design review reads no defect in any state of any page, at 360 and 1280, light and dark (`/dscr/`, `/estimate/`, `/project-report/`, `/cma/`, `/eligibility/`, `/projections/`, `/404`; the home and policy pages had none before).
- **`noindex` is on**: `site/public/_headers` sends `X-Robots-Tag: noindex` on every path, and `robots.txt` blocks nothing, so crawlers read it (the site check's MAP1 lines guard both).
- **The draft marks stay** on the policy pages: LEGAL2, the lawyer's read, comes after Monday.

## Findings and fixes

### Blockers, all fixed on this PR

Each fixed where the part lives, so every page that shares it gets it.

| Blocker | Where | The fix |
|---|---|---|
| Bars pinned under the top bar slid under it when it came back: the estimate's and CMA's **Edit answers** on a phone, the DSCR's Professional answer and the projections' answer from 1024 px (WCAG 2.4.11) | `Fold.tsx`, `dscr/Worked.tsx`, `projections/Projections.tsx` | One rule, `data-under-bar` in `global.css`: it stops below the bar while it shows and follows it up when it hides |
| The focus fell to the page: the eligibility's last answer, the DSCR's **Use this** and **Undo**, and now and then **See the answer** at 1280 (WCAG 2.4.3) | `Eligibility.tsx`, `dscr/Worked.tsx`, `Fold.tsx` | Focus moves at commit to the answer that changed, and the answer scrolls into view (at 360 the DSCR's new answer was above the screen) |
| A loss year could not be typed on an iPhone: the box opened the decimal pad, which has no minus | `dscr/LoanAsk.tsx`, `worked/Ask.tsx` | The audited years' boxes, and the profit's part that may be a loss, open the full keyboard |
| The DSCR's loan amount box had an edge of 1.35:1 (WCAG 1.4.11) | `AmountField.tsx` | The field's own edge token, no override |
| The DSCR's audited base list was malformed (axe, WCAG 1.3.1) | `dscr/LoanAsk.tsx` | A title, then a list of pairs |
| The user's own name and address had the browser's fill switched off in every tool (WCAG 1.3.5) | `fields.tsx` | `autofill(fact)`: name, business name and address get their tokens in the DSCR, estimate, report, CMA and projections |
| The year chart's figures were cut at 360 | `worked/YearChart.tsx` (DSCR, report, papers' page view) | The label and figure wrap |
| The report's headline said "the largest loan your business can repay" where the project's cost, not the repaying, set the figure | `report/model.ts` | It says "The most this project can borrow" then; the figure is the engine's, unchanged |
| The 404 page listed four tools | `pages/404.astro` | It reads the tools ready (`READY`) |

Also fixed: the footer's tool links grew to 28 px (WCAG 2.5.8 measured them 17 px apart at times); the local server now serves `404.html` for a missing path as Cloudflare Pages does; the focus check skips the DSCR's front door, which takes no step.

### Significant and polish, for the next rows

None stops a borrower; each is a class to fix across the tools, kept here so none is lost.

- **Keypads and hints** (every tool): hints and errors ask for "25 L", "1.2 Cr" or "6,00,000" on boxes that open the decimal pad, which types none of them. One rule: the hint shows what the keypad types, or the box opens the full keyboard (`fields.tsx` hints, `report/CheckPage.tsx:23`, the schedule's "Like 25 L", the CMA's L/Cr hints).
- **A red line far from its way forward**: the report's red result has no button to the plans until step 6, which runs about 14 phone screens with **Make it work** 7 down; the CMA's **Make it viable** sits far from the red verdict and a failing plan still offers **Use this plan**; the eligibility short of the loan asked has no way forward.
- **The report's headline and the plans**: when a plan's lower loan is the one that passes every benchmark (₹9,35,000 against the headline's ₹16,30,000 in a failing case), the headline does not say so; its year line reads ₹5,92,834 where the sheet rounds to ₹5,95,000.
- **The DSCR**: Simple mode at 1280 leaves the answer out of sight while the plans run down the right; the question count reads "10" then "1 of 11"; two **Undo** on screen; "Banks write a tenure in whole years" beside "7 years 10 months".
- **The CMA**: the ₹32 L gap is missing from the red verdict; "All questions answered" shows while the security cover waits (`verdict.ts`); four words (benchmark, target, level, usual level) for one idea; years break at the hyphen ("2027-/28").
- **The estimate**: the provisional state shows dashes; **Change** and **Why?** repeat on every line; the range is drawn like a slider; "94 of 101 lines verified at their pages" needs plainer words.
- **The eligibility**: at 360 the first question sits below the screen; the whole answer is one live region; "tightest"; "Applicant 1Amounts a year" runs together.
- **The projections**: "8 benchmarks" beside "All 7"; long lines.
- **The schedule's example**: no answer bar at 360 and the EMI is not the hero.
- **The specimen** (`/project-report/specimen/`): six full reports one after another (about 344 phone screens) with no way back up and unlinked contents; lines of 99 to 109 characters at 1280; notes about "a picture in the printed report" with no picture; headings read as "1Who will run the business".
- **Everywhere**: notes at 14 px set at line height 1.43 and lines past 80 characters at 1280 (cap at about 65ch, line height 1.5); headings that skip a level.

## For Rahul

- **Your five tests' notes** (`docs/design-reviews/2026-10-13-test-script.md`) have not been given, so they are not scored here. The release check went ahead without them; when you send them, they are scored against the critics' findings below and fixed as a class (the `take-a-review` skill).
- **Projections is not in the menu or the footer** (PROJ1's open question 1, `docs/rows/PROJ1.md`): the page is live and linked from the site map. Say if it goes in the menu for Monday.
- **The schedule shows as "coming soon"** in the footer and home, as REPAY1 is a waiting row, though `/repayment-schedule/` is built. Say if it goes live Monday.
- **Two blanks show on the live policy pages**: "[how many days we take, 90 at most: to be added]" in the privacy page and "[how a GST invoice reaches you: to be added]" in the terms (`site/src/policy.ts`). Yours to fill, or for LEGAL2.
- **The specimen's marked copy** shows the library's code names ("summary.request@2") and marks with no key, on a page the site map links to. Say if the marked copy is public.
- **Taste, yours to judge**: "Rs." beside "₹"; the contact address is a gmail one; the estimate film's still is the brand card; the fan's sample is unreadable at 360; the navy "Year by year" band; paise in "₹26,693.34" beside an "about"; the glowing "Meets all 8 benchmarks" chip.
- **The network back to the allowed list** is an environment setting, not code: in the cloud environment's settings, set network access back to the allowed hosts. RC1 did not change it.
