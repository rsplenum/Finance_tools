# FILM6: the repayment schedule's film

## FILM6 (27-11-2026): made FILM1c's way, on the live page

**What it is.** `site/public/film/schedule.mp4` and `.webm`, 72.4 s, 1080 × 1350, with its lines in `site/src/films/schedule.json`. It is made by `scripts/film6-clip.mjs` on `scripts/film-rig.mjs`. The rig is FILM1c's way of filming, taken out of `scripts/film1-clip.mjs` so that every film shares it: one Playwright run at phone width, the clock stepped frame by frame, a camera over the real page, and one plain line at a time in the band.
- `npm run build && node scripts/film6-clip.mjs <out> --site` remakes it.

**The case (case R on the map, `docs/twins.json`).** A shop borrows ₹10 lakh at 12% a year over 18 months. The first 6 months are a holiday, and that interest is added to the loan. One instalment every month.
- **First as an EMI:**
  - the holiday adds ₹61,520;
  - then ₹94,315 a month, the last ₹94,312;
  - ₹1,31,777 of interest in all.
- **Then as equal principal:**
  - ₹99,075 falling to ₹89,345;
  - ₹1,258 less interest than the EMI.
- `tests/map.test.ts` works each figure again with the engine. Each also has a hand computation, in that file's comments.
- The run stops unless the page shows every figure the band says.

**The walk.** The open over the page. The amount, rate, tenure and holiday are typed into the page's own boxes, each figure landing in the band only once its box holds it. "Added to the loan" is pressed, then "Every month", then EMI.
- The camera runs down the eight kinds to the answer.
- A finger slides along the chart from month 7 to month 13, and the reading above it changes month by month.
- Then year by year, then equal principal pressed and its answer.
- Then the PDF the page makes: its first page rises over the page, with a close-up on the instalments and the interest against an EMI.
- Then the close.

**Point 14.** The rig's check found no line or box cut by the frame's edge or the band on any frame at rest. The first full run found 15 such frames, after the amount's read-back re-laid the page; the camera now leaves at once.

**Found and fixed on the way: the schedule's PDF lost most of its facts.** "The loan" laid all nine facts on one line, so everything after the rate ran off the page's right edge. Gone were the tenure, the holiday, the instalments, the interest and "against an EMI". The Word copy showed only the first two.
- Now two facts to a line at most.
- The PDF and Word layouts refuse more than two (`site/src/doc/layout.ts`, `docx.ts`).
- A test in `tests/schedule-document.test.ts` holds it. It fails without the fix.

**Not changed.**
- `scripts/film1-clip.mjs` keeps its own copy of the rig: it was just checked frame by frame in FILM1f. Moving it onto `film-rig.mjs` needs a re-render that shows the same frames. That is left for the next film row.
- The faint 1-px vertical lines (FILM1f's note) show here too.

## For Rahul
- **The still (`schedule.jpg`) is not committed.** The site check lets only `film/dscr.jpg` in, as FILM2 found for the report's film. Home plays a film only with its still (`site/src/home/films.ts`), and `FilmId` has no `schedule` yet. So this film joins the hero (D-UX-393) once you allow its still and the schedule is listed Ready.
- **The close still lists the schedule and eligibility as "Soon".** It reads `site/src/site.ts`, where REPAY1's page is still marked Soon. That is the home row's to change; the film follows it on the next render.
