# Ganit: Arthaganit's design system

A proposal of 07-12-2026, made from Rahul's brief: Vercel Geist as the technical base, Apple's simplicity and
composition, Linear's density on a desktop, Stripe's way with figures, and one Arthaganit identity over all of it. Open
`index.html` to see every page at 390, 768, 1024, 1440 and 1920 px, light and dark. `ganit.css` is the source of every
value here; `theme.tailwind.css` maps it to Tailwind 4 for the site. Every figure in the demos is the engine's, from
the `sample-dscr` case (`cases/out/samples.md`): a manufacturing company's new term loan of ₹35,00,000 at 10.5% over
72 instalments.

## Overview

**What each source gives, and what it does not.**

| Source | Taken | Left |
|---|---|---|
| Vercel Geist | The 4 px grid, control heights 32/40/48, the 6 px control radius, hairlines in place of heavy borders, the type scale named by role, the token names | Geist Sans and the pure black and white |
| Apple | One idea on a screen, big quiet headings, generous air on the home page, the frosted nav, the pill for the single call to action | Product photography and the very large marketing type on tools |
| Linear | A 240 px rail on a desktop, 13 px chrome and tables at 1440 and up, a layered dark theme of four surface steps | The all-dark default and the purple |
| Stripe | Tabular lining figures everywhere, right-aligned money, stat tiles of label, figure and context, the mesh gradient (in the hero only) | The animated gradient behind everything |

**Arthaganit's own.** Indigo ink for words and marigold for the answer. Marigold is a highlighter: it underlines the
one figure a screen exists to give, washes the weakest year in a table and colours the weakest bar. It is never text on
white and never decoration. A ledger's double rule sits above a result.

**Modes.** A tool is Operate: precise and restrained, with the brand in its details. The home is Persuade: the mesh,
the big sentence and the pill belong there only.

## Colors

All values are OKLCH and hue 268 tints every neutral, so the greys sit with the ink.

| Token | Light | Dark | Use |
|---|---|---|---|
| ink | 0.24 0.055 268 | 0.965 0.008 85 | Headings, figures, primary fill |
| body | 0.40 0.035 268 | 0.84 0.012 268 | Running text |
| mute | 0.50 0.03 268 | 0.72 0.015 268 | Labels, hints, axes (4.5:1 or better) |
| faint | 0.66 0.02 268 | 0.58 0.018 268 | Placeholders only, never text a reader needs |
| canvas | 0.985 0.003 268 | 0.17 0.025 270 | The page |
| surface | white | 0.205 0.03 270 | Cards, panels, inputs |
| well | 0.965 0.006 268 | 0.19 0.028 270 | Table heads, a tint inside a panel |
| hairline | 0.915 0.01 268 | 0.29 0.035 270 | Every divider |
| edge | 0.62 0.03 268 | 0.52 0.035 270 | Input borders (3:1 for controls) |
| marigold | 0.82 0.15 76 | same | The answer's highlighter, the weakest bar |
| pass / short / caution | green, ledger red, amber, each with a wash | lifted for dark | Red only for a shortfall |
| dv-1 to dv-4 | indigo, marigold, teal, rose | lifted for dark | Chart series in this order |

Dark mode is never pure black or white; the primary button turns into a light fill with dark text, and focus rings
turn marigold.

## Typography

**One face, Figtree, at 400, 500 and 600.** It has a tall x-height (0.50 em) and open capitals (0.70 em), so headings
stand up. Anek, the site's heading face today, has short, wide capitals (0.64 em) that read as pressed from above when
large (D-UX-383 said as much), so Ganit drops it from headings and figures. Figures use `tnum` and `lnum` everywhere.

| Role | Size / line | Tracking | Weight |
|---|---|---|---|
| display-2xl | 44 to 72 / 1.02 | −0.04em | 600 |
| display-xl | 36 to 56 / 1.05 | −0.035em | 600 |
| heading-xl | 28 to 36 / 1.15 | −0.028em | 600 |
| heading-lg | 24 / 32 | −0.02em | 600 |
| heading-md | 20 / 28 | −0.012em | 600 |
| heading-sm | 16 / 24 | 0 | 600 |
| body-lg | 18 / 28 | 0 | 400 |
| body | 16 / 24 | 0 | 400 |
| body-sm | 14 / 20 | 0 | 400 |
| dense | 13 / 18 | 0 | 400 to 500, rails and tables at 1440+ |
| caption | 12 / 16 | 0 | 500 |
| figure-hero | 48 to 80 / 1 | −0.04em | 600 |
| figure-lg | 32 / 1.1 | −0.03em | 600 |

