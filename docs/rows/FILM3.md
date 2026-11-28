# FILM3: the estimate's film

## FILM3 (28-11-2026): made FILM1c's way, on the live page

**What it is.** `site/public/film/estimate.mp4`, `.webm` and its still `estimate.jpg`, with its lines in `site/src/films/estimate.json`. It is made by `scripts/film3-clip.mjs` on `scripts/film-rig.mjs`. Home plays it once those files exist (`site/src/home/films.ts`, `filmFor('estimate')`); no page code changed.
- `npm run build && node scripts/film3-clip.mjs <out> --site` remakes it.

**The case (the home's estimate case on the map, `docs/twins.json`; `site/src/home/story.ts`).** A 2 BHK flat in Pune, 1,000 sq ft of carpet, renovated at Standard.
- About ₹12.5 lakh in all (₹12,47,185), ₹1,247 a sq ft.
- For a budget of ₹12 lakh, the two bedrooms at Basic in Professional: ₹11,65,322.
- `tests/map.test.ts` works each figure again with the engine (`home-estimate.total`, `.sqft`, `.fixed`); the total also has `engine/architect-check.ts`'s second computation, and the rate a sq ft is the total over the area by hand.
- The run stops unless the page shows every figure the band says.

**The walk.** The open over the first of Simple's six questions. Renovate, flat, Pune; 1,000 sq ft typed key by key (the figure lands in the band once the box holds it); two bedrooms; Standard. The answer, about ₹12.5 lakh and ₹1,247 a sq ft.
- The camera runs down the bars, kitchen first.
- "Every section at each of the five levels" opens; then what it assumed, drawn: the rooms, doors and windows.
- Professional: the two bedrooms set to Basic, room by room; ₹11,65,322, inside the budget.
- The owner and the address typed; then the page's own PDF, its first page risen over the page, a close-up on the total in figures and in words.

**Rule 21 on film.** The rig now stops on any frame that shows a word saying "architect" (`wordCheck`, every sixth frame), and on any part of a paper the film shows (`paper(..., { shown: 'first', upto })`: the first page, cut where `upto` picks). The site says it lawfully in two places the film must pass: the hint under "Prepared by" and the PDF's signature line, on its first page. The camera passes the hint under a held frame that slides up, as a thumb flicks a phone (`flick` in the clip); the page on film stops above the signature line, cropped from the real thing.

## For Rahul
- **"Fit my budget" offers only "Everything at Basic"** for this case, so the budget beat goes room by room in Professional instead.
- **The level texts write "indian" and "italian" in lower case** (the finishes). A words fix for the estimate's row.
- **The hint under "Prepared by" and the PDF's signature line say "engineer or architect".** Lawful as they stand (they name who may adopt the estimate, not the tool), but they keep a film from showing that part of the page.
- The old draft for this row, #267, is closed; this is #296.
