# TWIN-AG: one look, kept in one place (12-12-2026)

Antigravity's look (#505) now lives in `site/src/global.css` and its tokens, and its copies of the site's parts are
folded into those parts. Nothing on screen changed.

**How it was checked.** The built site before and after, pictured page by page in the browser (9 pages, empty and
with the worked example, the phone's summary sheet; 390 px dark and 1440 px light; the date frozen, motion off): 45
pictures, **all identical** pixel for pixel. The stack's report preview opened, made larger and closed on seven tools
at both widths: 28 pictures, all identical. A few of each pair are kept here (`before/`, `after/`).

**What moved**
- `worked/workspace.css` (about 1,000 lines) and `top-nav.css` into `global.css`, in the order the pages loaded them
  (top bar, then the workspace, both after the rest); their raw colours became tokens (`--sheet-*`, `--on-marigold`).
- One report preview: `Peek` in `worked/Sheet.tsx`, for the stack under each download and the project report.
- One check for reduced motion: `still()` in `site/src/still.ts` (Paper, the step bar, the top bar, the menu, the live sheet).
- The live sheet's boxes open their keypad by the shared rule (`keypad`, RC-1: a ₹ box opens the full keyboard, so
  "25 L" can be typed). The one change, on a phone's keyboard only.
- The twin map (`docs/twins.json`): the 16 places marked "Antigravity edits" now say what they share or why they
  stay their own; 0 violations.
