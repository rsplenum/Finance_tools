/**
 * The headline's objects (Rahul, 04-12-2026, a full recording of reboot.studio: "what refinement can you do"; ledger
 * UX-10). Reboot's small things are not icons: each is the thing its sentence names, doing what the sentence says (a
 * score ring that fills, a calendar that turns its month, the team's own faces). Ours were seven look-alike squares, a
 * line mark in each, told apart by colour alone (UX-6.4, UX-8.1). Now each tool phrase ends on its own object, a
 * different shape each, acting its answer once as the reading head reaches it (home.css, `.hl-obj`):
 * - the report: its pages fan out and a tick is stamped on them;
 * - the DSCR: a ring sweeps past the benchmark's notch to the sample's cover, which stands inside from the first frame
 *   (UX-5.3: no figure a tool did not give);
 * - projections ("cash credit renewed"): a calendar's leaf turns from last year to the limit's year, and a renewal mark lands;
 * - the eligibility ("the home loan you can get"): a house rises, its roof drops on, its door lights;
 * - the CMA ("read your business's figures"): the limits as bars on a sheet, a lens coming to rest on the limit;
 * - the schedule ("know your loan"): each year's principal and interest as bars, in the order the loan is repaid.
 * Every length and figure is the engine's, from the tile's own sample (home/tiles.ts, CLAUDE.md 12); nothing here is
 * worked out anew. A 48-unit-high box each; `w` is its width in the same units. A picture only (aria-hidden): the
 * phrase is the link.
 *
 * A part's class says how it arrives (home.css): `o-rise` grows from its foot, `o-pop` springs from its middle, `o-draw`
 * is drawn along its length, `o-sweep` is drawn to `--f` of its length, `o-fan` turns to `--a` about its foot, `o-drop`
 * falls into place, `o-slide` comes in from the left, `o-turn` is a calendar leaf folding up and away. `--d` is when,
 * in seconds after the object lands.
 */
import type { Tile } from './tiles';

export interface HeadObject { w: number; svg: string }

const r2 = (x: number) => Math.round(x * 100) / 100;
const at = (cls: string, d: number, more = '') => `class="${cls}" style="--d:${d}s;${more}"`;
/** Bars on one foot line, each `n` against the tallest: the engine's figures as lengths. */
function bars(ns: number[], x: number, foot: number, width: number, gap: number, tall: number) {
  const max = Math.max(...ns, 1e-9);
  return ns.map((n, i) => ({ x: r2(x + i * (width + gap)), h: r2(Math.max(1.2, (n / max) * tall)), y: 0, i })).map((b) => ({ ...b, y: r2(foot - b.h) }));
}
const short = (fy: string) => fy.replace(/^\d\d(\d\d-\d\d)$/, '$1');

