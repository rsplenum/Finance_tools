# The dot language: a template for our films and pictures

Flat colour, one red dot, and drawings that do the explaining. It began in version 7 of the home’s film and was built out for version 9, “The works”. Use it for a new film, a clip for a tool, a picture on a page, a post or a cover.

Everything is in `src/dots/`, drawn by our own code on a plain canvas. There is no picture model and no stock art, so every figure on screen is the engine’s and every frame can be made again.

![Every drawing there is](../docs/rows/film-works/catalogue.jpg)

## Start a film

A film’s first draft is free (Rahul, 01-01-2027, D-UX-469; how each film is made, its two shapes and its sound: `../docs/rows/FILMS.md`). Use what helps from here. The rules of the language further down hold for a film made in it, once Rahul likes the draft; a draft may break any of them but the lines that do not bend.

1. Copy `src/dots/films/starter.ts` to `src/dots/films/<name>.ts` and give it that name inside (`name: '<name>'`). It is eleven seconds with everything a film does, once: a title, a scene that opens out of the dot, a camera move, an answer beside the bank’s benchmark, and the name.
2. **Every film is its own** (Rahul, 01-01-2027: "every film should be unique"). The kit is the language, never the story: find the one place that this tool’s job looks like, and set the whole film there. The home’s film is a building cut open; the DSCR’s is a bridge with a pier for each year, where a year short of cash is a pier too low for its road. A new film never borrows another’s place or its order of scenes.
   Then write the story, one line a scene: **what the viewer hears or reads, what is drawn, what moves, which dot opens the next scene**. `films/works.ts` and `films/dscr.ts` are long ones to read beside it. A tool’s film shows what the tool does for its user: the few questions, the answer, the fix in one tap, the figure that slides, the tests, the paper. It takes the time that needs (the DSCR’s is 89 seconds); a line that cannot be read twice is cut or held longer.
3. Draw with what is in the picture above. Each drawing stands over the name that calls it. Something missing goes into `parts.ts` (small, used anywhere) or `pictures/` (a whole scene), and then into `films/catalogue.ts`.
4. Look often. It is fast: 260 moments draw in about 3 seconds.
5. Add the film to `FILMS` in `src/dots/Dots.tsx`, and it opens in the editor (`npm run studio`), where it can be played and scrubbed. To hear the home film there, make its sound file once (audio stays out of git): `ffmpeg -i ../site/public/film/v7/arthaganit.mp4 -vn public/audio/home-film.wav`, then turn `sound` on.

```
node scripts/dots.mjs look <film> <folder> 0:11:4 --sheet 8 --cell 400     # four moments a second, on one sheet
node scripts/dots.mjs look <film> <folder> 5.1,7.6 --w 1600                # single moments, large
node scripts/dots.mjs film <film> <folder> --sound voice.mp4 --as name     # the film: 1600 x 900 at 60 a second, a phone copy, a poster
node scripts/sound.mjs src/dots/films/dscr-sound.json   # lays each line of a recorded voice at its second of the film, and shortens the music on the beat
node scripts/mix.mjs sound.m4a --seconds 88 --music public/audio/dscr-music.wav [--voice public/audio/dscr-voice.wav --at 0 --sheet src/dots/films/dscr-sound.json]   # a film’s own sound, for --sound; the sheet’s `levels` say how loud the music is under the voice and before and after it
node scripts/music.mjs scripts/music-<film>.txt public/audio/<film>-music.wav --takes 2   # the film’s own music, made by Google’s Lyria from a written brief
node scripts/dots.mjs still <film> <file.png> 7.6 --w 3200                 # one sharp picture for a page, a post or a cover
```

## The rules of the language

