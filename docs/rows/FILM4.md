# FILM4: the CMA data's film

The row: `docs/HANDOFF.md` (FILM4). The old draft (26-11-2026, PR #263's first commits) filmed a CMA page that NEW3, CMA2
and CMA3 have since changed; this take films today's page on main, FILM1c's way, on the shared rig (`scripts/film-rig.mjs`).

## Where it stands (28-11-2026, 05:35 UTC, paused by the orchestrator)

- `scripts/film4-clip.mjs`: the film, done as a script. Today's `/cma/` from its first screen: the question, the two ways in,
  Professional pressed; the limit today ₹65,00,000 typed and "a fresh limit"; 2023-24 typed and flicked, its balance shown;
  the other four years flicked; the answer: ₹62 lakh by the turnover method, the current ratio 1.04 against 1.10; "Make it
  viable", ₹6 lakh the most the owners bring, the engine's plan ₹5.55 lakh capital, used; the page's own before and after
  with "Meets: 1.10" under it in one frame (the poster); Form I opened; the name and lender typed; the PDF's first page; the
  close. About 106 s.
- The last full dry run (`FILM_CUTS=list`) was clean: every figure matched case W's test (`tests/home-story.test.ts`), all
  125 boxes held the case, each year balanced, the paper's first page showed the name, lender and 62,00,000, and no frame
  at rest cut a line or a box (point 14).
- Not yet done: the render for the site (`--site`), so no `site/public/film/cma.*` or `site/src/films/cma.json` is committed.
  The render was stopped part way; any `cma.*` left on disk from it is not to be trusted.

## Next

1. `npm run build && node scripts/film4-clip.mjs <out> --site` (about 6 minutes).
2. Measure (film-craft §7): the freeze share (`freezedetect=n=-60dB:d=0.25`), each caption on screen its letters ÷ 15 s
   + 1 s, `cma.json` in step with the cut, sizes about 1 MB each; a contact sheet and the poster looked at.
3. The page's film entry as FILM1f wired the DSCR's (see how `site/src/films/*.json` reach the page), the site check and
   `docs/MAP.md` if they list films.
4. `npm run ship`, update PR #263's body (it now films today's page), post the clip and the preview link on #263, wait for
   green and the orchestrator's review, merge.

## What was learned (for the rig's next user)

- A press that opens or closes something changes the page under a camera at rest: fly at once after the press, never
  hold first.
- Typing the third audited year makes the answer appear at the page's head, and every form below moves down 894 px. The
  script's `follow` moves the camera with the box being filled before the next frame, so the viewer sees no jump. A
  candidate for the rig itself (`put` and `type`).
- The CMA's checks sit edge to edge with no gap: a rest on one puts the frame's foot exactly on their seam (`snap: false`).
- Fill Form II whole before flying to Form III: its sums grow the card while the camera travels.

## Refused calls

- add_repo rsplenum/video-studio with push access was refused (auto mode); it was attached read-only, so the film is made
  with this repo's scripts, as FILM1f and FILM6 were.

## For Rahul

Nothing on money, law, customers or the name so far.
