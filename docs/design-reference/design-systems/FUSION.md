# The fusion: our fonts and colours, five systems' craft

Two agents read ours, Vercel, Linear, Stripe and Apple for a borrower on a cheap phone in the sun and a CA checking 40 rows at 1440 px. One built and one measured, each answered the other once (`discussion-a.md`, `discussion-b.md`), and the coordinator settled the rest. Ratios are WCAG 2.2, computed from the tokens.

D-UX-431 holds. The darker `--line` is an accessibility fix to a token we have, not a new colour.

## The parts

| Part | Value | From | Status |
|---|---|---|---|
| Fonts | Figtree text; Anek for headings; Anek 500 tabular (`--num`) for figures | ours | already ours |
| Type sizes | figure 48 to 56; page 32 to 36; step 24/32; block 20/28; text 16/24; notes 14/21; floor 12/16 | Vercel | already ours |
| Smallest | nothing under 12 px (stepper names, year chips) | ours | apply now |
| Tracking | headline figure -0.02em, page -0.015em; titles at 20 and 24: -0.01em; text, table figures, boxes: 0 | Vercel, eased | apply now |
| Money | cells **and boxes** in `--num`, right-aligned; part year "2026-27*" with a note | Stripe | apply now |
| Spacing | 4, 8, 12, 16, 24, 32, 40, 64; 32 between blocks, 8 to 16 inside | Vercel | already ours |
| Measure | 77rem; railed 84rem (11 + 38 + 22, 3rem gutters) | ours | already ours |
| One left edge | title, switch and step on one edge (eligibility: 190 px apart today) | Vercel | apply now |
| Labels | above the box at every width | ours | apply now |
| Hairline | `--line` oklch(0.86 0.02 268), 1.53:1 (was 1.35); dark oklch(0.38 0.05 270), 1.79:1 (was 1.52) | ours | apply now |
| Panels | white (dark: one surface step), `0 0 0 1px var(--line)`, **no shadow at rest**; 32 px inside the answer, 24 the rail; unframed on a phone | Vercel | apply now |
| Floating | `0 2px 2px` + `0 8px 16px -4px`, both oklch(0.255 0.06 268 / 0.08); light only | Vercel, Stripe's tint | apply now |
| Radii | controls 6; cards 12; tool panels 16 (today 12 and 24); home 24 | Vercel | apply now |
| Main button | 44 px ink pill, one a screen | ours, Stripe | already ours |
| Quiet button | `bg-ink/6` plus a 1 px `--line` ring; one per list | ours | apply now |
| Choices | tapped cards, never `<select>`; 1 px `--edge` at rest (4.9:1); chosen in ink, 2 px | Apple | apply now |
| Inputs | 44 px everywhere; 6 px; 16 px text; `--edge`; 2 px solid ring, offset 2; placeholders `--ink-muted` (7.2:1, was 3.47) | ours, Stripe | apply now |
| Empty year slots | not drawn; "Add a year" once | ours | apply now |
| Progress | one count: the rail of heads; no stepper beside it | ours | apply now |
| Desktop rail | "Your case" 20/28, rows 14/21, figure right in `--num`, tap to change | Linear | apply now |
| Phone bar | solid `--canvas`, `--line` below, 56 px, no blur; step, what is left, figure so far; opens the case | Apple | apply now |
| 40-row table | 14/21 cells, 8 px above and below (37 px rows), hairlines, sticky head, total over 2 px ink | ours | apply now |
| Press | `scale(0.97)`, 100 ms; none under reduced motion | Apple | apply now |
| Dark mode | page oklch(0.205 0.045 270), panels one step up, no shadow | ours | already ours |
| Dark edge light | `inset 0 1px 0 oklch(1 0 0 / 0.07)`, a finish only (1.22:1) | Linear | apply now |
| Colour use | ink; indigo link the one accent; marigold "look here"; red only for a shortfall, with the word | ours | already ours |
| Button shape | 6 px squares for working controls | Vercel | Rahul's call |
| Page tint | from 1024 px: page oklch(0.972 0.008 268), panels white (calm, not structure; on it `--line` 1.41:1, `--edge` 4.49:1) | Vercel | Rahul's call |

## Refused, and why

- **Vercel's greys:** `mute` 3.10:1, `faint` 2.58:1, link 4.36:1, warning 2.03:1. All fail AA.
- **Hairlines as field edges:** Vercel 1.19:1, Stripe 1.82:1; Linear draws none (its field is 1.10:1 on the page, its focus edge 1.54:1). A field edge needs 3:1.
- **Linear's 50 % focus ring:** 1.83:1. Focus needs 3:1.
- **Linear's black, dark-only page and four surface steps:** this breaks our principle 11, and the steps cannot be told apart on a phone.
- **Apple's `ink-muted-48`:** 4.29:1 on white, 3.94:1 on parchment.
- **Weight 300 (Stripe, Apple):** thin strokes break up in daylight.
- **Tight tracking on money (Stripe, -0.42px):** it squeezes the lakh and crore commas.
- **Type under 12 px; 14 px body or fields (phones zoom); Apple's 17 px body.**
- **Controls under 44 px:** Vercel's small button is about 32 px, Stripe's fields 40.
- **A fill alone on quiet buttons:** `bg-ink/6` is 1.12:1, `bg-ink/10` 1.22:1.
- **Frosted blur:** it costs every scroll frame on a cheap phone.
- **Bars across the window, mesh gradients, full-bleed tiles:** Rahul's "patch work".
- **Dashed empty slots:** they look like fields but take no typing.

## Where it lands

- **`site/src/global.css`:**
  - `--line` in light and dark (and the "Across the desk" block).
  - `--shadow-sheet` drops its `0 1px 2px`.
  - A new `--shadow-float`.
  - `[data-tool] { --radius-panel: 1rem }`, used by `.desk-shape`.
  - Title tracking.
  - `.step-name` stays at 12 px or more.
  - `.way-card` and `.dl-card` take `--edge`.
  - `grid-cols-label-wide` goes.
  - The dark edge light.
  - The press rule.
  - The table on `.ans-sheet .st`.
- **Shared parts:**
  - `fields.tsx`: `INPUT` gets tabular, right-aligned money; `Choice` gets `--edge`; `BUTTON` and `LINK_BUTTON` get the ring.
  - `LoadExample.tsx` and `clients/ForClient.tsx`: `BAND_BUTTON` gets the ring.
  - `eligibility/Sheet.tsx`: `BOX` placeholders at full strength, no `lg:h-10`, choice cards, no empty slots.
  - `worked/Steps.tsx`: no stepper where a rail stands.
  - `worked/Rail.tsx`, `worked/Desk.tsx` and `eligibility/Wizard.tsx`: the rail and the phone bar.
  - `ModeRow` and the titles: the one left edge.
- **`docs/DESIGN.md`:**
  - Retire F3, F17, F4's "Square" title, and the 8 px and "space to 48" token lines.
  - Make F2 agree with Craft.
  - Put this table in "Craft", with a daylight floor: text 4.5:1, field edges 3:1, quiet buttons ringed.

Signed off by voice B, 09-12-2026. Reservations: the Button shape and Page tint rows wait on Rahul; Vercel's small button "about 32 px" is an estimate, not measured.
