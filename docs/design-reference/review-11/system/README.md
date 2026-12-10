# Arthaganit System (v0.1)

A separate design-system implementation. Nothing in `site/`, the root `styles.css` or the Ledger exploration is changed. The live site keeps `site/src/global.css` until a migration is agreed.

- `system/tokens.css`: every token, light and dark, with responsive tokens that change at each breakpoint
- `system/tailwind.css`: the Tailwind v4 `@theme` map, for when the codebase adopts it
- `Arthaganit System Specimen.dc.html`: foundations, components and a tool page, all reading the tokens
- `Arthaganit System Playground.dc.html`: the specimen at true 390, 768, 1024, 1440 and 1920 widths, or all five side by side, light or dark

## What each source gives

| Source | Taken | Left out |
|---|---|---|
| Vercel Geist (foundation) | Type ladder and weights (400/500/600), 4px spacing, hairline before shadow, bimodal radii (6px tools, pill marketing), mono eyebrows, gray 50–1000 ladder | The mesh gradient, pure-neutral grays |
| Apple | Fluid display type, a 68ch text measure, the 680px text container, section rhythm 64/96/128, one idea per band | Photography-first pages, SF Pro |
| Linear | Desktop density from 1024: 40px controls, 40/36px rows, 14px chrome text, a 240px steps rail at 1440 | The near-black canvas, lavender accent |
| Stripe | Tabular figures, right-aligned money, ruled totals, a verdict beside every figure | Weight-300 display, indigo-violet brand colour |
| Arthaganit | Indigo ink (`oklch(0.255 0.06 268)`) as the gray ladder's hue, marigold highlighter, ledger red, Anek for display and the answer, the paper sheet for the answer, the copy voice | — |

## Type
- **Geist** for everything read or tapped, including table figures (`--figures`: tabular, lining).
- **Anek Latin 500** for display headlines, the wordmark and the one big answer figure.
- **Geist Mono 500** for eyebrows (12px caps, +0.04em) and nothing else.
- Display sizes are fluid (`clamp`); headings from 32px down are fixed, with tighter tracking the larger they are.
- Fonts load from Google Fonts here; the site must self-host them (as it does Figtree). Geist has no ₹ in some builds: keep the site's IBM Plex rupee fallback.

## Grid and containers
| Width | Columns | Gap | Margin | Section | Tool layout |
|---|---|---|---|---|---|
| 390 | 4 | 16 | 16 | 64 | One column, answer first, bar at the foot |
| 768 | 8 | 24 | 32 | 96 | One column, 2-up forms and cards |
| 1024 | 12 | 24 | 32 | 96 | Questions + answer (400px, pinned) |
| 1440 | 12 | 32 | 48 | 128 | Rail (240) + questions + answer (440) |
| 1920 | 12 | 32 | 64 | 128 | Same as 1440; margins grow, nothing stretches |

Containers: text 680, page 1200, wide 1440 (year grids, schedules only).

## Component dimensions
- Controls: `--control-md` 44px on phones and touch screens, 40px from 1024; `--control-sm` 32px for dense desktop chrome; `--control-lg` 48px for marketing CTAs.
- Inputs: 16px text always (no zoom on phones); label 14/20 500 above, hint or error 12/16 below.
- Rows: `--row-h` 48 / 40 / 36.
- Icons 16/20/24 at 1.5px stroke. Nav 56px.

## Rules
- **Cards**: white, 1px hairline, radius 12, padding `--card-pad`; no resting shadow. A card you can open lifts to `--shadow-2` on hover.
- **Panels**: `--bg-subtle`, radius 16, no border. For things you read (assumptions), never a control's edge.
- **Sheet**: the answer only, one per page. A double red margin rule (`--sheet-margin`) with 48px left padding, radius 4, `--shadow-paper`. It is the one element that looks like the document the bank receives. Ledger lines (`--sheet-lines`, every 24px) only on a hero sheet whose text sits on a 24px rhythm, never on a tool's answer.
- **Marker**: `background: var(--mark); color: var(--on-mark)` behind the single figure the bank reads first. A crisp, slanted swipe across the lower half of figures of 24px and up; `--mark-sm` for smaller text. On dark pages it covers the whole figure with ink on top. Once per view.
- **Section start**: a 1px ink rule across the page, then the mono eyebrow, then the display headline.
- **Forms**: a field's edge is `--edge` (3:1). Units sit inside the field (₹ left; %, years, months right). Errors turn the edge `--bad` and say the fix ("Enter a rate between 1% and 30%").
- **Buttons**: pills on home and landing pages; 6px squares inside tools. One primary (ink) per view.
- **Data**: figures tabular and right-aligned; totals under a 1px ink rule; the figure the bank reads gets the marker. Tables become stacked cards below 768.
- **Charts**: direct labels, no legend, no gradients. Bars `--viz-1`; a value below its level `--viz-short`; the bank's level a 2px `--viz-benchmark` line.
- **Colour**: marigold is never text; ledger red is the margin rule only; verdict colours only on verdicts. The night band (`--bg-band`) opens a page at most once.
- **Responsive**: components read responsive tokens (`--cols-*`, `--from-lg`, `--control-md`) rather than their own media queries.
