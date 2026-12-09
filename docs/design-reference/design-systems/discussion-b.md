# Discussion, voice B: the sceptic

Two readers set the bar: a borrower on a cheap Android phone in the sun, and a CA checking 40 rows on a desktop. The four were built to sell on bright, sharp screens. Ratios are WCAG 2.2, computed from the tokens (text 4.5:1; a field edge or focus ring 3:1).

## 1. The five, ours first

**Ours** (`site/src/global.css`, the new look). The text is strong: `--ink` oklch(0.255 0.06 268) is 15.9:1 on white, `--ink-muted` oklch(0.46 0.045 268) 7.2:1, `--edge` 4.9:1, dark `--ink-muted` 11:1. Keep all of it. The weak parts:
- Placeholders at `placeholder:text-ink-muted/70` are 3.47:1 in light ("Leave it out", "optional"). They fail AA.
- Quiet pills (`bg-ink/6`: Remove, Clear all, Undo) are 1.12:1 against white. In the sun they are words floating on nothing.
- `--line` oklch(0.9 0.018 268) is 1.35:1, and a panel (`--surface`) is 1.08:1 on the page. "A white card with a hairline" goes blank outdoors. Fine for grouping, not for a card you tap.
- `--yours` #f5a700 is 2.0:1 on white. It works only because `--yours-edge` #c08200 (3.26:1) carries the mark.
- `--radius-panel` is 24 px, double Vercel's 16 for a panel.

**Vercel.** Worth taking: the 4 to 64 scale, the 12/16 radius pair and the whisper shadow. Its greys fail:
- `mute` #8f8f8f is 3.10:1 on `canvas` #fafafa.
- `faint` #a1a1a1 is 2.58:1.
- `link` #0070f3 is 4.36:1 on #fafafa.
- `warning` #f5a623 is 2.03:1.
- `hairline` #ebebeb as an input edge is 1.19:1, which fails 1.4.11 outright.
- `body-md` 14 px is its default body and its input text. On a phone, 14 px fields make the browser zoom.
- `button-primary-sm` (padding `0px 6px`, 20 px line) is about 32 px tall, under our 44 on a phone.
- The heading tracking (-2.4px at 48) is made for Geist. On Anek, which is already condensed, it packs the figures together.
- Its pills are for marketing. Its own app controls are 6 px squares.

