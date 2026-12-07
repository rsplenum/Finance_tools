# The DSCR, end to end: the reference for every tool (ledger UX-31, D-UX-424)

One working page on the real engine, in four stages Rahul named: ask in order of value, lay the case out, answer with the analysis, try a change with an explainer.

- `case.ts`: the glue. The answers, the questions in order (each answer deciding what comes next and what is assumed), and the site's writers that turn the answers into the engine's `State`. Every figure is the engine's (`previewOf`, `readingOf`, a light `preview` for the levers).
- `app.tsx`: the page (Preact): the questions with the case so far beside them; Your case as ruled tables, changed in place; the answer, the year by year, the room, what moves it most, Try a change, the statement.
- `style.css`: the tokens and the rules: IBM Plex Sans and its condensed cut, tabular figures, 2 px ink over a head, hairlines between lines, a double rule under a total, colour only for meaning.
- `build.ts`: one file, `dist/dscr.html` (not committed). Run `npx tsx docs/design-reference/dscr-flow/build.ts`; open `dist/dscr.html`, `#example` for the worked example's answer, `#example-case` for its case.

The example is Kiran Precision Works, a made-up machine loan. FLOW2 carries this to the site's DSCR, FLOW3 to the other tools.