/** `key` makes the gradients' names its own: the report's object stands in both headlines. */
export function headObject(t: Tile, key: string): HeadObject {
  const id = `${key}-${t.id}`;
  const grad = (name: string, from: string, to: string, x2 = 0, y2 = 1) =>
    `<linearGradient id="${id}-${name}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" style="stop-color:${from}"/><stop offset="1" style="stop-color:${to}"/></linearGradient>`;
  const fill = (name: string) => `fill="url(#${id}-${name})"`;
  const lit = (c: string, by = 22) => `color-mix(in oklch, ${c}, white ${by}%)`;
  const deep = (c: string, by = 22) => `color-mix(in oklch, ${c}, black ${by}%)`;
  const PAPER = 'oklch(1 0 0)', EDGE = 'oklch(0.255 0.065 270 / 0.16)', INK = 'oklch(0.255 0.065 270)';
  const f = t.film;

  if (f.id === 'report') {
    const bs = bars(f.values, 12.6, 38.6, 2.5, 1.1, 14);
    const page = (cls: string) => `<rect ${cls} x="9" y="5" width="26" height="37.5" rx="3.2" ${fill('page')} stroke="${EDGE}" stroke-width="0.7"/>`;
    return { w: 45, svg:
      `<defs>${grad('page', PAPER, 'oklch(0.955 0.012 85)')}${grad('seal', lit('var(--t-green)', 30), deep('var(--t-green)', 10), 0.4, 1)}</defs>` +
      page(at('o-fan', 0.16, '--a:-12deg')) + page(at('o-fan', 0.22, '--a:11deg')) + page('') +
      `<rect ${at('o-draw-x', 0.3)} x="13" y="9.6" width="11" height="3" rx="1.5" fill="${INK}"/>` +
      `<rect ${at('o-draw-x', 0.38)} x="13" y="15.2" width="18" height="2" rx="1" fill="${INK}" opacity="0.3"/>` +
      bs.map((b) => `<rect ${at('o-rise', r2(0.5 + b.i * 0.05))} x="${b.x}" y="${b.y}" width="2.5" height="${b.h}" rx="0.7" style="fill:var(--t-green)"/>`).join('') +
      `<g ${at('o-pop', 0.78)}><circle cx="35.5" cy="37" r="8.6" fill="${PAPER}"/><circle cx="35.5" cy="37" r="7.4" ${fill('seal')}/>` +
      `<path ${at('o-draw', 0.98)} pathLength="1" d="M31.9 37.2l2.6 2.6 4.8-5.2" fill="none" stroke="${PAPER}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></g>` };
  }

  if (f.id === 'dscr') {
    // The ring runs to twice the benchmark, so the benchmark's notch stands at the top and the cover reads against it.
    const frac = r2(Math.min(1, Math.max(0, f.lowest / (2 * f.level)))), meets = f.lowest >= f.level;
    const R = 19.4, arc = `M${r2(24 - R * Math.SQRT1_2)} ${r2(24 + R * Math.SQRT1_2)}A${R} ${R} 0 1 1 ${r2(24 + R * Math.SQRT1_2)} ${r2(24 + R * Math.SQRT1_2)}`;
    return { w: 48, svg:
      `<defs><radialGradient id="${id}-disc" cx="0.32" cy="0.2" r="0.95"><stop offset="0" style="stop-color:${lit('var(--t-ink)', 26)}"/><stop offset="0.55" style="stop-color:var(--t-ink)"/><stop offset="1" style="stop-color:${deep('var(--t-ink)', 30)}"/></radialGradient></defs>` +
      `<circle class="o-disc" cx="24" cy="24" r="23" ${fill('disc')}/>` +
      `<path d="${arc}" fill="none" stroke="oklch(1 0 0 / 0.17)" stroke-width="3" stroke-linecap="round"/>` +
      `<path ${at('o-sweep', 0.2, `--f:${frac};stroke:var(${meets ? '--t-mint' : '--t-red'})`)} pathLength="1" d="${arc}" fill="none" stroke-width="3" stroke-linecap="round"/>` +
      `<path ${at('o-pop', 0.62)} d="M24 2.2v5" stroke="${PAPER}" stroke-width="1.7" stroke-linecap="round"/>` +
      `<text x="24" y="29.2" text-anchor="middle" fill="${PAPER}" class="o-fig" style="font-size:14.4px">${t.fig.big}<tspan dx="0.4" style="font-size:9px">${t.fig.unit ?? ''}</tspan></text>` };
  }

  if (f.id === 'projections') {
    // The year the sample's limit is for, and the year before it, as the tool names them.
    const m = /(\d{4}-\d{2})/.exec(t.fig.label), now = m ? m[1] : f.years.at(-1)!, k = f.years.indexOf(now), before = k > 0 ? f.years[k - 1] : '';
    const leaf = (fy: string, cls: string, ink: string) => `<g ${cls}><rect x="3" y="15.5" width="38" height="27.5" rx="0" fill="${PAPER}"/><text x="21" y="31.6" text-anchor="middle" fill="${ink}" class="o-fig" style="font-size:12.4px">${short(fy)}</text></g>`;
    return { w: 47, svg:
      `<defs>${grad('band', lit('var(--t-sky)', 24), deep('var(--t-sky)', 8))}<clipPath id="${id}-c"><rect x="3" y="6" width="38" height="38" rx="7.5"/></clipPath></defs>` +
      `<g clip-path="url(#${id}-c)"><rect x="3" y="6" width="38" height="38" fill="${PAPER}"/>` +
      leaf(now, '', INK) + (before ? leaf(before, at('o-turn', 0.22), 'oklch(0.255 0.065 270 / 0.5)') : '') +
      `<rect x="3" y="6" width="38" height="10.5" ${fill('band')}/></g>` +
      `<rect x="3" y="6" width="38" height="38" rx="7.5" fill="none" stroke="${EDGE}" stroke-width="0.7"/>` +
      `<rect x="12.6" y="2.6" width="3.4" height="8.4" rx="1.7" fill="${INK}"/><rect x="28" y="2.6" width="3.4" height="8.4" rx="1.7" fill="${INK}"/>` +
      `<g ${at('o-pop', 0.74)} transform="translate(2.2 3) scale(0.94)" ><circle cx="38" cy="38.4" r="8.4" fill="${PAPER}"/><circle cx="38" cy="38.4" r="7.2" style="fill:var(--t-marigold)"/>` +
      `<g ${at('o-spin', 0.8)}><path d="M41.6 38.4a3.6 3.6 0 1 1-1.3-2.8" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/><path d="M40.9 33.2v2.9h-2.9" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g></g>` };
  }

  if (f.id === 'eligibility') {
    return { w: 47, svg:
      `<defs>${grad('wall', lit('var(--t-indigo)', 20), deep('var(--t-indigo)', 12), 0.3, 1)}${grad('door', lit('var(--t-marigold)', 30), 'var(--t-marigold)')}</defs>` +
      `<path ${at('o-rise', 0)} d="M8 21v20a3.4 3.4 0 0 0 3.4 3.4h23.2A3.4 3.4 0 0 0 38 41V21L23 8.5z" ${fill('wall')}/>` +
      `<path ${at('o-rise', 0.34)} d="M18.6 44.4V32.8a2.2 2.2 0 0 1 2.2-2.2h4.4a2.2 2.2 0 0 1 2.2 2.2v11.6z" ${fill('door')}/>` +
      `<path ${at('o-drop o-roof', 0.2)} d="M4.2 23.2L23 6.6l18.8 16.6" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<g ${at('o-pop', 0.7)}><circle cx="38.6" cy="38.6" r="8.2" fill="${PAPER}"/><circle cx="38.6" cy="38.6" r="7" style="fill:var(--t-marigold)"/>` +
      `<text x="38.6" y="42.3" text-anchor="middle" fill="${INK}" class="o-fig" style="font-size:10.4px">₹</text></g>` };
  }

  if (f.id === 'cma') {
    const main = Math.max(0, f.bars.findIndex((b) => b.main)), bs = bars(f.bars.map((b) => b.n), 8.6, 38, 6.4, 2.4, 22);
    const lx = r2(bs[main].x + 3.2), ly = r2(bs[main].y + Math.min(6, bs[main].h / 2));
    return { w: 47, svg:
      `<defs>${grad('page', PAPER, 'oklch(0.955 0.012 85)')}${grad('bar', lit('var(--t-red)', 18), 'var(--t-red)')}</defs>` +
      `<rect x="3" y="4.5" width="36" height="39" rx="5.4" ${fill('page')} stroke="${EDGE}" stroke-width="0.7"/>` +
      `<rect ${at('o-draw-x', 0.18)} x="21" y="9.6" width="13" height="2.6" rx="1.3" fill="${INK}"/>` +
      `<path d="M7.4 38.9h27.2" stroke="${INK}" stroke-width="1.1" stroke-linecap="round" opacity="0.35"/>` +
      bs.map((b) => `<rect ${at('o-rise', r2(0.26 + b.i * 0.09))} x="${b.x}" y="${b.y}" width="6.4" height="${b.h}" rx="1.4" ${b.i === main ? fill('bar') : `fill="${INK}" opacity="0.26"`}/>`).join('') +
      `<g ${at('o-slide', 0.62)}><circle cx="${lx}" cy="${ly}" r="8.2" fill="oklch(1 0 0 / 0.22)" stroke="${INK}" stroke-width="2.6"/>` +
      `<path d="M${r2(lx + 6.2)} ${r2(ly + 6.2)}l6 6" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/></g>` };
  }

  if (f.id === 'schedule') {
    const n = f.years.length, width = r2(Math.min(4.4, (34 - (n - 1) * 1.5) / n)), totals = f.years.map((_, i) => f.principal[i] + f.interest[i]);
    const all = bars(totals, r2(24 - (n * width + (n - 1) * 1.5) / 2), 38.5, width, 1.5, 24);
    return { w: 48, svg:
      `<defs>${grad('card', lit('var(--t-amber)', 26), 'var(--t-amber)', 0.3, 1)}</defs>` +
      `<rect x="1" y="4.5" width="46" height="39" rx="9" ${fill('card')}/>` +
      all.map((b) => {
        const p = r2(b.h * (f.principal[b.i] / (totals[b.i] || 1)));
        return `<g ${at('o-rise', r2(0.16 + b.i * 0.07))}><rect x="${b.x}" y="${b.y}" width="${width}" height="${b.h}" rx="1.1" fill="${PAPER}"/>` +
          `<rect x="${b.x}" y="${r2(38.5 - p)}" width="${width}" height="${p}" rx="1.1" fill="${INK}"/></g>`;
      }).join('') };
  }

  // The estimate has no phrase in either headline today; it stands as its tile's own colour, so a new phrase never breaks.
  return { w: 44, svg: `<rect x="2" y="4" width="40" height="40" rx="10" style="fill:var(--t-red)"/>` };
}