**Linear.** Its canvas is #010102, almost black, and it has no light theme ("not documented because the marketing site does not ship a light theme"). That breaks our principle 11. A dark screen in the sun is a mirror.
- `ink-tertiary` #62666d is 3.30:1 on `surface-1`.
- `hairline` #23252a is 1.24:1.
- Input focus on `hairline-strong` #34343a is 1.54:1.
- The focus ring, `primary-focus` at 50% opacity, is 1.83:1 and fails the 3:1 for focus.
- The four surfaces (`surface-1` to `-4`: #0f1011, #141516, #18191a, #191a1b) cannot be told apart on a phone.

Worth taking: one radius for buttons and fields (`rounded.md` 8px), "inputs ≥44px on touch", and "lavender ONLY for: brand mark, primary CTA, focus ring, link emphasis".

**Stripe.** The one money brand of the four, so the most tempting. Its body and headings are weight 300: thin strokes that break up on a low-density LCD in daylight. It tightens tabular money: `body-tabular` 14px/300/-0.42px. In an Indian figure like ₹1,40,52,000, the commas carry the lakh and crore, and squeezing them costs the read. Its other faults:
- `micro` 11px and `micro-cap` 10px.
- `hairline-input` #a8c3de is 1.82:1 as a field edge.
- "Form fields stay at 40px minimum height", under 44 on a phone.
- The gradient mesh "IS the depth system".

Worth taking: `tnum` on every money cell (we already do it) and a shadow tinted to the ink, `rgba(0,55,112,0.08) 0 1px 3px`, rather than grey.

**Apple.** Its 17px body with -0.374px tracking would clash with our 16 px rule for body and fields.
- `ink-muted-48` #7a7a7a is 4.29:1 on white and 3.94:1 on `canvas-parchment`.
- `nav-link` is 12px.
- `button-large` is 18px at weight 300.
- The full-bleed tiles that alternate light and dark are exactly the "bar across the window" Rahul forbade.
- The frosted sticky bars (80% opacity, `backdrop-filter: blur`) cost a cheap phone frames, and their contrast drifts as content scrolls under them.
- One tile a screen is too thin for a CA's table.

Worth taking: 44×44 icon buttons, a 2px solid focus ring at full strength (`primary-focus` #0071e3), and the content of `floating-sticky-bar`: the running figure on the left and one action on the right, in a band 64 px tall. Our phone summary bar, without the blur.

## 2. Where we fall short today

**DESIGN.md disagrees with itself**, so whoever builds next picks a rule at random:
- *Panels.* F3 says a panel is set off "by its fill, never a border all round". Craft says "a white card … with a hairline".
- *Shadows.* F17 says only paper casts a shadow. Craft allows "a whisper of shadow".
- *Buttons.* F4 is titled "Square buttons", then says "a 44 px pill".
- *Type.* Craft vs F2: block title 20/28 vs `--text-title` 24/32; figure 48 to 56 vs 40 to 56; page title 32 to 36 vs 26 to 36.
- *Radius, space, width.* `rounded-card` 8 px in Tokens, 12 in the CSS; space to 48 in Tokens, to 64 in Craft; F6 `max-w-7xl`, Room on purpose 77rem.
- *Missing.* Nothing covers a table for 40 rows: row height, a sticky head, where a part-year note goes. Nothing covers daylight.

**What the pictures show** (`docs/rows/craft2/`, after on the right):
- `cma-1440-light.jpg`: everything sits in the left 60%, with about 500 px empty on the right. UX1 names this "half left empty" as unacceptable. ₹1.04 crore, ₹0.70 crore and "All questions answered" each appear twice. The verdict card puts a left rule inside a hairline card, a frame in a frame. The stepper labels are about 9 px.
- `dscr-1440-light.jpg`: the margins are uneven. The rail starts about 104 px from the left, and the content ends about 216 px from the right. "All questions answered" floats alone above the rail. The pin's hairline under the top bar runs the full window. "Yes.", the verdict, is barely louder than the body text. In the table, "2026-27 part year, 6 of 12 instalments" wraps to three lines and the row labels wrap, while the column has room to spare. The 390 table solves the same thing with "2026-27*" and a note. One answer for the same problem, please: the asterisk.
- `dscr-390-dark.jpg`: about 80 px of leftover gap between "All questions answered" and the answer. The sticky bar plus the pin take about 110 px of the screen and sit over "Get the report". The years on the year chips are about 10 px in grey.
- `eligibility-1440-light.jpg`: the form starts about 190 px in from the title's left edge, two left edges that nearly meet. The label column is about 90 px, so "Net profit before tax (from the profit and loss account)" wraps to five lines and "Depreciation" runs into its box. The empty year slots are dashed boxes in `border-line` (1.35:1, `aria-hidden`, `site/src/eligibility/Sheet.tsx:196`). They look like fields and take no typing: a false control. "Remove" shows 5 times and "Leave it out" 4 times on one screen.
- `eligibility-390-dark.jpg`: about 110 px of dead space between Clear all and "The loan". Two label layouts in one form: beside the box for Date of birth and Name, above it for the figures. The FY heads repeat over every income.
- `schedule-1440-dark.jpg`: the best, two columns on one top edge. But "still owed" is a dark filled area over a solid block of 78 bars (walk-and-space item 8).

## 3. Refuse and take

**Refuse**
- Every grey under 4.5:1 for text: Vercel `mute` #8f8f8f and `faint` #a1a1a1, Linear `ink-tertiary` #62666d, Apple `ink-muted-48` #7a7a7a. And our own `ink-muted/70` placeholders: use `--ink-muted` at full strength.
- Any hairline as a field's edge: #ebebeb, #a8c3de, #23252a. Fields keep `--edge` (4.9:1 light, 6.0:1 dark).
- A focus ring at part opacity (Linear's 50%).
- Weight 300 anywhere (Stripe, Apple `button-large`).
- Negative tracking on figures or body text (Stripe's -0.42px, Apple's -0.374px). Headings at most -0.02em, as our tokens already have.
- Type under 12 px (Stripe's 11 and 10, our 9 to 10 px chips and stepper labels).
- Body or field text at 14 px on a phone (Vercel `body-md`). And Apple's 17.
- Pure-black or dark-only canvases (Linear #010102), and the four-step surface ladder.
- Bands that run the full window, mesh gradients, frosted blur, mockup decoration.
- Fields and buttons under 44 px on a phone (Vercel `button-primary-sm`, Stripe's 40 px fields).
- Dashed dead slots that look like fields.

**Take** (in our fonts and colours, per D-UX-431)
- Space: 4, 8, 12, 16, 24, 32, 40, 64. 96 and 128 only on the home page.
- Radius: 12 for cards (have it). Panels at 16, not our 24 (`--radius-panel: 1rem`). Fields 6.
- Type: 20/28 block title (and fix `--text-title` or Craft so they agree), 16/24 body and fields, 14/20 notes and table cells, 12/16 the smallest mark. Heading weight 600, labels 500, body 400.
- Depth: at rest, a 1px hairline plus Vercel's `0 1px 1px rgba(0,0,0,0.04)`, in light only. A floating sheet takes `0 2px 2px` + `0 8px 16px -4px`, tinted to our ink as Stripe tints to navy (oklch(0.255 0.06 268 / 0.08)). In dark, no shadow, one surface step.
- Hairlines that carry structure one step stronger: `--line` oklch(0.86 0.02 268), 1.53:1 (from 1.35); dark oklch(0.38 0.05 270), 1.79:1 (from 1.52). A tappable card keeps `--edge` at rest, not `--line`.
- Quiet pills visible in daylight: a hairline in `--edge`, or a fill of `bg-ink/10` at least.
- Money: `tnum`, right-aligned, heads right-aligned over their figures, no tracking. A part year marked with * and a note, at every width.
- A desktop table for 40 rows: cells 14/20 with 8 px above and below (a 36 px row), a hairline between rows, a sticky head, the total over a 2px ink rule.
- Focus: 2px solid at full strength, offset 2px (have it). Icon buttons 44×44.
- The phone summary bar: the running figure and one action, 56 to 64 px, solid, no blur.
- Pills: keep them for the one main action and the Simple | Professional switch. Turn them into 6 px squares only if Rahul says so. Vercel's own split (pills to sell, squares to work) argues for it, but it is his call, and the real fault today is the fill (1.12:1), not the shape.

## Round 2: answer to voice A

**I accept**
- Tapped choices, labels above boxes, one rail with one count, corners of 6, 12 and 16, money boxes in `--num`, one left edge.
- The press effect, `scale(0.97)` for 100 ms, off under reduced motion.
- **The edge light on dark panels**, `inset 0 1px 0 oklch(1 0 0 / 0.07)`. As a finish only: 1.22:1 on the panel, the panel 1.12:1 on the page. The hairline holds the structure.
- **The page tint from 1024 px, as Rahul's call.** On the tint, `--edge` is 4.49:1 (fine) and the hairline 1.24:1, so the line must strengthen with it.

**I still refuse**
- **A shadow on a resting panel.** A's Panels row adds `0 1px 2px`, against its own "shadow only on what floats".
- **`--line` left at 0.9** (1.35:1; 1.24:1 on the tint): every panel depends on it.
- **The quiet pill "already ours" at `bg-ink/6`** (1.12:1). Correcting round 1: `bg-ink/10` is only 1.22:1, so no light fill shows in the sun; a ring does.
- **The frosted phone bar.** Not for contrast (worst case 4.76:1) but cost: `backdrop-filter` re-blurs every scroll frame on the cheap phone we design for.
- **Tracking on figures in tables and boxes.** -0.02em stays on the headline figure only.

**Rows I contest, and the value I would sign**

| Row | A | I sign |
|---|---|---|
| Panels | hairline + `0 1px 2px` shadow at rest | `0 0 0 1px var(--line)`, no shadow at rest; 32 px inside the answer, 24 px the rail, none on a phone |
| Hairline (implied in Panels, Dark mode) | `--line` 0.9; dark 0.34 | light `oklch(0.86 0.02 268)` (1.53:1 on white, 1.41:1 on the tint); dark `oklch(0.38 0.05 270)` (1.79:1) |
| Buttons | soft `bg-ink/6` pill | `bg-ink/6` plus a `0 0 0 1px var(--line)` ring; 44 px; one filled ink pill a screen |
| Choices | chosen in ink with a 2 px edge | the same, and **at rest a 1 px `--edge`** (4.9:1), not `--line`: a card you must tap shows its edge |
| Summary rail, phone | canvas at 80% with blur, 56 to 64 px | solid `--canvas`, a 1 px `--line` below, 56 px; the step, what is left, the figure so far; opens the sheet |
| Tracking | -0.01em on step and block titles | accept for titles at 20 and 24; 0 on text, table figures and boxes |
| Inputs | as ours | as ours, with placeholders at `--ink-muted` in full (today `/70`: 3.47:1) |
| Notes | 14/21 | accept 14/21 (matches `--text-sm` 1.5); it replaces my 14/20 |
| Floating | Vercel level 2, ink-tinted | accept, light only; in dark, one surface step and the edge light |

The rest of A's table I would sign as written.
