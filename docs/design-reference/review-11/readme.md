# Arthaganit Ledger — design system

Arthaganit (artha, money + ganit, arithmetic) is a set of free loan tools for Indian borrowers: entrepreneurs, accountants and families building a home. Six tools each work out one part of a **project report**, the paper a bank reads before it lends: construction estimate, loan eligibility, projections, CMA data, DSCR statement and repayment schedule. The home page's promise is the site's own line: **"Know your loan before the bank does."**

**Ledger** is a single visual language built from studying five references. It rests on one idea: **the report is a ledger, and the page is your accountant's desk.** Real report pages lie on cream ruled paper. Navy ink marks them up by hand, a marigold highlighter shows what the bank will look at, a rubber stamp gives the verdict, and the sheets stack into one report.

## Sources
- Live site: https://arthaganit.com · code: GitHub `rsplenum/Finance_tools`, branch `main`, folder `site/` (see `github.md`)
- Motion rules in the repo: `docs/archive/DESIGN-MOTION.md`; home film code: `site/src/home/film.ts`, `films.ts`, `fan.ts`, `home.ts`
- Worked example: `uploads/Project report - Tripadi Enterprises.pdf` → pages in `assets/report/p01–p14.jpg`
- Style references (uploads): tax-tracker site (`WhatsApp … 22.29.32.jpeg`), customer-research site (`… 22.29.32 (1).jpeg`), home-warranty site (`… 22.29.32 (2).jpeg`), AI-marketing site (`… 22.29.33*.jpeg`, `… 22.29.34*.jpeg`); earlier film and deck reference: reboot.studio
- There is no logo. The name is set in Young Serif wherever a mark would go.

## What each reference says, and what Ledger keeps

| Reference | Its elements | What they convey | Kept in Ledger as |
|---|---|---|---|
| Tax-tracker (hand-drawn) | Monoline ink characters, one ink colour, lavender panels, chunky serif, dotted journey trails, stairs | Bureaucracy made human, a companion through a maze | **Ink marks**: monoline, slightly wobbly, one colour. They mark up real pages (circles, underlines, arrows, ticks); no cartoon people |
| Customer research | Real product screenshots with highlight chips, a deep band with curved edges, a yellow accent | Proof: this is the real thing; a change of chapter | **Real pages as imagery**, annotated. **Night band** for the bank's side of the table |
| Home warranty | Cream paper, light slab serif, a sun, a circular stamp badge, a giant wordmark band, a thin-line icon grid | Warmth, protection, a promise kept | **Cream ledger paper**; the badge becomes the **verdict stamp**; a **signature sign-off** |
| AI marketing | Isometric tiles, a perspective floor grid, accordions by role, a browser-window CTA, black sections | A system built of parts; precision | **Sheet stack**: thin isometric sheets, one per tool, settling into the report. **Borrower accordion** |
| Arthaganit live site | Figtree, navy ink, centred headline, sample PDFs | Calm, plain, honest | Figtree for UI, navy ink, the copy voice |

Left out on purpose: characters, which need an illustrator; colourful collages, which add noise; gradients; the purple of the AI and research sites, which marigold replaces; perspective floors, which the ledger rules replace.

## Content fundamentals
- **Voice:** a careful accountant talking to a client across the desk. Plain, exact, never salesy. Use "you" for the reader and "the bank" for the lender. Never name a real bank.
- **Casing:** sentence case everywhere, including buttons ("Start a project report"). Use capitals only for stamp text ("MEETS 1.25").
- **Numbers carry the message:** use Indian grouping (₹4,88,00,000), ratios to two decimals (1.36), and state benchmarks beside results ("1.36 · Meets 1.25").
- **Questions name the tools' jobs:** "Can the business repay the loan?", "How much can I borrow?", "What will each instalment be?"
- **Margin notes** are short and handwritten, at most eight words: "the bank looks here first".
- **No emoji, no exclamation marks, no hype words.** Privacy is stated plainly: "No sign-up: the figures you type stay in your browser; we count only which steps are used, never what you type."

