/**
 * A part first year's DSCR sets no suggestion (FIND2, D-POL-58; finding Fbde0). As interest cover (D-POL-47) and the
 * balance-sheet ratios (D-POL-49): the part year is shown on its own months, named a part year, and still counted in the
 * average (D-POL-30); the lowest year, the suggestions (sales, the loan, the term) and the break points are read from the
 * first full year of sales on. When the part year's own DSCR is under the benchmark, the cure that fits is offered: the
 * holiday that puts the first instalment in the first full year, worked and run again, or sales starting sooner.
 *
 * The cases are the proving ground's made-up businesses (engine/prove/world.ts), never a real borrower (CLAUDE.md 15, 19):
 * the usual business with sales seven months after the draw and no holiday, and Fbde0's (seed 1600: sales 40 times the
 * project's cost, fixed costs 60% of sales). The second computation works the part year's debt service from the loan's
 * closed-form schedule and the holiday from the calendar, importing nothing of the engine's maths. Model-worked figures.
 */
import { describe, expect, test } from 'vitest';
import { usualWorld, inputsOf } from '../engine/prove/world';
import { projectReport, type Report } from '../engine/report';
import { diagnose, partCure, type RatioCheck } from '../engine/ratios';
import { lenderReadings } from '../engine/what-if';
import { reportPaper, type Paper } from '../engine/prove/paper';
import { ask } from '../engine/prove/questions';
import { cureText, partNote } from '../site/src/board-model';
import { causeOf, barsOf } from '../engine/mend';
import { composeReport, plainText, type Composed } from '../engine/report-compose';
import { specimenInput, SPECIMEN_STATES } from '../site/src/report/specimen';

type PartCheck = RatioCheck & { partFirst?: { fy: string; months: number; value?: number } };

