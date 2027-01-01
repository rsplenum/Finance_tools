/**
 * Every paper the site issues, written out as its three files (PDF, Word, Excel), for `npm run check-papers`
 * (scripts/check-papers.mjs), which runs this once on the base and once on the working tree and compares the bytes.
 * Skipped unless PAPERS_OUT names a folder, so `npm test` passes by.
 *
 * Three groups, and the count of each stands in `papers.json` beside the files:
 *   bank     the papers a bank receives: tests/papers.ts, and both lists of tests/report-cases.ts (its named reports and
 *            its loan applications). A check that read only the first list saw 53 and passed by the rest.
 *   schedule the repayment schedule in each of its other shapes, which no list above holds.
 *   served   the sample papers the site itself hands out as files.
 * PAPERS_PART="0/2" writes every second paper from the first, so two runs share the work.
 * A case that throws stops the run: a paper left out must never read as a paper unchanged.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Doc } from '../../site/src/doc/doc';
import { pdfOf } from '../../site/src/doc/pdf';
import { docxOf } from '../../site/src/doc/docx';
import { xlsxOf } from '../../site/src/doc/xlsx';
import { answerOf, blank, type Facts } from '../../site/src/schedule/model';
import { scheduleDoc } from '../../site/src/schedule/document';
import { dscrExcel } from '../../site/src/guide/dscr-excel';
import { reportExcel } from '../../site/src/guide/report-excel';
import { cmaExcel } from '../../site/src/guide/cma-excel';
import { cmaSample } from '../../site/src/guide/samples';
import { papers } from '../papers';
import { APPLICATIONS, REPORT_CASES } from '../report-cases';

const OUT = process.env.PAPERS_OUT ?? '', [PART, OF] = (process.env.PAPERS_PART ?? '0/1').split('/').map(Number);
const TODAY = '2026-12-14', DAY = new Date(`${TODAY}T10:00:00`);
type Group = 'bank' | 'schedule' | 'served';
const slug = (s: string) => s.replace(/₹/g, 'rs ').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

const LOAN: Facts = { ...blank(), amount: '25 L', rate: '10.5', tenure: '84', holiday: '0', every: '1', kind: 'emi' };
const SHAPES: Record<string, Partial<Facts>> = {
  'equal principal, moratorium interest added': { kind: 'equal-principal', holiday: '6', holidayInterest: 'added' },
  'quarterly, interest every month': { every: '3', interestMonthly: true },
  'rising instalments': { kind: 'step', step: '5' },
  balloon: { kind: 'balloon', balloon: '5 L' },
  'yearly shares': { kind: 'staggered', shares: '10, 10, 15, 15, 15, 15, 20' },
  'tiers with a surplus': { amount: '20 L', rate: '9', tenure: '120', kind: 'tiered', tierSet: 'first', tiers: [{ count: '36', amount: '15000', surplus: '18000' }, { count: '36', amount: '', surplus: '25000' }, { count: '48', amount: '', surplus: '32000' }] },
  'as agreed': { kind: 'negotiated', runs: [{ count: '40', amount: '25000' }, { count: '44', amount: '' }] },
  'a prepayment, a rate change, exact paise': { prepay: [{ at: '12', amount: '2 L', then: 'smaller' }], rates: [{ at: '24', rate: '11.5' }], exact: true, start: '2027-01' },
};
/** The schedules built from monthly cash (ledger UX-124). Not asked of a base that is older than them: there they are simply new. */
const row = (what: string, x: Record<string, unknown>) => ({ what, amount: '', for: '', from: '', rise: '', left: '', months: [], ...x });
const TWO_RUNS = [row('income', { amount: '5 L', for: '120' }), row('income', { amount: '4.13 L', for: '180' })];
const TWO_PHASES = { kind: 'cash', amount: '6.5 Cr', rate: '7.85', tenure: '360', holiday: '60', holidayInterest: 'paid', cash: TWO_RUNS };
const CASH_SHAPES: Record<string, unknown> = {
  'cash in two phases, part unpaid': { ...TWO_PHASES, take: 'even' },
  'cash in two phases, repaid': { ...TWO_PHASES, take: 'even', rate: '7' },
  'the maximum loan from cash': { ...TWO_PHASES, amount: '', find: 'most' },
  'the maximum loan, sources opening later': { kind: 'cash', amount: '', find: 'most', rate: '9', tenure: '120', cash: [row('income', { amount: '30000' }), row('freed', { amount: '40000', left: '18' }), row('rent', { amount: '60000', from: '37' })] },
  'principal the borrower sets': { ...TWO_PHASES, take: 'own', runs: [{ count: '300', amount: '1 L' }] },
  'seasonal cash, a one-time sum, rent that rises': { kind: 'cash', amount: '50 L', rate: '9', tenure: '60', take: 'share', start: '2027-04', cash: [row('season', { amount: '6 L', months: [4, 10, 11] }), row('once', { amount: '5 L', from: '24' }), row('rent', { amount: '40000', rise: '5', from: '13' })] },
};
if ('cash' in blank()) Object.assign(SHAPES, CASH_SHAPES);
const shaped = (name: string): Doc => {
  const a = answerOf({ ...LOAN, ...SHAPES[name] });
  if ('needs' in a) throw new Error(`the schedule "${name}" still needs ${a.needs.join(', ')}`);
  return scheduleDoc(a, TODAY)!;
};

const all = async (): Promise<[Group, string, Doc][]> => [
  ...papers().map(([n, d]) => ['bank', n, d] as [Group, string, Doc]),
  ...Object.entries({ ...REPORT_CASES }).map(([n, f]) => ['bank', n, f()] as [Group, string, Doc]),
  ...Object.entries(APPLICATIONS).map(([n, f]) => ['bank', `application ${n}`, f()] as [Group, string, Doc]),
  ...Object.keys(SHAPES).map((n) => ['schedule', `schedule ${n}`, shaped(n)] as [Group, string, Doc]),
  ['served', 'served dscr excel', dscrExcel().doc],
  ['served', 'served report excel', reportExcel(DAY).doc],
  ['served', 'served cma excel', cmaExcel().doc],
  ['served', 'served cma sample', (await cmaSample(DAY)).doc],
];

describe.skipIf(!OUT)('every paper, issued', () => {
  // A paper that reads today's date for itself must read the same one on both sides.
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: DAY }); });
  afterAll(() => { vi.useRealTimers(); });
  it('writes the PDF, the Word copy and the Excel copy of each', async () => {
    const list = await all(), index: { group: Group; name: string; dir: string }[] = [];
    for (const [i, [group, name, doc]] of list.entries()) {
      const dir = slug(name);
      index.push({ group, name, dir });
      if (i % OF !== PART) continue;
      mkdirSync(join(OUT, dir), { recursive: true });
      writeFileSync(join(OUT, dir, 'paper.pdf'), pdfOf(doc, DAY));
      writeFileSync(join(OUT, dir, 'paper.docx'), docxOf(doc, DAY));
      writeFileSync(join(OUT, dir, 'paper.xlsx'), xlsxOf(doc, DAY));
    }
    expect(new Set(index.map((x) => x.dir)).size, 'two papers share a folder').toBe(index.length);
    writeFileSync(join(OUT, 'papers.json'), JSON.stringify(index, null, 1));
  }, 900_000);
});
