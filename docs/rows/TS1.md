# TS1: no Python left (D-TECH-120)

Rahul, 29-11-2026: "Keep everything in typescript? No shortcuts. Be thorough and pay attention to detail." And: "We decided that it's better to just keep typescript... why are they automatically generating python code".

**Why Python got in:** no line said "never Python" until D-TECH-120. The money-maths skill asked for "a short script", GOTCHAS sent font, video and image work to Python venvs, and nothing stopped a `.py`. SPEC3/4 (17-11) wrote `make-face.py` and the two `build.py`; ELIG1 (27-11) `eligibility-model.py`; DSCR8a (29-11) `dscr8-hand.py`, which DSCR8a2 ports. The engine was always TypeScript.

**Now stopped at the door:** CLAUDE.md rule 24; `.claude/hooks/no-python.mjs` refuses a Python run or install and a write of a Python file; `npm run verify` fails on any tracked Python file outside the shrinking list in that hook (`LEFT`); the lanes kit says it.

**The row, size M, effort high, after ELIG3 merges** (it may touch the eligibility script):

1. `scripts/eligibility-model.py` to TypeScript, apart from the engine (exact BigInt rationals, as the DSCR's second computation): write its fixture under a name without "python", and show all 80 cases equal, figure by figure, against `tests/fixtures/eligibility-python.json` before deleting it. Never run the old script: the committed fixture is its output.
2. `scripts/make-face.py` to node (`subset-font` on npm is the first to try): `site/src/doc/face-bytes.ts` and `face-metrics.ts` come out identical, or each difference is explained and the papers' text measured the same.
3. The two `docs/design-reviews/*/build.py` to `.mjs`, their output the same.
4. Delete each `.py`, empty `LEFT`, and update what cites them: `tests/eligibility.test.ts`, `scripts/site-check.mjs`, the face files' headers, `docs/rows/ELIG1.md`, D-UX-38 and D-DATA-28 as history.
