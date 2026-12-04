# ANSWER1: the statement page (the answer page, proposed)

Published for Rahul: https://claude.ai/artifact/RNzNCH7E44hmukruNVjbXf (04-12-2026). Plan and state: `docs/rows/ANSWER1.md`.

- `page.html`: the styles (tokens, light and dark) and the shell. `page.js`: every block; it only places and formats what `AG.work` returns. `think.html`: the "thinking" tab. `calc.ts`: the glue over the site's own DSCR model (`site/src/dscr/model.ts`, `worked.ts`), so every figure is the engine's.
- Rebuild, from this folder: `../../../node_modules/.bin/esbuild calc.ts --bundle --format=iife --global-name=AG --platform=browser --minify --resolve-extensions=.ts,.js,.json --outfile=calc.js`, then `node build.mjs 5.1` (the number is the DSCR page's height in phone screens, shown on the thinking tab). It writes `index.html`; neither built file is committed.
- A reference to build from, never a part of the site: the site gets the five parts as shared parts, not this file.
