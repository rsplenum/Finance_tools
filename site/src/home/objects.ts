/**
 * Inline headline SVG micro-stories (`home/Headline.astro`):
 * sculpted mini-artifacts driven directly by the deterministic engine's sample figures (`home/tiles.ts`).
 *
 * Hero phrases:
 * - `report`: Integrates the project report tile film directly into a fanned 3-sheet dossier: project cost rule,
 *   Term Loan vs Promoter Own Funds split bar, dashed red benchmark rule across 5 rising DSCR bars, and emerald seal.
 * - `dscr`: Dark rounded ratio card with 4 multi-year DSCR bars (weakest highlighted in marigold), benchmark line,
 *   and sweeping emerald gauge arc around the computed figure.
 * - `cma` (hero): Dealt CMA Forms I–VI rising behind an MPBF assessment ledger + magnifying lens locking onto limit.
 * - `eligibility`: Rising stepped affordability bars, lit indigo home with amber doorway & gable roof, and ₹ coin.
 * - `renovation`: Interior floorplan / room wall upgrading with paint-roller sweep transforming muted slate into mint & sky.
 * - `newhome`: Foundation plinth, ground & upper storey walls rising in sequence, terracotta gable roof & cost bars.
 *
 * Night closing phrases (matching craft & weight, each distinct in silhouette):
 * - `cma` (night): Open two-page operating ledger showing revenue/profit inflows + profitability curve & verification seal.
 * - `schedule`: Warm amber card showing multi-year Principal + Interest bars with a descending payoff balance curve.
 * - `lender`: Classical bank portico with columns rising, pediment roof, marigold doorway & approval badge.
 */
import type { Tile } from './tiles';

export type ObjectKind =
  | 'report'
  | 'dscr'
  | 'cma'
  | 'eligibility'
  | 'renovation'
  | 'newhome'
  | 'schedule'
  | 'lender';

export interface HeadObject { w: number; svg: string }

const r2 = (x: number) => Math.round(x * 100) / 100;
const at = (cls: string, d: number, more = '') => `class="${cls}" style="--d:${d}s;${more}"`;

function bars(vs: number[], x0: number, base: number, w: number, gap: number, top: number) {
  const max = Math.max(...vs, 1e-9);
  return vs.map((v, i) => {
    const h = r2(Math.max(1.5, (v / max) * top));
    return { x: r2(x0 + i * (w + gap)), y: r2(base - h), h, i };
  });
}

