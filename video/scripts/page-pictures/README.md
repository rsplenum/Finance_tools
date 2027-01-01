# How the pictures of “The blank page” were made

`gen.mjs` asks the picture model for stills and `vid.mjs` the video model for moving shots; the other files write the lists of what to ask for. Nothing in a description names the site, a person, a figure or a case, and no readable word is asked for: words, figures and report pages are set by `src/page/Page.tsx`. `frames/` holds the hero’s model sheet, the fan of sheets, and the first frames of the moving shots. The stills in use are in `public/page/`.

Run from an empty folder holding the reference pictures a list names: `NODE_USE_ENV_PROXY=1 node gen.mjs jobs.json`, then `NODE_USE_ENV_PROXY=1 node vid.mjs jobs.json`. The key is added by the session’s proxy. Every call costs money (a 2K still about $0.13; a second of 1080p film about $0.10) and is logged in `spend.log`: ask Rahul before a run. Spent to 01-01-2027: $4.95.

For the full film: retake the knock at the door (the model grew eyebrows and a mouth), and film PDF, Excel and Word as three separate shots.
