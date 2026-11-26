# HOME2: the home, rebuilt from the reference result (H-1 launch points)

Rahul, 26-11-2026: "build HOME2, H-1's launch points first" (`docs/REVIEW-LEDGER.md`, H-1 and F-1 8).

**The deliverable:** the home at the branch preview, all six tools up front (D-BIZ-32), a real sample paper for each tool that works today, a stage held for the 30-second hero film (HERO1, D-UX-390), a card for each tool's film (the DSCR's now; FILM2 to FILM4 later), and a footer with only what exists. Size M.

## Today's home against antigravity.md, before (26-11-2026, screenshots at 390 and 1440 px)

Each section of their home (`docs/design-reference/antigravity.md`, AG1) scored 1 to 5 for how well ours does the same job for a borrower or a CA. Their page is about 9 screens; ours was 4.9 screens at 390 and 4.4 at 1440.

| Their section | Ours today | 390 px | 1440 px | What is wrong |
|---|---|---|---|---|
| Top bar | Name, four tools, theme, one ink pill to the DSCR, a "New: CMA data" line | 3 | 3 | The only pill sends everyone to the DSCR (H-1 6); the notice is a month old |
| Hero | One long headline, a line naming four papers, two pills, the "how it works" drawing | 2 | 2 | The headline says "worked out" and "in your browser" again (H-1 1, 13); the drawing says "nothing is sent" while step counts are sent (H-1 7) |
| Film | The DSCR film, 26 rem wide, autoplays | 2 | 2 | At 1440 a small upright card in a wide empty band; it is the DSCR's film standing in for a film of all tools (H-1 2, F-1 8); it loads and plays unasked |
| Statement | None (the drawing does a part of it) | 1 | 1 | Nothing says it is free (H-1 8) |
| Features | Four rows of words, one pill each, "Open ... with this case" | 1 | 1 | No picture beside any tool; "with this case" where no case is told (H-1 15); the estimate for families sits between business tools (H-1 14); no eligibility or schedule (H-1 3) |
| Uses | None | – | – | A sample of each paper would do this job (H-1 4) |
| Two ways in | None | – | – | Groups for your business and for your home do it (H-1 14) |
| Latest | None | – | – | Nothing new to tell yet; left out on purpose |
| Closing | The ink stage, one sentence, one pill to the DSCR | 4 | 4 | Its only pill is the DSCR's (H-1 6) |
| Foot | Tools, a privacy line, the name, the policies with Refunds | 3 | 3 | Refunds with no price anywhere (H-1 8); no About, Products, social links (H-1 5) |

## What this row builds (the plan)

1. **Hero:** a short still headline (no typing, H-1 16), one line saying the tools are free and what stays on the device, said truly (the step counts are named), a quick row of all six tools (four open, two "coming"), then the **stage** where HERO1's film will play: until it is made, the four sample papers' first pages lie on the ink desk, each a link to its PDF.
2. **Tools, in groups** (H-1 14): For your business (DSCR, project report, CMA data), For your home (the estimate), For any loan (eligibility, repayment schedule: coming, no button). Each row: name, what it gives, for whom, "Open the …" (no case, H-1 15), "See a sample paper" (PDF, H-1 4) and its picture: the DSCR's film in an upright card on a tinted stage on a desktop and full width on a phone (F-1 8), loading only on tap (H-1 16); the other tools show a telling page from inside their own sample (the glance, the detailed estimate, how the gap is met), so no page shows twice on the home, until their films (FILM2 to FILM4).
3. **Sample papers:** made at build time from each tool's engine and document code (`site/src/pages/samples/`), fictional names filled so none is provisional, "Sample" on every page, the cover too; a test reads each back. The pictures on the home are the PDF's own pages, drawn by pdf.js at build time (`site/src/home/pictures.ts`), so they are the file a download writes, to scale.
4. **Closing:** one sentence, one pill for each working tool (H-1 6).
5. **Foot:** Products (the six), Company (Contact; About when it exists), Legal (Privacy, Terms, Not advice; Refunds only once a price exists, PAY1), the true privacy line; social links only for accounts that exist, none yet (D-BIZ-33).
6. The "how it works" drawing leaves the home (its "nothing is sent" was untrue, H-1 7); its point lives in the hero line.

## After (26-11-2026, at 390 and 1440 px, light and dark)

| Their section | Ours now | 390 px | 1440 px | What is left |
|---|---|---|---|---|
| Top bar | Name, the tools, theme; no pill to one tool, no stale notice | 4 | 4 | |
| Hero | "Know your loan before the bank does", then the vision's three verbs, "Understand your business. Plan your finances. Prepare for funding.", free said plainly and for whom, a privacy line that is true, a quick row of the six (two "soon") | 4 | 4 | |
| Film | The stage held for HERO1: the four sample papers' first pages on the ink desk, fanned on a desktop, two by two on a phone, each opening its PDF | 3 | 3 | The film itself (HERO1); the papers leave when it comes |
| Statement | "Free tools for entrepreneurs, accountants and families building a home" in the hero | 3 | 3 | |
| Features | A row per tool: what it gives, for whom, "Open", the sample PDF, and its picture: the DSCR's film on a tinted stage (4:5, loads on tap, its tool named above it), the others a page from inside their sample | 4 | 4 | FILM2 to FILM4 replace the pages |
| Uses | The sample papers, real PDFs | 4 | 4 | |
| Two ways in | For your business, For your home, For any loan (the two coming) | 4 | 4 | |
| Latest | None, on purpose | – | – | |
| Closing | One sentence, a button for each tool that works | 4 | 4 | |
| Foot | Products (the six), Privacy, Terms, Not advice, Contact; Refunds out until PAY1; no social links (none exist, D-BIZ-33); the tagline "Loan papers, ready for the lender." | 4 | 4 | About when the page exists |

Set aside, said once: H-1 point 14 named two groups; the two coming tools fit neither, so a third, For any loan, holds them. The film's closing card still reads "Loan papers, worked out." (`site/src/home/film.json`, the film's own words); FILM1b retakes the end (F-1 point 2).

The hero's words against the vision's (Rahul, 26-11-2026: "compare both hero wordings and keep whichever is better suited"): the headline stays, as it says what the site does in seven words, where "Make better financial decisions" fits any money site and leans towards advice (the site says it is not advice). The vision's three verbs take the line under it; they name the three groups of tools. "Intelligence" stays out: no AI works out a figure here (CLAUDE.md 12). "Financial professionals" becomes accountants, since bank staff are not customers (PROJECT.md). And families building a home are named, for the estimate.

The film's strip (Rahul, 26-11-2026, from a screenshot: remove "The film as text", "Silent, 0:52" and the line under the film; better format the rest): no words under the film now. Its one button (Play the film, Pause, Play again) sits in the strip opposite the tool's name, where it never covers the film or its closing title; in the middle of the still it hid a line of the page. The film's words stay as text for a screen reader only, out of sight (WCAG 1.2.1 asks a silent film for a text version).
