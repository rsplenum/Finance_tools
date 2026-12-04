# ANSWER2: the answer, reimagined from research (proposed)

Published for Rahul: https://claude.ai/artifact/6vx6NHJwbBbeKJ3kJbsxzw (04-12-2026). Plan and state: `docs/rows/ANSWER2.md`.

- `page.html`: the styles (tokens, light and dark, print) and the shell. `page.js`: the four questions and their answers; it only places and formats what `AG.work` and `AG.plans` return. `bench.html`: the second tab, the benchmark, with its sources quoted and the pictures in `shots/`. `calc.ts`: the glue, built on ANSWER1's (`../answer1/calc.ts`) over the site's own DSCR model, so every figure is the engine's.
- Rebuild, from this folder: `../../../node_modules/.bin/esbuild calc.ts --bundle --format=iife --global-name=AG --platform=browser --minify --resolve-extensions=.ts,.js,.json --outfile=calc.js --log-level=warning`, then `node build.mjs`. It writes `index.html`; neither built file is committed.
- After a change to the page that the benchmark's "Ours" pictures should show: `node build.mjs && node ours.mjs && node build.mjs` (`ours.mjs` photographs the built page at 390 px into `shots/ours-*.jpg`; it needs Playwright's Chromium and ffmpeg).
- `shots/cfpb.jpg`, `govuk.jpg`, `ibcs.jpg`: the outside pieces, each with its source and licence in its caption in `bench.html`.
- A reference to build from, never a part of the site.
