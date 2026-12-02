/**
 * The seven tiles on home (HOME1, docs/rows/HOME1.md; Rahul's demo, Turn 7a): each tool's name, its question, what it asks
 * and gives, its look, and one big figure: an answer from the tool's own fictional sample, worked by the engine (CLAUDE.md
 * 12), never a count. Each tile's small film draws the same sample's own figures (home/tile-films.ts). The figures run
 * at build time; tests/home-tiles.test.ts holds each against a second computation by hand.
 */
import { lakhCrore, rs } from '../../../engine/util';
import RATIOS from '../../../engine/data/ratios.json';
import { HEADS, type HeadId } from '../../../engine/cma';
import { checkedEligibility } from '../../../engine/eligibility-check';
import { preview as dscrPreview } from '../dscr/model';
import { preview as reportPreview } from '../report/model';
import { planPreview } from '../estimate/plan-model';
import { preview as cmaPreview } from '../cma/model';
import { emptyState, preview as projPreview, type ProjState } from '../projections/model';
import { answerOf } from '../schedule/model';
import { SAMPLE_CMA_CASE, SAMPLE_DSCR_CASE, SAMPLE_ELIGIBILITY_CASE, SAMPLE_ESTIMATE_CASE, SAMPLE_REPORT_CASE, SAMPLE_SCHEDULE_CASE } from './samples';

export type TileId = 'dscr' | 'report' | 'cma' | 'estimate' | 'projections' | 'eligibility' | 'schedule';

/** A tile's colours (7a's `look`), named from the site's tokens so the dark theme can turn them (global.css `--tile-…`). */
export interface Look { bg: string; fg: string; fig: string; ring?: boolean }
/** The big figure: `about` when it is rounded (engine/util.ts lakhCrore), the figure, its unit, and what it is. */
export interface Figure { about?: boolean; big: string; unit?: string; label: string; full: string }

/** What each film draws, all of it from the sample through the engine. */
export type FilmData =
  | { id: 'dscr'; years: string[]; values: number[]; part: boolean[]; level: number; lowest: number }
  | { id: 'report'; cost: string; loan: { n: number; text: string }; own: { n: number; text: string }; years: string[]; values: number[]; level: number }
  | { id: 'cma'; bars: { label: string; n: number; text: string; main?: boolean }[] }
  | { id: 'estimate'; parts: { name: string; n: number; text: string }[]; total: string }
  | { id: 'projections'; years: string[]; sales: number[]; past: number }
  | { id: 'eligibility'; incomes: { label: string; text: string }[]; tiers: { from: number; to: number; room: number; text: string }[]; largest: string }
  | { id: 'schedule'; years: string[]; interest: number[]; principal: number[] };

export interface Tile {
  id: TileId; name: string; href: string; q: string; what: string; asks: string; gives: string; forWhom: string; go: string;
  look: Look; fig: Figure; film: FilmData;
  /** The phrase a pill in the headline shows, short (₹1.41 Cr), when the headline carries one for this tool. */
  pill?: string;
}

/** The DSCR benchmark for the lowest year, from the dated data file (engine/data/ratios.json). */
const LEVEL = (RATIOS as { ratios: { id: string; fresh: number }[] }).ratios.find((r) => r.id === 'dscrLowest')!.fresh;

/** "about ₹1.41 crore" as the tile shows it: "about", "₹1.41", "crore". */
function amount(n: number, label: string, places = 2): Figure {
  const t = lakhCrore(n, { places }), m = /^(about )?(-?₹[\d.,]+)(?: (lakh|crore))?$/.exec(t);
  if (!m) throw new Error(`The tile cannot split ${t}.`);
  return { ...(m[1] ? { about: true } : {}), big: m[2], ...(m[3] ? { unit: m[3] } : {}), label, full: rs(n) };
}

/** Case P of the projections (tests/proj-cases.ts, worked by hand in tests/projections.test.ts): last year's books of a
 *  proprietor's business, audited, this year's sales ₹2.16 crore, 10% a year after. */
export const SAMPLE_PROJ_LAST: Record<HeadId, number> = {
  sales: 20000000, otherIncome: 50000, materials: 13000000, otherDirect: 2000000, employees: 1400000, sga: 1000000,
  depreciation: 600000, wcInterest: 350000, tlInterest: 240000, tax: 365000, drawings: 766500,
  capital: 1500000, reserves: 1000000, promoterLoans: 500000, termLoans: 2400000, tlDue12: 400000, bankWc: 3500000,
  creditors: 2200000, otherCl: 400000, netBlock: 3400000, nonCurrent: 100000, stock: 3400000, debtors: 3600000, cash: 200000, otherCa: 800000,
};
export const SAMPLE_PROJ_STATE: ProjState = (() => {
  const b = emptyState(2026);
  const last = Object.fromEntries(HEADS.map((h) => [h.id, String(SAMPLE_PROJ_LAST[h.id])])) as Record<HeadId, string>;
  return { ...b, audited: 'yes', borrower: 'proprietor', books: { ...b.books, last }, estSales: '2.16 Cr', growth: '10' };
})();