- **A dot is an amount.** More of something is more dots or a bigger one, and areas carry the size, never widths (`Math.sqrt`).
- **A ratio is a disc and the benchmark is a ring.** The figure passes when its disc fills the ring (`measure`). Say both figures beside it.
- **One dot runs through the film.** It writes the first word, becomes things, opens every scene and ends as the full stop. A scene opens out of a dot that is already on screen (`x`, `y`, `r` in `scenes`), never by a fade.
- **Depth without gradients.** Every colour has a darker partner (`red`, `red2`), laid on the lower right, the light from the upper left. No glow, no gradient, no soft shadow.
- **Seven grounds**, home’s own tiles: `ink`, `indigo`, `green`, `red`, `amber`, `butter`, `mist`, with `mint` and `paper`. Full strength, never washed out. Two scenes side by side never share a ground.
- **A drawing explains a mechanism.** Gears that mesh, a tank that fills, trees that grow each year. If it could stand on another company’s film, draw another. Something in it works the whole time it is on screen.
- **One world, one camera.** Rooms and streets are larger than the frame, and the camera goes through them (`look`, `camera`, `travel`), so the film is never a row of slides.
- **No captions, and nothing over the picture** (Rahul, 01-01-2027). A film’s words are drawn in it, at the top or beside the thing they name, never along the bottom. No subtitle file is given to a player, and a page’s buttons stand under the picture.
- **Letters**: Inter for words and figures, Anek for the name alone. On a 1600 wide frame nothing that must be read is under 40, so it holds on a phone.
- **How words come and go**: a film sets `manner.soft = true`, and each word rises a little and fades whole. Nothing is masked, so a stopped frame never shows half a letter. The line before is gone (0.24 s after its `off`) before the next one starts, and before anything passes where it stood (Rahul, 01-01-2027, UX-133).
- **Time**: a line of words stays its letters ÷ 15 seconds, and one more second. A figure that pays something off holds about 2 seconds, with something still moving beside it.

## Lines that do not bend

- **No figure is typed.** It is read from the engine: the home film’s from `src/kiran.ts`, the DSCR film’s from `src/dscr-case.ts`, each written by its own script (`scripts/prepare-assets.mjs`, `scripts/dscr-case.mjs`) and stopped if a sum does not add up. A new film gets its own. `npm test` looks for typed rupees.
- **A running figure is read at `frame.at`**, the frame’s own time, so the shutter never lays one digit over another. One that stands still is set as plain words (`fig` with `run: false`): running digits are all one width, which leaves gaps round a 1.
- **Every frame comes from its own time alone**: no `Math.random`, no memory of the frame before. Use `rnd(n)` for a scatter.
- No business, bank or person named on screen except our own name. The fictional case’s figures are shown without its name.

## What is where

| File | What it holds |
|---|---|
| `kit.ts` | Colours, time (`go`, `spring`, `track`), plain shapes, letters (`say` a line, `show` a figure, `fig` a figure inside a drawing) |
| `parts.ts` | The small drawings: balls, gears, pipes, belts, people, trees, coins, papers, dials |
| `stage.ts` | The scenes, the camera, the shutter |
| `pictures/seven.ts` | One picture for each of the seven services |
| `pictures/asking.ts` | The questions, each a small disc; the monthly schedule; the benchmarks |
| `pictures/engine.ts` | The engine room, the desk with its sliders, and `measure`, the disc and its ring |
| `pictures/finishing.ts` | The statements, the formulas, the scales, the three files and the weather |
| `pictures/town.ts` | The street: factory, bank, skyline, streetlight, van |
| `pictures/works.ts`, `street.ts` | The whole building cut open, room by room, and the street at night and in the morning |
| `pictures/bridge.ts`, `cabin.ts` | The bridge: piers of cash, the road, cables, the truck, the gantry, the staff, the mill, the bank and its barrier; and the control room with its dials and sliders |
| `films/` | `works` (version 9), `dscr` (the DSCR’s), `starter` (the one to copy), `catalogue` (the picture above) |

After a new drawing, make the catalogue again:

```
node scripts/dots.mjs look catalogue out/catalogue 6,16,26,36,46,56 --w 1600 --passes 1 --sheet 2 --cell 1600 && cp out/catalogue/sheet.jpg ../docs/rows/film-works/catalogue.jpg
```
