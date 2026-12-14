# Typography: Inter against Inter Tight, and one family for the site (TYPE1)

Rahul, 14-12-2026: "Give me inter and inter tight comparison. Also record this analysis and improve our visual design accordingly", with an outside analysis pasted in. The comparison is `index.html` beside this note; the measures come from `measure.mjs` and from the browser.

## The outside analysis, in short

- Type is a system, not a font pick. The goals: clarity, compact screens, figures that line up, a calm and serious look.
- Shortlist for a lending tool: Inter, IBM Plex Sans, Source Sans 3, Public Sans. Inter first for screens.
- One family across the app, weights 400, 500, 600 and 700 only; tabular figures wherever figures are compared.
- A scale: page title 32 to 36 desktop, 26 to 30 phone, at 600; section 22 to 24; subheading 17 to 18; body 15 to 16 at 400; labels 13 to 14 at 500; helper text 12 to 13; a result figure 28 to 36 at 600; tables 13 to 14.
- Line heights: headings 1.15 to 1.25, body 1.45 to 1.6, labels 1.25 to 1.4, tables 1.35 to 1.5, big figures 1.1 to 1.2.
- Avoid all-caps labels, too many weights and tracking on body text. Tighten only large headings, and only slightly.
- Our three faces (Figtree for text, Anek for headings, Inter Tight for the sheet) were named as the likely cause of an uneven look.
- Test on the same real screen at 12, 13, 14, 16, 20, 24, 32 and 40 px, at 390 and 1440. Tailwind carries the system; it is not the system.

## What we measured

Read from the font files (`node measure.mjs <dir>`; Inter from `@fontsource-variable/inter` 5.3.2), each face at its default instance:

| Face | x-height | label width (em) | text width (em) | ₹ in the face | Latin file |
|---|---|---|---|---|---|
| Figtree | 0.500 | 8.63 | 46.05 | no | 19.7 KB |
| Anek | 0.489 | 8.38 | 44.38 | yes | 26.8 KB |
| Inter Tight | 0.546 | 8.39 | 44.66 | no | 43.8 KB |
| Inter | 0.546 | 9.17 | 49.66 | yes | 45.4 KB (with its ₹ file, 1.2 KB) |

The same lines set in the browser, widths against Inter (Inter Tight / what the site used):

| Size | 12 | 13 | 14 | 16 | 20 | 24 | 32 | 40 |
|---|---|---|---|---|---|---|---|---|
| Inter Tight | 91 | 91 | 91 | 91 | 94 | 97 | 100 | 100 |
| Site today | 95 | 94 | 94 | 96 | 88 | 93 | 91 | 87 |

What the numbers say:

- Inter Tight is Inter with its letters pulled closer. At text sizes it is about 9% narrower, and at 12 and 13 px letter pairs such as "rn" and "mp" start to touch. From 32 px up the two are the same, because Inter's own optical-size axis (opsz 14 to 32) draws a tighter display cut at large sizes.
- So Inter alone does both jobs: open at 12 to 16 px for labels and text, tight at 32 px and up for titles and big figures. Inter Tight adds nothing Inter lacks.
- Anek has one weight, 500. Every semibold heading in Anek was a weight the browser faked.
- Inter carries its own rupee sign, with figures drawn to match. Figtree and Inter Tight borrowed ours.
- The Inter build on Google Fonts and fontsource lacks Inter's alternate letters (the l with a tail, the I with serifs), so I and l look alike. Figures are unaffected. A later row may take the full build from Inter's own release if this matters.

## What we did

- One family on screen: Inter, cut to weights 400 to 700 with its optical-size axis (`site/public/fonts/inter-latin.woff2`, 46 KB; `inter-rupee.woff2`, 1.2 KB). Figtree and Inter Tight are gone from the site. Anek stays for the name in the top bar only (`--font-brand`), because the name is a mark, not text.
- Headings and figures are at a real 600, no longer faked. Large tracking was eased from -0.02 to -0.01 em, because Inter's display cut is already tight; body text has no tracking.
- The sheet keeps its one factor (`--ls-k` stays 1.08, because the x-height is equal) and takes -0.01 em to stay close to Inter Tight's width.
- Three places were fixed where Inter's width clipped text: the step rail (14 px), the DSCR year strip (a year label takes proportional figures in its 32 px chip) and the home tile figures (28 px on a phone, 30 px on desktop and 36 px on wide tiles, within the analysis's 28 to 36 px).
- Before and after at 390 and 1440 px: `docs/reviews/TYPE1/`.

## Left for later rows

- The PDFs still print in IBM Plex Sans (D-DOC-19). Moving the paper to Inter so screen and paper match is its own row, with the document checks.
- The type scale as named tokens (`--text-title`, `--text-label` and so on) in `global.css`, with every page moved onto them. Today the sizes match the scale above in most places but are written as raw values.
