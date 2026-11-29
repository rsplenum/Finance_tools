# RC1: the release check before Monday

The row: `docs/HANDOFF.md` and `docs/HANDOFF-ARCHIVE.md` ("Rows waiting, kept whole"); `docs/ROADMAP.md` row 9. Written 29-11-2026 (IST), on `main` at 9478318 (the merge of #319, DSCR8c), every Monday PR merged. The site goes up on Monday 30-11-2026.

## What was checked

- **Every page by the critic at once**: six critics side by side over the 17 pages, each state the design review drives, at 360 and 1280 px, light and dark.
- **The three newer tools had no states in the design review** (`/eligibility/`, `/projections/`, `/repayment-schedule/`): the review stopped with "no states for …", so no critic had ever walked them. They have them now (`scripts/design-checks.mjs` `STATES`): the eligibility empty, part answered and case R1's result; the projections empty and case P's result; the schedule empty and its worked example put back as a saved draft (`kept`, read as a page load by the focus test). `/404` joined the pages read as they load. Case P and the R1 walk are now one copy each in `scripts/design-checks.mjs` (`PROJ_P`, `projectionsP`, `eligR1`, `walkEligibility`), which the site check imports instead of keeping its own.
- **`noindex` is on**: `site/public/_headers` sends `X-Robots-Tag: noindex` on every path, and `robots.txt` blocks nothing, so crawlers read it (the site check's MAP1 lines guard both).
- **The draft marks stay** on the policy pages: LEGAL2, the lawyer's read, comes after Monday.

## Findings and fixes

(filled as the critics report)

## For Rahul

- **Your five tests' notes** (`docs/design-reviews/2026-10-13-test-script.md`) have not been given, so they are not scored here. The release check went ahead without them; when you send them, they are scored against the critics' findings below and fixed as a class (the `take-a-review` skill).
- **The network back to the allowed list** is an environment setting, not code: in the cloud environment's settings, set network access back to the allowed hosts. RC1 did not change it.