/** "Estimate of cost of renovation" as "Renovation". */
const work = (title: string) => { const w = title.replace(/^Estimate of (the )?cost of /i, ''); return w[0].toUpperCase() + w.slice(1); };
const fail = (id: string): never => { throw new Error(`The ${id} sample gives no answer for its tile.`); };

/** The seven tiles, in 7a's order, each worked from its sample. */
export function tiles(): Tile[] {
  // The DSCR: the sample's weakest year.
  const d = dscrPreview(SAMPLE_DSCR_CASE), dl = d.statement?.lines.find((l) => l.label.startsWith('DSCR'));
  if (!d.lowest || !d.lowestYear || !d.statement || !dl?.n) return fail('DSCR');
  const dn = dl.n.map((x) => x ?? 0), lowest = Math.min(...dn);

  // The project report: the project's return, and how it is paid for and repaid.
  const r = reportPreview(SAMPLE_REPORT_CASE), irr = r.worthTiles?.tiles.find((t) => t.id === 'irr');
  const fin = r.view?.tables.find((t) => t.id === 'finance'), rd = r.view?.tables.find((t) => t.id === 'dscr')?.rows.find((x) => x.label.startsWith('DSCR'));
  const cost = r.view?.key.find((k) => k.label === 'Cost of the project');
  if (!irr || !fin || !rd?.n || !cost || !r.view) return fail('project report');
  const row = (p: string) => { const x = fin.rows.find((y) => y.label.startsWith(p))!; return { n: x.n![0] as number, text: `₹${x.values[0]}` }; };
  const ry = r.view.years;

  // The estimate: the total, and the work that makes it.
  const e = planPreview(SAMPLE_ESTIMATE_CASE).view;
  if (!e) return fail('estimate');

  // CMA data: the limit by the turnover method, against today's and the planned borrowing.
  const c = cmaPreview(SAMPLE_CMA_CASE).view, cl = c?.limits.find((l) => l.main);
  if (!c || !cl) return fail('CMA');

  // Projections: case P's limit for its first projected year.
  const p = projPreview(SAMPLE_PROJ_STATE);
  if (!p.view || !p.p) return fail('projections');
  const py = p.p.years;

  // The eligibility: the largest loan, in tiers as the incomes run out.
  const g = checkedEligibility(SAMPLE_ELIGIBILITY_CASE), way = g.main ? g.ways[g.main] : undefined;
  if (!way || !('tiers' in way) || !way.tiers) return fail('eligibility');

  // The schedule: the EMI after the holiday, and each year's interest and principal.
  const s = answerOf(SAMPLE_SCHEDULE_CASE);
  if ('needs' in s || !s.view) return fail('schedule');

  const big = (f: Figure) => `${f.big}${f.unit ? ` ${f.unit === 'crore' ? 'Cr' : 'L'}` : ''}`;
  const eligFig = amount(way.largest, 'The largest home loan two incomes carry, in the sample');
  const schedFig = /^(₹[\d,]+)$/.exec(s.hero.figure);
  if (!schedFig) return fail('schedule');

  return [
    { id: 'dscr', name: 'DSCR statement', href: '/dscr/', q: 'Can my business repay this loan?',
      what: 'How many times a business’s yearly earnings cover its loan repayments.',
      asks: 'Each year’s profit, depreciation and interest, and the loan’s amount, rate and term.',
      gives: 'Each year’s cover, the weakest year and the largest loan that passes, as PDF, Excel or Word.',
      forWhom: 'For a shop owner, a firm or its CA, before the bank sees it.', go: 'Open the DSCR statement',
      look: { bg: 'ink', fg: 'paper', fig: 'marigold' },
      fig: { big: d.lowest, unit: '×', label: `The weakest year’s cover, ${d.lowestYear}, in the sample`, full: `${d.lowest} in ${d.lowestYear}` },
      film: { id: 'dscr', years: d.statement.years, values: dn, part: d.statement.years.map((_, i) => i === 0 || i === dn.length - 1), level: LEVEL, lowest },
      pill: `${d.lowest}×` },
    { id: 'report', name: 'Project report', href: '/project-report/', q: 'Will my project pay for itself?',
      what: 'The report a lender reads before a term loan: what the project costs, how it is paid for, whether it can repay.',
      asks: 'What the project costs, how you will fund it, the sales and costs you expect, and the loan’s terms.',
      gives: 'Projected profit and loss, balance sheet and cash flow, every figure worked out twice, as PDF, Excel or Word.',
      forWhom: 'For a business starting or growing a unit, and the CA who prepares its papers.', go: 'Open the project report',
      look: { bg: 'marigold', fg: 'ink', fig: 'ink' },
      fig: { big: irr.value, unit: irr.unit, label: 'The project’s return in the sample, its cost paid back and more', full: `${irr.value} ${irr.unit}` },
      film: { id: 'report', cost: cost.value, loan: row('Term loan'), own: row('Promoters'), years: ry, values: (rd.n as number[]).slice(0, ry.length), level: LEVEL } },
    { id: 'cma', name: 'CMA data', href: '/cma/', q: 'My bank has asked for CMA data',
      what: 'The forms a bank uses to set a working-capital limit, such as cash credit, from a business’s figures.',
      asks: 'Five years of balance-sheet and profit-and-loss figures, and the limit you are asking for.',
      gives: 'Forms I to VI, the ratios and the turnover-method limit, from five years’ figures.',
      forWhom: 'For a business asking for cash credit or renewing it, and its CA.', go: 'Open CMA data',
      look: { bg: 'paper', fg: 'ink', fig: 'red', ring: true },
      fig: amount(cl.n, `The cash-credit limit by the turnover method, ${cl.label.slice(-7)}, in the sample`),
      film: { id: 'cma', bars: c.limits.map((l) => ({ label: l.key === 'limit' ? 'The limit, turnover method' : l.key === 'today' ? 'The limit today' : 'Bank borrowing planned', n: l.n, text: l.text, ...(l.main ? { main: true } : {}) })) } },
    { id: 'estimate', name: 'Construction estimate', href: '/estimate/', q: 'What should my building work cost?',
      what: 'What your building, renovation or interior work should cost, before you collect contractors’ quotes.',
      asks: 'Your city, the rooms and their sizes, and the quality level you want.',
      gives: 'Room by room at five quality levels, a check of each quote against reported prices, and a bill of quantities.',
      forWhom: 'For a family building, renovating or doing up interiors, before the contractors’ quotes.', go: 'Open the estimate',
      look: { bg: 'red', fg: 'white', fig: 'white' },
      fig: { ...amount(Number(e.total.replace(/[^\d]/g, '')), `${work(e.title)} of ${e.area.replace(/ \(.*\)$/, '')}, ${e.level.toLowerCase()} level, in the sample`, 1), full: `₹${e.total}` },
      film: { id: 'estimate', parts: e.bar.filter((b) => b.n > 0.5).map((b) => ({ name: b.name, n: b.n, text: `₹${b.amount}` })), total: `₹${e.total}` } },
    { id: 'projections', name: 'Projections', href: '/projections/', q: 'How will my next three years look?',
      what: 'A business’s next three years in figures, from last year’s books and one growth rate, for a cash-credit renewal.',
      asks: 'Last year’s books and one growth rate.',
      gives: 'This year’s estimate and three projected years, every ratio against its benchmark, and the turnover-method limit, as PDF, Excel or Word.',
      forWhom: 'For a business renewing its cash credit, and its CA.', go: 'Open projections',
      look: { bg: 'mist', fg: 'ink', fig: 'link' },
      fig: amount(p.view.limit.n, `The cash-credit limit for ${p.view.limit.fy}, in the sample`, 1),
      film: { id: 'projections', years: py.map((y) => y.fy), sales: py.map((y) => y.books.sales), past: 1 } },
    { id: 'eligibility', name: 'Loan eligibility', href: '/eligibility/', q: 'How much can I borrow?',
      what: 'The largest loan your income carries, from every kind of income.',
      asks: 'Each applicant’s income by kind, the EMIs they already pay, and the loan’s rate and term.',
      gives: 'Every income counted as a lender counts it, for up to four applicants, and the largest loan four ways, as PDF, Excel or Word.',
      forWhom: 'For anyone about to ask for a loan, alone or with up to three co-applicants: salary, business, rent, pension or farm income.', go: 'Open loan eligibility',
      look: { bg: 'indigo', fg: 'white', fig: 'marigold' },
      fig: eligFig,
      film: { id: 'eligibility', incomes: g.lines.map((l) => ({ label: l.kind === 'business' ? 'Business' : l.kind === 'profession' ? 'Fees' : l.label, text: `${lakhCrore(l.amount)} a ${l.period}` })),
        tiers: way.tiers.map((t) => ({ from: t.from, to: t.to, room: t.room, text: `${rs(t.room)} a month` })), largest: rs(way.largest) },
      pill: big(eligFig) },
    { id: 'schedule', name: 'Repayment schedule', href: '/repayment-schedule/', q: 'What will each EMI be?',
      what: 'Every instalment, its interest and principal, for any way of repaying: equal, stepped, balloon and more.',
      asks: 'The amount, rate and term, how you want to repay, and any holiday, prepayment or rate change.',
      gives: 'Month by month, with a holiday, prepayments and rate changes, as PDF, Excel or Word.',
      forWhom: 'For a borrower weighing ways to repay, and the CA who plans them.', go: 'Open the schedule',
      look: { bg: 'butter', fg: 'ink', fig: 'red' },
      fig: { big: schedFig[1], label: `The EMI ${s.hero.per}, after a ${SAMPLE_SCHEDULE_CASE.holiday}-month holiday, in the sample`, full: `${s.hero.figure} ${s.hero.per}` },
      film: { id: 'schedule', years: s.view.years.map((y) => y.fy), interest: s.view.years.map((y) => y.n.interest), principal: s.view.years.map((y) => y.n.principal) } },
  ];
}
