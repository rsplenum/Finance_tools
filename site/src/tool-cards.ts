/**
 * The seven tools as every page names them (HOME1; Rahul's review 1, UX-4.4 and UX-4.5): their order (the report first),
 * name, a short name for the top bar, page, question and colours. One home: home's tiles (home/tiles.ts, which adds each
 * tile's engine figure), the night band's buttons, the tools menu in the top bar (Base.astro) all read it, so a tool's
 * place and colour are the same wherever it shows. Light on purpose: no engine here, so every page can carry it.
 */
export type TileId = 'report' | 'dscr' | 'cma' | 'estimate' | 'projections' | 'eligibility' | 'schedule';

/** A tile's colours (7a's `look`), named from the tokens in global.css (`--t-…`), so the dark theme can turn them. */
export interface Look { bg: string; fg: string; fig: string; ring?: boolean }

/** `tile`: the ground of the tool's small app-style tile in the headline (UX-6.4): its look's own colour, deepened where the
 *  look is pale (paper, mist, butter), so the white mark on it reads. */
/** `search`: the tool named in the words people type into a search (SEO7, from the keyword data in `docs/seo/`), the small line over its heading. */
export interface Card { id: TileId; name: string; short: string; href: string; q: string; search: string; look: Look; tile: string }

export const CARDS: Card[] = [
  { id: 'report', name: 'Project report', short: 'Project report', href: '/project-report/', q: 'Will your project pay for itself?', search: 'Project report for a bank loan', look: { bg: 'green', fg: 'white', fig: 'mint' }, tile: 'green' },
  { id: 'dscr', name: 'DSCR statement', short: 'DSCR', href: '/dscr/', q: 'Can your business repay this loan?', search: 'DSCR calculator', look: { bg: 'ink', fg: 'paper', fig: 'marigold' }, tile: 'ink' },
  { id: 'cma', name: 'CMA data', short: 'CMA data', href: '/cma/', q: 'Your bank has asked for CMA data', search: 'CMA data format for a bank loan', look: { bg: 'paper', fg: 'ink', fig: 'red', ring: true }, tile: 'red' },
  { id: 'estimate', name: 'Construction estimate', short: 'Estimate', href: '/estimate/', q: 'What should your building work cost?', search: 'House construction cost calculator', look: { bg: 'red', fg: 'white', fig: 'white' }, tile: 'red' },
  { id: 'projections', name: 'Projections', short: 'Projections', href: '/projections/', q: 'How will your next three years look?', search: 'Projected balance sheet for a bank loan', look: { bg: 'mist', fg: 'ink', fig: 'link' }, tile: 'sky' },
  { id: 'eligibility', name: 'Loan eligibility', short: 'Eligibility', href: '/eligibility/', q: 'How much can I borrow?', search: 'Loan eligibility calculator', look: { bg: 'indigo', fg: 'white', fig: 'marigold' }, tile: 'indigo' },
  { id: 'schedule', name: 'Repayment schedule', short: 'Schedule', href: '/repayment-schedule/', q: 'What will each EMI be?', search: 'EMI calculator and repayment schedule', look: { bg: 'butter', fg: 'ink', fig: 'red' }, tile: 'amber' },
];

export const card = (id: TileId): Card => CARDS.find((c) => c.id === id)!;

/** A tile's colours as style variables, for a tile, a button or a chip. */
export const lookVars = (l: Look) => `--bg:var(--t-${l.bg});--fg:var(--t-${l.fg});--fig:var(--t-${l.fig});${l.ring ? '--ring:inset 0 0 0 2px var(--t-ring);' : ''}`;