export function headObject(t: Tile | undefined, which: 'hero' | 'night', kind: ObjectKind = (t?.id ?? 'lender') as ObjectKind): HeadObject {
  const id = `${which}-${kind}`;
  const night = which === 'night';
  const EDGE = 'oklch(0.255 0.065 270 / 0.16)';
  const lit = (c: string, n: number) => `color-mix(in oklch, ${c}, white ${n}%)`;
  const deep = (c: string, n: number) => `color-mix(in oklch, ${c}, black ${n}%)`;
  const grad = (name: string, a: string, b: string, x2 = 0, y2 = 1) =>
    `<linearGradient id="${id}-${name}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" style="stop-color:${a}"/><stop offset="1" style="stop-color:${b}"/></linearGradient>`;
  const fill = (name: string) => `fill="url(#${id}-${name})"`;
  const PAPER = '#ffffff';
  const PAPER_WARM = 'oklch(0.975 0.012 85)';
  const INK = 'oklch(0.255 0.065 270)';
  const f = t?.film;

  if (kind === 'lender') {
    return {
      w: 50,
      svg:
        `<defs>${grad('pediment', lit('var(--t-sky)', 24), 'var(--t-sky)')}${grad('stone', PAPER, PAPER_WARM)}${grad('door', lit('var(--t-marigold)', 28), 'var(--t-marigold)')}${grad('seal', lit('var(--t-green)', 22), deep('var(--t-green)', 8), 0.3, 1)}</defs>` +
        // Stepped bank plinth
        `<rect ${at('o-draw-x', 0.06, 'fill:var(--t-sky)')} x="3" y="39.5" width="39" height="4" rx="1.4" opacity="0.88"/>` +
        `<rect ${at('o-draw-x', 0.12, `fill:${PAPER_WARM}`)} x="6" y="35.5" width="33" height="4" rx="1.1" stroke="${EDGE}" stroke-width="0.7"/>` +
        // Warm cream portico backing & marigold arched bank doorway
        `<rect ${at('o-rise', 0.14)} x="8.5" y="18.5" width="28" height="17" rx="1" ${fill('stone')} stroke="${EDGE}" stroke-width="0.7"/>` +
        `<path ${at('o-rise', 0.32)} d="M19.5 35.5v-8.2a3 3 0 0 1 6 0v8.2z" ${fill('door')}/>` +
        // 4 classical columns rising cleanly
        `<rect ${at('o-rise', 0.18, `fill:${PAPER}`)} x="10" y="18.5" width="3.2" height="17" rx="0.8" stroke="${EDGE}" stroke-width="0.7"/>` +
        `<rect ${at('o-rise', 0.22, `fill:${PAPER}`)} x="15.4" y="18.5" width="3.2" height="17" rx="0.8" stroke="${EDGE}" stroke-width="0.7"/>` +
        `<rect ${at('o-rise', 0.26, `fill:${PAPER}`)} x="26.4" y="18.5" width="3.2" height="17" rx="0.8" stroke="${EDGE}" stroke-width="0.7"/>` +
        `<rect ${at('o-rise', 0.3, `fill:${PAPER}`)} x="31.8" y="18.5" width="3.2" height="17" rx="0.8" stroke="${EDGE}" stroke-width="0.7"/>` +
        // Classical triangular pediment dropping onto columns
        `<path ${at('o-drop o-roof', 0.36)} d="M3 19.2L22.5 6.8 42 19.2z" ${fill('pediment')} stroke="oklch(1 0 0 / 0.45)" stroke-width="0.8" stroke-linejoin="round"/>` +
        `<circle ${at('o-pop', 0.48, 'fill:var(--t-marigold)')} cx="22.5" cy="14.2" r="2.1"/>` +
        // Approval seal badge at right
        `<g ${at('o-pop', 0.56)}><circle cx="40.5" cy="36.2" r="7.8" fill="${PAPER}"/><circle cx="40.5" cy="36.2" r="6.5" ${fill('seal')}/>` +
        `<path ${at('o-draw', 0.64)} pathLength="1" d="M37.4 36.4l2.1 2.1 4.1-4.3" fill="none" stroke="${PAPER}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    };
  }

  if (kind === 'report' || f?.id === 'report') {
    const rf = f?.id === 'report' ? f : { id: 'report' as const, cost: '₹34.75 L', loan: { n: 25, text: '25 L' }, own: { n: 9.75, text: '9.75 L' }, values: [1.25, 1.49, 1.81, 2.21, 2.73], level: 1.25 };
    const total = rf.loan.n + rf.own.n || 1;
    const loanW = r2(22.5 * (rf.loan.n / total));
    const ownW = r2(22.5 - loanW);
    const bs = bars(rf.values.slice(0, 5), 11, 39, 3.2, 1.35, 13.5);
    const maxV = Math.max(...rf.values.slice(0, 5), 1e-9);
    const benchY = r2(39 - Math.max(1.5, (rf.level / maxV) * 13.5));
    return {
      w: 48.5,
      svg:
        `<defs>${grad('page', PAPER, PAPER_WARM)}${grad('green', lit('var(--t-green)', 14), deep('var(--t-green)', 8))}${grad('indigo', lit('var(--t-sky)', 18), 'var(--t-sky)')}${grad('seal', lit('var(--t-green)', 24), deep('var(--t-green)', 10), 0.3, 1)}${grad('loan', 'var(--t-sky)', lit('var(--t-indigo)', 22), 1, 0)}</defs>` +
        // Fanned dossier covers + crisp white dossier integrating the project report film story
        `<rect ${at('o-fan', 0.08, '--a:-16deg;')} x="5.5" y="6" width="27" height="36.5" rx="5.5" ${fill('green')} stroke="oklch(1 0 0 / 0.35)" stroke-width="0.7"/>` +
        `<rect ${at('o-fan', 0.13, '--a:13deg;')} x="13" y="6" width="27" height="36.5" rx="5.5" ${fill('indigo')} stroke="oklch(1 0 0 / 0.35)" stroke-width="0.7"/>` +
        `<rect x="7.5" y="4.5" width="30" height="39" rx="5.5" ${fill('page')} stroke="${EDGE}" stroke-width="0.8"/>` +
        // 1. Project cost bar
        `<rect ${at('o-draw-x', 0.12)} x="11" y="9" width="22.5" height="2.8" rx="1.4" fill="${INK}"/>` +
        // 2. Loan vs Promoter's own funds split bar
        `<rect ${at('o-draw-x', 0.22)} x="11" y="14.2" width="${loanW}" height="3.8" rx="1.2" ${fill('loan')}/>` +
        `<rect ${at('o-draw-x', 0.28, 'fill:var(--t-marigold)')} x="${r2(11 + loanW + 0.9)}" y="14.2" width="${Math.max(2, ownW - 0.9)}" height="3.8" rx="1.2"/>` +
        // 3. Dashed benchmark + 5 rising yearly DSCR bars
        `<line ${at('o-draw', 0.3)} pathLength="1" x1="10.5" y1="${benchY}" x2="34.5" y2="${benchY}" stroke="var(--t-red)" stroke-width="0.95" stroke-dasharray="2 1.4"/>` +
        bs.map((b) => `<rect ${at('o-rise', r2(0.34 + b.i * 0.045), 'fill:var(--t-green)')} x="${b.x}" y="${b.y}" width="3.2" height="${b.h}" rx="0.9"/>`).join('') +
        // 4. Lender-ready emerald checkmark seal
        `<g ${at('o-pop', 0.56)}><circle cx="39" cy="36.8" r="8.6" fill="${PAPER}"/><circle cx="39" cy="36.8" r="7.2" ${fill('seal')}/>` +
        `<path ${at('o-draw', 0.66)} pathLength="1" d="M35.5 37l2.4 2.4 4.6-4.9" fill="none" stroke="${PAPER}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    };
  }

  if (kind === 'dscr' && f?.id === 'dscr' && t) {
    const frac = r2(Math.min(1, Math.max(0, f.lowest / (2 * f.level))));
    const meets = f.lowest >= f.level;
    const bs = bars(f.values.slice(0, 4), 6, 36.5, 2.8, 1.2, 13.5);
    const maxV = Math.max(...f.values.slice(0, 4), 1e-9);
    const benchY = r2(36.5 - Math.max(1.5, (f.level / maxV) * 13.5));
    const R = 12.2;
    const cx = 35.5, cy = 24;
    const arc = `M${r2(cx - R * Math.SQRT1_2)} ${r2(cy + R * Math.SQRT1_2)}A${R} ${R} 0 1 1 ${r2(cx + R * Math.SQRT1_2)} ${r2(cy + R * Math.SQRT1_2)}`;
    return {
      w: 52,
      svg:
        `<defs><linearGradient id="${id}-card" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" style="stop-color:var(--dscr-top, oklch(0.34 0.08 268))"/><stop offset="1" style="stop-color:var(--dscr-bot, oklch(0.24 0.06 270))"/></linearGradient></defs>` +
        `<rect x="1.5" y="4.5" width="49" height="39" rx="10" ${fill('card')} stroke="${night ? 'oklch(1 0 0 / 0.34)' : 'oklch(1 0 0 / 0.24)'}" stroke-width="0.9"/>` +
        bs.map((b) => {
          const isLow = f.values[b.i] === f.lowest;
          return `<rect ${at('o-rise', r2(0.1 + b.i * 0.05), `fill:${isLow ? 'var(--t-marigold)' : 'oklch(1 0 0 / 0.88)'}`)} x="${b.x}" y="${b.y}" width="2.8" height="${b.h}" rx="0.9"/>`;
        }).join('') +
        `<path ${at('o-draw', 0.3)} pathLength="1" d="M5 ${benchY}h16.5" stroke="var(--t-red)" stroke-width="1.15" stroke-dasharray="2.2 1.6"/>` +
        `<path d="${arc}" fill="none" stroke="oklch(1 0 0 / 0.18)" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path ${at('o-sweep', 0.2, `--f:${frac};stroke:var(${meets ? '--t-mint' : '--t-red'})`)} pathLength="1" d="${arc}" fill="none" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path ${at('o-pop', 0.52)} d="M${cx} ${r2(cy - R - 2)}v3.8" stroke="${PAPER}" stroke-width="1.5" stroke-linecap="round"/>` +
        `<text x="${cx}" y="27" text-anchor="middle" fill="${PAPER}" class="o-fig" style="font-size:10px">${t.fig.big}<tspan dx="0.2" style="font-size:6.8px">${t.fig.unit ?? ''}</tspan></text>`,
    };
  }

  if (kind === 'cma') {
    if (night) {
      // Night variant ("Read your business’s figures"): open two-page financial ledger with inflows + growth sparkline
      return {
        w: 47,
        svg:
          `<defs>${grad('page', PAPER, PAPER_WARM)}${grad('green', lit('var(--t-green)', 14), deep('var(--t-green)', 6))}</defs>` +
          `<rect x="2.5" y="6" width="42" height="36" rx="5.5" ${fill('page')} stroke="${EDGE}" stroke-width="0.9"/>` +
          `<line x1="23.5" y1="8.5" x2="23.5" y2="39.5" stroke="${EDGE}" stroke-width="1"/>` +
          // Left folio: 3 operating inflow bars
          `<rect ${at('o-draw-x', 0.1)} x="6" y="11" width="13" height="2.4" rx="1.2" fill="${INK}" opacity="0.8"/>` +
          `<rect ${at('o-rise', 0.18, 'fill:var(--t-sky)')} x="7" y="25" width="3.5" height="12" rx="1"/>` +
          `<rect ${at('o-rise', 0.24, 'fill:var(--t-indigo)')} x="12" y="20" width="3.5" height="17" rx="1"/>` +
          `<rect ${at('o-rise', 0.3)} x="17" y="16" width="3.5" height="21" rx="1" ${fill('green')}/>` +
          // Right folio: profitability curve & verified seal
          `<rect ${at('o-draw-x', 0.14)} x="26.5" y="11" width="14" height="2.4" rx="1.2" fill="${INK}" opacity="0.28"/>` +
          `<path ${at('o-sweep', 0.36, '--f:1')} pathLength="1" d="M26.5 34L31 28.5 35.5 30.5 41 21" fill="none" stroke="var(--t-green)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<circle ${at('o-pop', 0.56, 'fill:var(--t-marigold)')} cx="41" cy="21" r="2.1"/>` +
          `<rect ${at('o-draw-x', 0.44)} x="26.5" y="36.2" width="11" height="2.2" rx="1.1" fill="${INK}" opacity="0.35"/>`,
      };
    }
    const cf = f?.id === 'cma' ? f.bars : [
      { label: 'Sales', n: 100, text: '' },
      { label: 'Limit', n: 68, text: '', main: true },
      { label: 'Need', n: 54, text: '' },
    ];
    const main = Math.max(0, cf.findIndex((b) => b.main));
    const maxN = Math.max(...cf.map((b) => b.n), 1e-9);
    const barRows = cf.slice(0, 3).map((b, i) => ({
      i,
      main: !!b.main,
      w: r2(Math.max(8, (b.n / maxN) * 28)),
      y: r2(19.5 + i * 7.2),
    }));
    const targetRow = barRows[Math.min(main, barRows.length - 1)];
    const lx = r2(7.5 + targetRow.w - 2.5), ly = r2(targetRow.y + 2);
    return {
      w: 45,
      svg:
        `<defs>${grad('page', PAPER, PAPER_WARM)}${grad('bar', lit('var(--t-marigold)', 16), 'var(--t-marigold)', 1, 0)}</defs>` +
        `<g ${at('o-fan', 0.08, '--a:-9deg')}><rect x="5" y="4" width="15" height="21" rx="2.5" fill="oklch(0.96 0.012 85)" stroke="${EDGE}" stroke-width="0.7"/><text x="12.5" y="12.5" text-anchor="middle" fill="${INK}" class="o-fig" style="font-size:6.8px">I</text></g>` +
        `<g ${at('o-fan', 0.14, '--a:8deg')}><rect x="25" y="4" width="15" height="21" rx="2.5" fill="oklch(0.96 0.012 85)" stroke="${EDGE}" stroke-width="0.7"/><text x="32.5" y="12.5" text-anchor="middle" fill="${INK}" class="o-fig" style="font-size:6.8px">VI</text></g>` +
        `<rect x="3" y="8" width="38" height="35" rx="5" ${fill('page')} stroke="${EDGE}" stroke-width="0.8"/>` +
        `<rect ${at('o-draw-x', 0.18)} x="7.5" y="12.6" width="14" height="2.4" rx="1.2" fill="${INK}"/>` +
        `<rect ${at('o-draw-x', 0.22, 'fill:var(--t-red)')} x="24" y="12.6" width="12" height="2.4" rx="1.2" opacity="0.82"/>` +
        barRows.map((b) =>
          `<rect ${at('o-draw-x', r2(0.28 + b.i * 0.1))} x="7.5" y="${b.y}" width="${b.w}" height="4.4" rx="1.4" ${b.main ? `${fill('bar')} stroke="${INK}" stroke-width="0.75"` : `fill="${INK}" opacity="0.24"`}/>`,
        ).join('') +
        `<g ${at('o-slide', 0.56)}><circle cx="${lx}" cy="${ly}" r="7.2" fill="oklch(1 0 0 / 0.28)" stroke="${INK}" stroke-width="2.3"/>` +
        `<path d="M${r2(lx + 5.2)} ${r2(ly + 5.2)}l5 5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`,
    };
  }

  if (kind === 'eligibility') {
    // Bright warm home (never dark in either theme) + stepped affordability bars + marigold ₹ coin
    return {
      w: 52,
      svg:
        `<defs>${grad('wall', PAPER, lit('var(--t-sky)', 58), 0.3, 1)}${grad('door', lit('var(--t-marigold)', 28), 'var(--t-marigold)')}</defs>` +
        `<rect ${at('o-rise', 0.08, 'fill:var(--t-sky)')} x="34" y="25" width="4" height="19" rx="1.2" opacity="0.92"/>` +
        `<rect ${at('o-rise', 0.15, `fill:${lit('var(--t-indigo)', 34)}`)} x="39.5" y="17" width="4" height="27" rx="1.2" opacity="0.95"/>` +
        `<rect ${at('o-rise', 0.22, 'fill:var(--t-green)')} x="45" y="10" width="4" height="34" rx="1.2"/>` +
        `<path ${at('o-rise', 0.1)} d="M4.5 21v19.8a3.2 3.2 0 0 0 3.2 3.2H29.5a3.2 3.2 0 0 0 3.2-3.2V21L18.5 8.8z" ${fill('wall')} stroke="${EDGE}" stroke-width="0.7"/>` +
        `<rect ${at('o-pop', 0.4, 'fill:var(--t-sky)')} x="8.7" y="24" width="4.8" height="4.8" rx="1.1" opacity="0.88"/>` +
        `<rect ${at('o-pop', 0.46, 'fill:var(--t-sky)')} x="23.5" y="24" width="4.8" height="4.8" rx="1.1" opacity="0.88"/>` +
        `<path ${at('o-rise', 0.32)} d="M14.9 44V33a2 2 0 0 1 2-2h3.4a2 2 0 0 1 2 2v11z" ${fill('door')}/>` +
        `<path ${at('o-drop o-roof', 0.2)} d="M1.5 23L18.5 6.8 35.5 23" fill="none" stroke="var(--t-sky)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<g ${at('o-pop', 0.6)}><circle cx="42" cy="36.5" r="8.4" fill="${PAPER}"/><circle cx="42" cy="36.5" r="7" fill="var(--t-marigold)"/>` +
        `<text x="42" y="40.2" text-anchor="middle" fill="${INK}" class="o-fig" style="font-size:10.4px">₹</text></g>`,
    };
  }

  if (kind === 'renovation') {
    // Upgrading your home: blueprint wall transforming into mint & sky with angled paint roller + brush stroke
    return {
      w: 48,
      svg:
        `<defs>${grad('page', PAPER, PAPER_WARM)}${grad('wall', lit('var(--t-green)', 26), 'var(--t-green)')}</defs>` +
        `<rect x="2" y="5" width="42" height="38" rx="6.5" ${fill('page')} stroke="${EDGE}" stroke-width="0.8"/>` +
        // Blueprint wall grid pre-renovation
        `<path d="M7 18h20v19H7z" fill="none" stroke="${EDGE}" stroke-width="1" stroke-dasharray="2 1.5"/>` +
        // Fresh upgraded interior blocks rising cleanly
        `<rect ${at('o-rise', 0.14)} x="7" y="21" width="13.5" height="17.5" rx="2" ${fill('wall')}/>` +
        `<rect ${at('o-rise', 0.24, 'fill:var(--t-sky)')} x="22" y="16" width="12.5" height="22.5" rx="2" opacity="0.88"/>` +
        // Warm lit window frame
        `<rect ${at('o-pop', 0.36)} x="10.2" y="24.5" width="7" height="6.5" rx="1.2" fill="${PAPER}" stroke="${INK}" stroke-width="0.8"/>` +
        `<rect ${at('o-pop', 0.42)} x="25.2" y="20" width="6" height="9" rx="1.1" fill="${PAPER}"/>` +
        // Sweeping accent stripe + angled paint roller
        `<path ${at('o-sweep', 0.34, '--f:1')} pathLength="1" d="M8 12.5H37" fill="none" stroke="var(--t-marigold)" stroke-width="4" stroke-linecap="round"/>` +
        `<g ${at('o-slide', 0.48)}>
          <rect x="33.5" y="7.5" width="9" height="4.8" rx="1.5" style="fill:var(--t-red)" stroke="${INK}" stroke-width="0.7"/>
          <path d="M38 12.3v4.5l-2.5 2v6.5" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
        </g>`,
    };
  }

  if (kind === 'newhome') {
    // Building a new home: light stone plinth -> cream first floor -> sky upper storey -> terracotta gable roof -> cost phase bars
    return {
      w: 50,
      svg:
        `<defs>${grad('floor1', PAPER, PAPER_WARM)}${grad('floor2', lit('var(--t-sky)', 38), lit('var(--t-sky)', 14))}${grad('roof', lit('var(--t-red)', 22), 'var(--t-red)')}</defs>` +
        // Construction stage breakdown bars beside house
        `<rect ${at('o-rise', 0.42, 'fill:var(--t-sky)')} x="36.5" y="29" width="4" height="14" rx="1.2"/>` +
        `<rect ${at('o-rise', 0.48, 'fill:var(--t-green)')} x="41.8" y="21" width="4" height="22" rx="1.2"/>` +
        // Ground foundation plinth (light warm stone-sky, never dark)
        `<rect ${at('o-draw-x', 0.06, `fill:${lit('var(--t-sky)', 20)}`)} x="3" y="40.5" width="30" height="3.8" rx="1.6"/>` +
        // Ground storey walls + warm marigold front door
        `<rect ${at('o-rise', 0.14)} x="5.5" y="29" width="25" height="11.5" rx="1.2" ${fill('floor1')} stroke="${EDGE}" stroke-width="0.8"/>` +
        `<path ${at('o-rise', 0.22, 'fill:var(--t-marigold)')} d="M15 40.5v-7.2a1.6 1.6 0 0 1 1.6-1.6h2.8a1.6 1.6 0 0 1 1.6 1.6v7.2z"/>` +
        // Second storey rising cleanly
        `<rect ${at('o-rise', 0.26)} x="6.5" y="18.5" width="23" height="11" rx="1.2" ${fill('floor2')} stroke="${EDGE}" stroke-width="0.7"/>` +
        `<rect ${at('o-pop', 0.36)} x="10" y="21.5" width="5" height="5" rx="1" fill="${PAPER}"/>` +
        `<rect ${at('o-pop', 0.42)} x="21" y="21.5" width="5" height="5" rx="1" fill="${PAPER}"/>` +
        // Terracotta red pitched roof dropping onto eaves
        `<path ${at('o-drop o-roof', 0.34)} d="M2.5 20L18 6.5 33.5 20z" ${fill('roof')} stroke="oklch(1 0 0 / 0.4)" stroke-width="0.8" stroke-linejoin="round"/>`,
    };
  }

  if (kind === 'schedule' && f?.id === 'schedule') {
    const n = f.years.length;
    const width = r2(Math.min(4.2, (34 - (n - 1) * 1.3) / n));
    const totals = f.years.map((_, i) => f.principal[i] + f.interest[i]);
    const all = bars(totals, r2(23.5 - (n * width + (n - 1) * 1.3) / 2), 38.5, width, 1.3, 22);
    return {
      w: 47,
      svg:
        `<defs>${grad('card', lit('var(--t-amber)', 24), 'var(--t-amber)', 0.3, 1)}</defs>` +
        `<rect x="1" y="4.5" width="45" height="39" rx="10" ${fill('card')} stroke="${EDGE}" stroke-width="0.8"/>` +
        all.map((b) => {
          const p = r2(b.h * (f.principal[b.i] / (totals[b.i] || 1)));
          return `<g ${at('o-rise', r2(0.12 + b.i * 0.05))}><rect x="${b.x}" y="${b.y}" width="${width}" height="${b.h}" rx="1.1" fill="${PAPER}"/>` +
            `<rect x="${b.x}" y="${r2(38.5 - p)}" width="${width}" height="${p}" rx="1.1" fill="${INK}"/></g>`;
        }).join('') +
        `<path ${at('o-sweep', 0.38, '--f:1')} pathLength="1" d="M6.5 13.5Q23.5 16 40.5 34.5" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1 2"/>`,
    };
  }

  return { w: 46, svg: `<rect x="2" y="4" width="42" height="40" rx="10" style="fill:var(--t-red)"/>` };
}
