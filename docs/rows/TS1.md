# TS1: no Python left (D-TECH-120)

Rahul, 29-11-2026: "Keep everything in typescript? No shortcuts. Be thorough and pay attention to detail." And: "We decided that it's better to just keep typescript... why are they automatically generating python code".

**Why Python got in:** no line said "never Python" until D-TECH-120. The money-maths skill asked for "a short script", GOTCHAS sent font, video and image work to Python venvs, and nothing stopped a `.py`. SPEC3/4 (17-11) wrote `make-face.py` and the two `build.py`; ELIG1 (27-11) `eligibility-model.py`; DSCR8a (29-11) `dscr8-hand.py`, which DSCR8a2 ports. The engine was always TypeScript.

**Kept:** the font cut, with fontTools in `scripts/make-face.py` (Rahul, 29-11-2026, "Python's font tool (fontTools): Let's keep that but rest everything in typescript"). Every other Python file goes.

**Now stopped at the door:** CLAUDE.md rule 24; `.claude/hooks/no-python.mjs` refuses a Python run or install and a write of a Python file; `npm run verify` fails on any tracked Python file outside the shrinking list in that hook (`LEFT`); the lanes kit says it.

**The row, size M, effort high, after ELIG3 merges** (it may touch the eligibility script):

1. `scripts/eligibility-model.py` to TypeScript, apart from the engine (exact BigInt rationals, as the DSCR's second computation): write its fixture under a name without "python", and show all 80 cases equal, figure by figure, against `tests/fixtures/eligibility-python.json` before deleting it. Never run the old script: the committed fixture is its output.
2. The two `docs/design-reviews/*/build.py` to `.mjs`, their output the same.
3. Delete each `.py` but `scripts/make-face.py`, empty `LEFT`, and update what cites them: `tests/eligibility.test.ts`, `scripts/site-check.mjs`, `docs/rows/ELIG1.md`, D-UX-38 and D-DATA-28 as history.

## Done (29-11-2026, branch `ts1-python`)

Step 1 was done in ELIG2 (d52fa67, `tests/eligibility-twin.ts`); this row did steps 2 and 3. No page, figure, data file or engine file changed: the site goes up on Monday 30-11-2026.

- **The two `build.py` are one node script**, `scripts/mockup-build.mjs <folder>`: the two were the same eleven lines but for their folder, so one shared script, not two copies. It reads as Python's `read_text` did (strict UTF-8, `\r\n` and `\r` to `\n`), replaces `__FIGTREE__`, `__ANEK__` and `__DATA__` in the same order, each everywhere, and re-writes data.json as `json.dumps(json.loads(...), separators=(',', ':'))` did (`pyJson`: `\uxxxx` for anything outside space to `~`, Python's float repr, Python's int). It prints the size as `N KB` in characters, as `len(html) // 1024` did. Its `--self-test` (8 cases, by json.dumps's rules: exponents, `-0`, the seven short escapes, a character beyond the BMP, a lone surrogate, a key twice) runs in `npm run verify`.
- **Output the same, shown without running the old .py** (nothing of it was committed: mockup.html and data.json are ignored). Each data.json built from the committed `data.ts`, then each page by the new script and again by a separate scratch check (plain `replaceAll` and `JSON.stringify`): both pages equal byte for byte (loop1 738,776 bytes, or11b 112,811), no placeholder left. In both data files the cases where Python and JS write differently are none: 0 non-ASCII characters or DEL, 0 numbers in exponent form, 0 floats below 1e-4 or from 1e16 (37,182 and 163 floats), no `\r` in either source. So `build.py` wrote these same bytes.
- **Deleted** both `build.py`; `LEFT` in `.claude/hooks/no-python.mjs` is empty, `KEPT` (`scripts/make-face.py`) stays; the hook's self-test names no deleted file and now fails if `LEFT` grows or an old port comes back (58 cases). The two `data.ts` name the new build. The trap went to `docs/GOTCHAS.md`. Left as history: D-TECH-120's list of the Python on that date, `docs/rows/ELIG1.md` and `ELIG2.md`, and the test comments that say a past second computation was worked in Python (no file of it is in the repo).

No tracked Python file is left but the font cut.
