/**
 * The seven tiles on home (HOME1, docs/rows/HOME1.md; Rahul's demo, Turn 7a): each tool's name, its link's words
 * (UX-43.17: the write-up of what it asks and gives is gone), its look, and one big figure: an answer from the tool's own fictional sample, worked by the engine (CLAUDE.md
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
import { card, type Card, type TileId } from '../tool-cards';
import { SAMPLE_CMA_CASE, SAMPLE_DSCR_CASE, SAMPLE_ELIGIBILITY_CASE, SAMPLE_ESTIMATE_CASE, SAMPLE_REPORT_CASE, SAMPLE_SCHEDULE_CASE } from './samples';

export type { TileId, Look } from '../tool-cards';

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

export interface Tile extends Card {
  /** The words of the one link that opens the tool. */
  go: string;
  /** What the tool works out, in one plain line under its name (HOME9): the term explained at first use, never sold. */
  does: string;
  fig: Figure; film: FilmData;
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

/** The seven tiles, the report first and two wide (Rahul, UX-4.5), each worked from its sample. */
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

  const eligFig = amount(way.largest, 'Maximum home loan on two incomes');
  const schedFig = /^(₹[\d,]+)$/.exec(s.hero.figure);
  if (!schedFig) return fail('schedule');

  return [
    { ...card('report'),
      go: 'Open the project report',
      does: 'A project’s cost, its means of finance and the loan’s repayment',
      fig: { big: irr.value, unit: irr.unit, label: 'Return on the project (IRR)', full: `${irr.value} ${irr.unit}` },
      film: { id: 'report', cost: cost.value, loan: row('Term loan'), own: row('Promoters'), years: ry, values: (rd.n as number[]).slice(0, ry.length), level: LEVEL } },
    { ...card('dscr'),
      go: 'Open the DSCR statement',
      does: 'How many times each year’s cash covers its loan instalments',
      fig: { big: d.lowest, unit: '×', label: `Lowest DSCR, in ${d.lowestYear}`, full: `${d.lowest} in ${d.lowestYear}` },
      film: { id: 'dscr', years: d.statement.years, values: dn, part: d.statement.years.map((_, i) => i === 0 || i === dn.length - 1), level: LEVEL, lowest } },
    { ...card('cma'),
      go: 'Open CMA data',
      does: 'Forms I to VI, which a bank asks for to set a working-capital limit',
      fig: amount(cl.n, `Working-capital limit for ${cl.label.slice(-7)}`),
      film: { id: 'cma', bars: c.limits.map((l) => ({ label: l.key === 'limit' ? 'The limit, turnover method' : l.key === 'today' ? 'The limit today' : 'Bank borrowing planned', n: l.n, text: l.text, ...(l.main ? { main: true } : {}) })) } },
    { ...card('estimate'),
      go: 'Open the estimate',
      does: 'What building or renovating a home will cost, part by part',
      fig: { ...amount(Number(e.total.replace(/[^\d]/g, '')), `${work(e.title)} of ${e.area.replace(/ \(.*\)$/, '')}, ${e.level.toLowerCase()} level`, 1), full: `₹${e.total}` },
      film: { id: 'estimate', parts: e.bar.filter((b) => b.n > 0.5).map((b) => ({ name: b.name, n: b.n, text: `₹${b.amount}` })), total: `₹${e.total}` } },
    { ...card('projections'),
      go: 'Open projections',
      does: 'Profit and loss and balance sheet for the next three years',
      fig: amount(p.view.limit.n, `Working-capital limit for ${p.view.limit.fy}, from last year’s books`, 1),
      film: { id: 'projections', years: py.map((y) => y.fy), sales: py.map((y) => y.books.sales), past: 1 } },
    { ...card('eligibility'),
      go: 'Open loan eligibility',
      does: 'How much you can borrow on your income',
      fig: eligFig,
      film: { id: 'eligibility', incomes: g.lines.map((l) => ({ label: l.kind === 'business' ? 'Business' : l.kind === 'profession' ? 'Fees' : l.label, text: `${lakhCrore(l.amount)} per ${l.period}` })),
        tiers: way.tiers.map((t) => ({ from: t.from, to: t.to, room: t.room, text: `${rs(t.room)} per month` })), largest: rs(way.largest) } },
    { ...card('schedule'),
      go: 'Open the schedule',
      does: 'Your EMI, and how much of each goes to interest and principal',
      fig: { big: schedFig[1], label: `EMI ${s.hero.per.replace(/^per \w+ /, '')}, after a ${SAMPLE_SCHEDULE_CASE.holiday}-month moratorium`, full: `${s.hero.figure} ${s.hero.per}` },
      film: { id: 'schedule', years: s.view.years.map((y) => y.fy), interest: s.view.years.map((y) => y.n.interest), principal: s.view.years.map((y) => y.n.principal) } },
  ];
}