describe('only the part year short: sales seven months after the draw, no moratorium (the usual business otherwise)', () => {
  const w = usualWorld(1);
  Object.assign(w.facts, { monthsToStart: 7, holiday: 0 });
  const x = inputsOf(w).report, r = projectReport(x) as Report, d = diagnose(r, x);
  const rows = r.plan.statement.rows, part = rows[0];
  const low = d.checks.find((k) => k.id === 'dscrLowest') as PartCheck;

  test('the case: ₹35 lakh at 10.5% over 72 monthly instalments, drawn July 2026; sales from February 2027', () => {
    expect(x.loan).toMatchObject({ amount: 3500000, ratePct: 10.5, disbursed: '2026-07', moratoriumMonths: 0, instalments: 72, style: 'emi' });
    expect(r.partFirst).toEqual({ fy: '2026-27', months: 2 });
  });

  test('the part year\'s debt service, worked again from the closed-form schedule', () => {
    // Instalments July 2026 to March 2027 (1 to 9), each the exact EMI. The principal of each repays the loan; the interest
    // before the first sale (instalments 1 to 7) goes to the assets' cost (SIM1p), so the profit's interest, and the debt
    // service beside the principal, is that of February and March (instalments 8 and 9).
    const P = 3500000, i = 0.105 / 12, n = 72, emi = (P * i) / (1 - (1 + i) ** -n);
    const owed = (k: number) => P * (1 + i) ** k - (emi * ((1 + i) ** k - 1)) / i;
    let principal = 0, interest = 0;
    for (let k = 1; k <= 9; k++) { principal += emi - owed(k - 1) * i; if (k >= 8) interest += owed(k - 1) * i; }
    expect(part.fy).toBe('2026-27');
    expect(part.service).toBeCloseTo(principal + interest, 4);
    expect(r.years[0].tlInterest).toBeCloseTo(interest, 4);
    // Two months of sales against nine instalments' principal: under the benchmark of 1.25.
    expect(part.dscr as number).toBeCloseTo(part.available / part.service, 9);
    expect(part.dscr as number).toBeLessThan(1.25);
  });

  test('the lowest year is the first full year on; the part year is shown with its own figure and sets nothing', () => {
    let judged: { fy: string; dscr: number } | undefined;
    for (const y of rows.slice(1)) if (y.counted && y.dscr !== undefined && (!judged || y.dscr < judged.dscr)) judged = { fy: y.fy, dscr: y.dscr };
    expect(r.lowest).toEqual(judged);
    expect(r.lowest?.fy).toBe('2027-28');
    // The plan's own statement still reads every counted year (D-POL-30): its minimum is the part year.
    expect(r.plan.statement.minimum?.fy).toBe('2026-27');
    expect(low.fy).toBe('2027-28');
    expect(low.meets).toBe(true);
    expect(low.partFirst).toEqual({ fy: '2026-27', months: 2, value: part.dscr });
    expect(d.misses).toEqual([]);
  });

  test('the average still counts the part year (D-POL-30)', () => {
    const counted = rows.filter((y) => y.counted);
    expect(counted[0].fy).toBe('2026-27');
    const avg = counted.reduce((s, y) => s + y.available, 0) / counted.reduce((s, y) => s + y.service, 0);
    expect(r.average).toBeCloseTo(avg, 9);
  });

  test('the break points read the same lowest year as the report', () => {
    const b = lenderReadings(r).breaks;
    expect(b && 'fy' in b ? b.fy : undefined).toBe('2027-28');
  });

  test('the cure: a moratorium of 9 months, not none, puts the first instalment in April 2027; the engine ran it again', () => {
    const c = partCure(r, x);
    // By the calendar: the first instalment falls in July 2026; April 2027, the first full year's opening, is 9 months on.
    const months = (2027 * 12 + 4) - (2026 * 12 + 7);
    expect(months).toBe(9);
    expect(c).toMatchObject({ fy: '2026-27', months: 2, next: '2027-28', level: 1.25, holiday: { from: 0, to: months } });
    expect(c?.dscr).toBe(part.dscr);
    const moved = projectReport({ ...x, loan: { ...x.loan, moratoriumMonths: months } }) as Report;
    expect(moved.debt.months.find((m) => m.instalment === 1)?.month).toBe('2027-04');
    expect(moved.cashShort).toBeFalsy();
    expect(diagnose(moved, { ...x, loan: { ...x.loan, moratoriumMonths: months } }).misses).toEqual([]);
  });

  test('the page says it once, under the ratios, with the cure', () => {
    const c = partCure(r, x);
    const note = partNote([{ partFirst: '2026-27, 2 months of sales', cure: cureText(c as NonNullable<typeof c>) }]);
    expect(note).toBe(`2026-27, 2 months of sales, is shown, not tested against the benchmarks: a year counts in full from 12 months of sales. Its DSCR, ${(part.dscr as number).toFixed(2)}, is under 1.25: a moratorium of 9 months, not 0, puts the first instalment in 2027-28; or sales start sooner.`);
    expect(cureText({ fy: '2026-27', months: 2, dscr: 0.9, level: 1.25, next: '2027-28' })).toBe('Its DSCR, 0.90, is under 1.25: sales starting sooner give it more months of sales to pay its instalments.');
  });

  test('the paper names the lowest year shown for the part year, the average judged; the examiner is quiet', () => {
    const p = reportPaper(x, { name: 'The usual business, sales seven months on (made up)', deep: true }) as Paper;
    expect(p.tests.find((t) => t.id === 'dscrLowest')?.first).toBe('shown');
    expect(p.tests.find((t) => t.id === 'dscrAverage')?.first).toBe('judged');
    expect(ask(p).filter((q) => q.id === 'binds' || q.id === 'kinds')).toEqual([]);
  });

  test('a full year short still sets the suggestion (fixed costs 25% of sales): the part year never does', () => {
    const v = usualWorld(1);
    Object.assign(v.facts, { monthsToStart: 7, holiday: 0, fixedPct: 25 });
    const y = inputsOf(v).report, s = projectReport(y) as Report, k = diagnose(s, y).checks.find((c) => c.id === 'dscrLowest') as PartCheck;
    expect(s.lowest?.fy).not.toBe('2026-27');
    expect(k.meets).toBe(false);
    expect(k.fy).toBe(s.lowest?.fy);
    expect(k.partFirst?.fy).toBe('2026-27');
  });
});