## Visual foundations
- **Colour:** cream paper `--paper`, white sheets `--sheet`, navy ink `--ink` as the only text colour on paper. **Marigold** `--marigold` has one job: it highlights what the bank will look at, and is never used for body text. Night `--night` is used for full-width bands and dark report pages. Verdict colours (`--meets`, `--short`) appear only on verdicts. The red margin line is a 1.5px rule, never a fill.
- **Type:** Young Serif for display and titles (warm, bookish, one weight). Figtree for everything you read or tap, and for all figures, with `--figures` (tabular, lining). Kalam for margin notes only; it is a handwriting face from the Indian Type Foundry.
- **Backgrounds:** cream paper, optionally ruled (`--bg-ledger`, rules every 32px and a red margin at 64px) behind heroes and diagrams. No images bleed full-width except real report pages on the night band. No gradients, apart from a protection fade where text sits over a page.
- **Imagery:** real report pages (`assets/report`) are the photography. Light pages sit on paper; darkened pages sit on night. Pages are tilted by 1–3° at most when lying "on the desk".
- **Ink marks:** 2–2.4px round-capped navy strokes, passed through the `rough` SVG filter (displacement 3–5) so they look hand-drawn. Circles never close perfectly. The highlighter is a flat marigold bar behind text at 85% height.
- **Stamp:** circular, ink or marigold ring with capitals around a centre figure, rotated −8° to −14°. It lands once, with a short press and no bounce.
- **Cards:** white sheet, 2px ink border, `--radius-card` 18px, no resting shadow. On hover the card lifts with the offset ink shadow `--shadow-offset` and moves −2px. Panels are paper-2, `--radius-panel` 28px, borderless.
- **Sheets on the desk:** `--radius-sheet` 4px, `--shadow-sheet`.
- **Borders:** ink 2px for things you can act on; 1px rule for dividers; dashed rule for "goes into" footers.
- **Radii:** 4 for sheets, 10 for controls, 18 for cards, 28 for panels, pill for buttons and chips.
- **Layout:** max width 1180px with 24px gutters; generous vertical rhythm (72–96px between sections); left-aligned headings, with centring used only for the closing sign-off. No sticky elements except the top bar on scroll.
- **Hover:** links shift to `--link-hover`; buttons darken by one step; cards get the offset shadow. **Press:** translate back to 0 and drop the shadow. Focus: a 2px marigold outline with a 2px offset.
- **Transparency and blur:** none, except the protection fade over pages.
- **Motion** (`tokens/motion.css`): one clock. The camera glides and never cuts. Ink writes itself along its path (`--dur-ink`). The highlighter sweeps left to right (`--dur-highlight`). Sheets settle into the stack with `--stagger`. The stamp presses once (`--dur-stamp`). Reduced motion shows the final frame.

## Iconography
No icon font. Icons are **drawn objects, not glyphs**: the six tool marks (a gauge, a house with a dimension line, rising bars, a form grid, a measuring glass filled to a dashed line, a calendar) in the same ink style as the marks, each with one marigold fill. They live inline in the tool cards; copy them from `Home Ledger.dc.html` or `Home Notion Style v2.dc.html`. Unicode is used only for ₹, →, · and ✓ (the report's "Meets" check). No emoji. If a small UI glyph is needed (close, chevron), use Lucide from CDN at 1.75px stroke; this is a substitution, so flag it.

## Index
- `styles.css` — the entry point (imports only) → `tokens/fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `motion.css`
- `fonts/` — Figtree (from the site), Young Serif and Kalam (Google Fonts, latin)
- `guidelines/` — specimen cards for colour, type, spacing and the motifs (the Design System tab)
- `Home Ledger.dc.html` — the fusion home page in this system
- `assets/report/` — the real report pages used as imagery
- Earlier explorations: `Home v9.dc.html`, `Film Ideas.dc.html`, `Home Notion Style v2.dc.html`, `Home Style Violet/Sunrise/Tiles.dc.html`
- `SKILL.md` — for using this system in Claude Code
- Not built yet: React components and the website UI kit
