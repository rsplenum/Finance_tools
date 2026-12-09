# Discussion A: the builder's fusion

Voice A, 09-12-2026: a borrower on a 390 px phone filling a loan case, a CA at 1440 px checking it. Settled and not reopened: D-UX-431 (Vercel's sizes, space, panels and edges; our Figtree, Anek and colours). Where I argue a colour or a font, the row says **Rahul's call**.

## 1. The five, read critically

### Ours (`docs/DESIGN.md`, `site/src/global.css`)
**Best:** the rules, not the looks. "Say it once", "Room on purpose" and the wizard test are stricter than anything in the other four, which are marketing sites and never had to hold a form. Tokens are roles, contrast is measured, figures are Anek 500 tabular (`--num`), and the ladder already follows Vercel.

**Wrong:** two records disagree. "The look as built" still says F3 (a panel "set off by its fill, never a border all round"), F17 (only paper casts a shadow) and `rounded-card` 8 px. "Craft" and the code say a hairline, a faint shadow and 12 px (`--radius-card: 0.75rem`). The craft2 pictures show the gap: the eligibility before and after barely differ. At 390 the Professional form is still a wall, with three dropdowns at the top. "Remove" appears five times. The 6rem label column (`grid-cols-label-wide`) wraps "Net profit before tax (from the profit and loss account)" onto five lines. The money boxes carry no tabular figures (`INPUT` in `fields.tsx` has none).

### Vercel
**Best:** a quiet frame. A white panel (`canvas-elevated` #fff) sits on a near-white page (`canvas` #fafafa) with a 1 px `hairline` (#ebebeb). Depth has three levels: flat, a whisper (`0 1px 1px rgba(0,0,0,.04)`), and floating (`0 2px 2px` + `0 8px 16px -4px`) for menus only. It uses one 4 px spacing scale (4 to 64) and tracks headings tighter as they grow (-2.4 px at 48, -0.4 px at 20).

**Wrong for us:** the 96 and 128 px section bands and the mesh gradient are for a landing page, not a form. Its two button shapes (100 px pills, 6 px squares) would be two shapes for one meaning on a tool page. Body text at 14 px (`body-md`) is too small for a phone form.

### Linear
**Best:** depth from a ladder of surfaces, not shadows (`surface-1` to `surface-4`), plus a faint light along the top edge of a raised panel on dark. Its colour is scarce: lavender only for "brand mark, primary CTA, focus ring, link emphasis". Its dense, calm list rows suit a CA's rail.

**Wrong for us:** dark only, with a near-black page (`canvas` #010102), and our principle 11 forbids that. 8 px rectangles for buttons go against our pill (F4). It says nothing on errors.

### Stripe
**Best:** it is the one finance brand of the four, and it says so in its figures: "`tnum` on every money / numeric cell", with `body-tabular` 14 px. It has one filled pill per band, and a focused input swaps its border to the accent.

**Wrong for us:** weight 300 display and body. Thin digits on a cheap phone in sunlight are hard to read when the figure is a loan. The 15 px body, the mesh and the 10 px micro caps are wrong for us too.

### Apple
**Best:** restraint with one accent. The `floating-sticky-bar` (parchment at 80 %, backdrop blur, 64 px) is a good model for the phone's case bar. Option chips are tapped, with a 2 px border when chosen, which is a choice made without a dropdown. The press feedback (`scale(0.95)`) tells a thumb it landed.

**Wrong for us:** the 17 px body breaks our 16 px rule and buys nothing on a form. Full-bleed tiles, the photography-first look and "exactly one drop-shadow" for products have no place in a loan tool.

## 2. The fusion

| Aspect | What we take, from whom | Exact value | Mark |
|---|---|---|---|
| Fonts | Ours: Figtree text, Anek headings and figures. Not Apple's 17 px, Stripe's 300 or Geist Mono. | as `global.css` | already ours |
| Type scale | Vercel's steps in our fonts | figure 48 to 56 / 0.95; page 32 to 36; step 24/32; block 20/28; text 16/24; notes 14/21; chart marks 12/16 | already ours |
| Tracking | Vercel tightens as type grows, halved for Anek's narrower letters | figure -0.02em, page -0.015em (as now); step and block titles -0.01em (now none); text 0 | change |
| Figures for money | Stripe's tnum, our Anek | `--num` on every money cell **and every money box**, right-aligned, Indian grouping | change (boxes) |
| Spacing | Vercel, without 96/128 | 4, 8, 12, 16, 24, 32, 40, 64; 32 between blocks, 8 to 16 inside; 64 only above the foot | already ours |
| Measure and grid | Ours (Apple's 980 text width agrees) | 77rem; railed 84rem = 11 + 38 + 22rem, 3rem gutters; text 60 to 72 characters | already ours |
| One left edge | Vercel's grid discipline | title, switch and step start on the step column's edge (eligibility 1440: today 192 px apart) | change |
| Labels | GOV.UK via ours, Apple's caption | label above the box at every width; no 6rem label column | change |
| Panels | Vercel level 1 | white, hairline, `0 0 0 1px var(--line), 0 1px 2px oklch(0.16 0.05 270 / 0.06)`; 32 px inside the answer, 24 px the rail; none on a phone | already ours |
| Floating | Vercel level 2 | `0 2px 2px oklch(0.16 0.05 270 / 0.06), 0 8px 16px -4px oklch(0.16 0.05 270 / 0.12)`, only on the phone's case sheet and menus | change |
| Page tint | Vercel's #fafafa page and #fff panel, in our own two values | tool pages from 1024 px: page `oklch(0.972 0.008 268)` (today's `--surface`), panels `oklch(1 0 0)` | Rahul's call |
| Radii | Vercel sm, md, lg; Stripe agrees | controls 6; cards 12; **panels 16** (today 12, same as the cards in them); 24 kept for home | change (panels) |
| Buttons | Ours, and Stripe's one filled per band | 44 px pill, ink fill, one a screen; soft `bg-ink/6` pill for the rest; 14/500 label; full column width on a phone (Vercel ≤ 640) | already ours |
| Choices | Apple's option chip, our card | 2 to 6 options as tapped cards, 12 px corners, 16 × 12 inside, chosen in ink with a 2 px edge; no `<select>` | change |
| Inputs and focus | Ours with Stripe's border swap | 44 px, 6 px corners, 16 px text, `--edge` 3:1, edge turns `--focus` plus a 2 px ring offset 2 | already ours |
| Summary rail | Linear's calm list, Apple's sticky bar | desktop: one panel, "Your case" 20/28, rows 14/20, figure right in `--num`, a hairline between groups, a tap changes in place. Phone: a bar under the top bar at canvas 80 % with blur, 56 to 64 px, saying the step, what is left and the figure so far; it opens the sheet | change |
| Progress | Ours ("say it once") | one count only: the rail's heads with ticks; drop the 1 to 6 stepper where a rail stands | change |
| Motion | Ours (F9, principle 13); Apple's press | step-in 0.22 s as now; press `scale(0.97)` for 100 ms on buttons and cards; nothing under reduced motion; no mesh | change (press) |
| Dark mode | Linear's ladder logic, our indigo, not its black | page `oklch(0.205 0.045 270)`, panel 0.25, hairline 0.34; top-edge light `inset 0 1px 0 oklch(1 0 0 / 0.07)` on **every** panel and the rail, not only paper | change (edge light) |
| Colour use | All four agree with ours | ink text and fill; indigo link as the one accent; marigold for "look here"; red only for a shortfall, always with the word | already ours |

## 3. The three changes that most improve what a borrower sees

1. **Money boxes that read like money, and choices you tap.** The box is where the borrower spends the session and where a wrong figure starts. Give every money box `--num`, right-aligned, with the read-back under it. Put the label above the box, so it never wraps onto five lines. Turn the dropdowns ("Loan", "For", "Who repays") into tapped cards. All of it lives in shared parts (`fields.tsx`).
2. **One rail, one count, on both widths.** The project report shows three progress cues at once: a 1 to 6 stepper, a list of heads with ticks, and "11 questions left". Keep the rail: Linear's calm rows on the desktop, Apple's frosted bar on the phone carrying the figure so far.
3. **One left edge and a clear order of frames.** Title, switch and step share the step column's edge. Corners grow outward: 6 for controls, 12 for cards, 16 for panels. Shadow appears only on what floats, and dark panels get the top-edge light. No new colour is needed; the page tint, if Rahul says yes, makes the panels stand off as Vercel's do.

Also owed, not a design change: retire F3, F17 and the 8 px radius line in "The look as built", so the record matches Craft.

## Round 2: answer to voice B

**I accept from B**
- **Placeholders** at 3.47:1 (`Sheet.tsx` `BOX`): a real AA failure. None of the four systems' greys comes in.
- **Quiet pills and `--line`.** At 1.12:1 and 1.35:1 these are daylight failures more than strict AA ones: a button's words identify it, and a grouping line is not a control. I take the fix anyway; the deeper one is fewer of them (one Remove a list).
- **No tracking on figures**, the large one included. Our `--text-figure` -0.02em goes. The commas carry the lakh and crore.
- **No blur.** The phone bar is solid canvas with a hairline under it.
- **Panels at 16 px.** I wrote "today 12". Both half right: the desk is 12, the eligibility answer and wizard 24. One value ends that.
- **Also:** a 12 px floor, no dashed slots that look like fields, ink-tinted shadows, the 40-row table, the part-year asterisk.

**I still hold**
- **Tracking of -0.01em on the 24 and 20 px titles.** Headings only, within B's own -0.02em ceiling. Anek reads loose there beside the page title.
- **The page tint, as Rahul's call.** B is right that 1.08:1 cannot separate panels; the stronger hairline does. The tint adds calm, not structure.
- **The light along the top edge of dark panels.** Not a shadow; unseen, it harms nothing.
- **The phone bar carries the count as well as the figure.** "Progress is always said" (wizard test 5). Its one action is opening the case.
- **A small press effect.** A thumb needs to know it landed.
- **44 px fields at every width** (`BOX` drops to 40 at `lg:`).

**Final values for the rows B touches**

| Row | Final | Mark |
|---|---|---|
| Tracking | figures 0; page -0.015em; step and block titles -0.01em; text 0 | change |
| Figures for money | `--num`, right-aligned, heads right; a part year as "2026-27*" with a note, at both widths | change |
| Placeholders | `--ink-muted` at full strength (7.2:1) | change |
| Hairline | `--line` oklch(0.86 0.02 268) light, oklch(0.38 0.05 270) dark; a tappable card's edge `--edge` | change, shown to Rahul (colour value, on accessibility grounds) |
| Quiet pills | `bg-ink/10` with a 1 px inset `--line`; one a list | change |
| Floating | `0 2px 2px oklch(0.255 0.06 268 / 0.08), 0 8px 16px -4px oklch(0.255 0.06 268 / 0.08)`; light only | change |
| Dark depth | one surface step, no shadow, top-edge light kept | change (edge light) |
| Radii | controls 6, cards 12, every tool panel 16 (`--radius-panel` 1rem on tool pages; home keeps 24) | change |
| Inputs | 44 px at every width, edge `--edge`, focus 2 px solid ring at full strength, offset 2 | change (drop `lg:h-10`) |
| Smallest type | 12/16 floor | change |
| Phone bar | solid, 56 to 64 px: figure so far left, step and count left, opens the case | change |
| Table, new row | cells 14/20, 36 px rows, a hairline between rows, a sticky head, total over a 2 px ink rule | change |
| Empty year slots | not drawn; "Add a year" once | change |
| Buttons; page tint | pill kept, squares and the tint on Rahul's word | Rahul's call |