describe('Fbde0: the sales target no longer doubled to mend six months of sales', () => {
  const w = usualWorld(1600);
  Object.assign(w.facts, { salesTimes: 40, fixedPct: 60 });
  const x = inputsOf(w).report;

  test('no suggestion is set by the part year 2026-27', () => {
    const p = reportPaper(x, { name: 'Seed 1600 (made up)', deep: true }) as Paper;
    expect(p.moves.flatMap((m) => m.named ?? []).every((n) => n.fy !== '2026-27')).toBe(true);
    expect(ask(p).filter((q) => q.id === 'binds' || q.id === 'kinds')).toEqual([]);
  });
});

describe('the check that makes it work reads the same years as the lowest (review of FIND2)', () => {
  // The usual business, sales seven months after the draw, no holiday, fixed costs a quarter of sales: the part year's DSCR
  // (about 0.21) is under the first full year's (about 0.79), and both miss. The cause is the year `r.lowest` names.
  const w = usualWorld(1);
  Object.assign(w.facts, { monthsToStart: 7, holiday: 0, fixedPct: 25 });
  const x = inputsOf(w).report, r = projectReport(x) as Report, d = diagnose(r, x), level = 1.25;
  const part = r.years.find((y) => y.fy === '2026-27')!, low = r.lowest!;

  test('the cause is the first full year, never the part year, and its short is worked again from that year', () => {
    expect(r.partFirst?.fy).toBe('2026-27');
    expect(part.dscr!).toBeLessThan(low.dscr);
    const c = causeOf(r, d)!;
    expect(c.fy).toBe(low.fy);
    const y = r.years.find((v) => v.fy === low.fy)!;
    expect(c.short).toBeCloseTo((level - y.available / y.service) * y.service, 0);
  });

  test('the part year\'s bar is drawn, with nothing short: shown, not tested against the benchmarks', () => {
    const bars = barsOf(r, level);
    expect(bars.find((b) => b.fy === '2026-27')?.short).toBe(0);
    expect(bars.find((b) => b.fy === low.fy)!.short).toBeGreaterThan(0);
  });
});

describe('the paper never says "every year" when the part year is under the level (review of FIND2)', () => {
  // The laundry specimen with sales from January 2027 and a holiday of two months: 2026-27 has three months of sales and a
  // DSCR under 1.25, the full years well above. The snacks specimen, the same months, keeps its part year above 1.25.
  const at = (id: 'laundry' | 'snacks') => specimenInput(id, { ...SPECIMEN_STATES[id], sellFrom: '2027-01', loan: { ...SPECIMEN_STATES[id].loan, moratoriumMonths: '2' } });

  test('the laundry: the part year named, its DSCR shown and not judged; room said of every full year of sales', () => {
    const ci = at('laundry'), r = projectReport(ci.input) as Report, part = r.years.find((y) => y.fy === '2026-27')!;
    expect(r.partFirst).toEqual({ fy: '2026-27', months: 3 });
    expect(part.dscr!).toBeLessThan(1.25);
    const text = plainText(composeReport(ci) as Composed);
    expect(text).toContain(`2026-27 has 3 months of sales; its DSCR of ${part.dscr!.toFixed(2)} is shown but not tested against the benchmarks, which apply from the first full year of sales.`);
    expect(text).toContain('the DSCR is above the benchmark in every full year of sales');
    expect(text).not.toMatch(/above the benchmark in every year|The DSCR is at least [\d.]+ in every year/);
  });

  test('the snacks: the part year above the level, so every year is true and is said', () => {
    const ci = at('snacks'), r = projectReport(ci.input) as Report;
    expect(r.partFirst?.fy).toBe('2026-27');
    expect(r.years[0].dscr!).toBeGreaterThan(1.25);
    const text = plainText(composeReport(ci) as Composed);
    expect(text).toContain('the DSCR is above the benchmark in every year');
    expect(text).not.toContain('shown but not tested against the benchmarks');
  });
});