Lines run 45 to 75 characters (`.measure`, 62ch). There are no small labels above headings.

## Layout

- **Space:** a 4 px base: 4, 8, 12, 16, 24, 32, 40, 48, 64, 96, 128. Inside a part 4 to 24, between parts 24 to 48,
  between sections 64 to 128 (`--section` scales with the width).
- **Containers:** text 680, form 560, app 1200, wide 1440. Gutters 16, 24, 32, 40 at 390, 768, 1024, 1440.
- **Columns:** 4 below 640, 8 to 1023, 12 from 1024. Grid children take `min-width: 0`, so a wide table scrolls inside
  its own box and never pushes the page sideways.
- **Breakpoints:** 640, 768, 1024, 1280, 1440, 1920.

**A tool screen, width by width.**

| Width | Composition |
|---|---|
| 390 | One column: form, then the answer. The answer is pinned in a bar at the foot (figure, verdict, "See why"). Controls 44 tall on touch. The table's year column stays put as the figures scroll. |
| 768 | Form fields pair up; navigation shows; the answer follows the form; stat tiles go four across once their box allows. |
| 1024 | Form 5 columns beside the answer 7; the answer is sticky. The pin bar goes. |
| 1440 | A 240 px rail of the seven tools appears; form 4, answer 8; tables drop to 13 px. |
| 1920 | The content holds at 1440 wide; the margins grow, the type does not. |

**The home.** A hero of the mesh and Rahul's sentence, with one card that shows a sample's answer; the seven tools as
cards (one up to four across, the DSCR wide); a closing band with the second sentence and one call to action.

## Elevation & Depth

| Level | Use | Light | Dark |
|---|---|---|---|
| 0 | Panels, tables | hairline only | hairline only |
| 1 | Cards, inputs, the pressed segment | a 1 px whisper | a 4% white ring |
| 2 | Verdict, menus, hovered cards | layered soft shadow | ring and deep shadow |
| 3 | Documents, sheets, the hero card | the paper shadow | ring and deeper shadow |

The nav and the pin bar are frosted (82 to 90% canvas, a 14 px blur).

## Shapes

Radius 4 for badges, 6 for buttons and inputs, 12 for cards, 16 for panels and sheets, 24 for hero media. The pill
is for one marketing call to action a screen, never in a tool. Icons are 1.6 px line drawings on a 24 grid.

## Components

- **Button:** primary (ink fill), secondary (surface, strong hairline, whisper), ghost; 32, 40, 48 tall; pressing
  scales to 0.98. One primary a screen.
- **Segmented control:** Simple and Professional; a sunk track, the chosen segment raised on surface.
- **Field:** label above (14/500), the unit inside the box (₹ before, "lakh" or "months" after), hint below (12),
  an error in ledger red that says what to do. Focus is a 3 px ring of the focus colour.
- **Stat tiles:** label, figure, context, with hairlines between and no box in a box; two across in a narrow box,
  four from 760 px of box (a container query, so they fit wherever they are placed).
- **Verdict:** the label and its badge, the hero figure with the marigold rule, one sentence in words, then each test
  with its figure and a tick.
- **Ledger table:** caption-size head on a well, right-aligned tabular figures, the weakest row washed in marigold,
  a double rule above the result.
- **Chart:** drawn at its real width, so its words are real sizes. Values sit on the bars, the benchmark is a dashed
  line labelled at its end (in the legend on a phone), the weakest bar is marigold. The scale only draws; every value
  shown is the engine's.
- **Badges:** pass, short, caution, draft, plain; a dot and the words, never colour alone.
- **Sheet:** a grip on a phone, a floating panel from 768.
- **Progress rail:** three steps as bars; done in ink, the current half filled.
- **Nav, rail, pin bar, footer** as in the tool screen.

## Do's and Don'ts

**Do**
- Put the answer first, in words with its figure.
- Use marigold for the one thing the screen is for.
- Keep figures tabular and right-aligned; years whole (`.nowrap`).
- Let a table scroll inside its box on a phone, with the year column fixed.
- Test every screen at 390 and 1440 first, in both themes.

**Don't**
- Use Anek or any squat face for headings or figures.
- Use the mesh, the pill or display type inside a tool.
- Use red for anything but a shortfall.
- Put marigold text on white, gradient text, one-sided accent bars or hard offset shadows.
- Show a figure the engine did not work.
- Call the tool or a page an architect (CLAUDE.md, line 21).
