/**
 * T13 (LAW1b): a firm's partners' three boxes, read into the engine's `Partners` (`site/src/partners-in.ts`), and the
 * DSCR page carrying them to each year, its add-back line and its stated assumption in the partners' words. Figures
 * worked by hand below (model-worked, fictional).
 */
import { describe, it, expect } from 'vitest';
import { partnersIn, partnersTyped } from '../site/src/partners-in';
import { preview, withBorrower, type Preview } from '../site/src/dscr/model';
import { needLinks } from '../site/src/dscr/Calculator';
import { taxedAsBooked, TAXED_AS_BOOKED, partnersTotal } from '../engine/tax';
import { CASE_A } from './fixtures/case-a';
import { EMPTY, preview as reportPreview, assumptionsOf as reportAssumptions, type ReportState } from '../site/src/report/model';

const n = (p: Preview, label: RegExp | string) => p.statement?.lines.find((l) => (typeof label === 'string' ? l.label === label : label.test(l.label)))?.n;

describe('the boxes as typed', () => {
  it('reads lakh, commas and a % sign; blank is nothing', () => {
    expect(partnersIn({ pay: '9 L', interest: '1,50,000', rate: '15%' })).toEqual({ pay: 900000, interest: 150000, ratePct: 15 });
    expect(partnersIn({ pay: ' ', interest: '' })).toBeUndefined();
    expect(partnersIn(undefined)).toBeUndefined();
    expect(partnersTyped({ rate: ' 12 ' })).toBe(true);
  });
  it('keeps a figure not understood as NaN, so the engine asks it again, never nil', () => {
    const p = partnersIn({ pay: 'nine', interest: '1 L' });
    expect(Number.isNaN(p?.pay)).toBe(true);
    expect(p?.interest).toBe(100000);
  });
});

describe('the stated assumption', () => {
  it('stands as written until partners are given, then says the add-back', () => {
    expect(taxedAsBooked()).toBe(TAXED_AS_BOOKED);
    expect(taxedAsBooked(90000).shown).toContain('₹90,000 over the years above the Act’s limits, added back');
    expect(taxedAsBooked(0).shown).toContain('₹0 over the years');
    expect(partnersTotal({ est: 186000, proj: 51000 })).toBe(237000);
    expect(partnersTotal(undefined)).toBeUndefined();
  });
});

describe('the DSCR page, a firm', () => {
  // Case A taxed by who the borrower is, a firm. Partners' interest ₹1,50,000 at 15%: the capital is ₹10,00,000, 12%
  // allows ₹1,20,000, so ₹30,000 a year goes back for the tax. Case A's profit stays under ₹1 crore, so the firm's tax is
  // 31.2% (30% and 4% cess) and each year's tax rises by 30,000 × 31.2% = ₹9,360 while it pays any.
  const firm = withBorrower({ ...CASE_A, modes: { ...CASE_A.modes, taxPct: 'borrower' } }, 'firm');
  const base = preview(firm), given = preview({ ...firm, partners: { interest: '1.5 L', rate: '15' } });
  it('adds back ₹30,000 a year, and taxes it', () => {
    expect(n(given, /^Add: partners’ pay and interest above the limits/)?.slice(0, 4)).toEqual([30000, 30000, 30000, 30000]);
    expect(n(base, /partners’ pay/)).toBeUndefined();
    const t0 = n(base, 'Less: tax') as number[], t1 = n(given, 'Less: tax') as number[];
    t1.slice(0, 4).forEach((t, i) => { if (t0[i] > 0) expect(t - t0[i]).toBeCloseTo(9360, 4); });
  });
  it('says the add-back in its stated assumption, and only for a firm’s partners given', () => {
    expect(given.assumed.find((a) => a.id === 'taxedAsBooked')?.shown).toMatch(/as you gave them: ₹1,20,000 over the years above/);
    expect(base.assumed.find((a) => a.id === 'taxedAsBooked')?.shown).toBe(TAXED_AS_BOOKED.shown);
    const co = preview({ ...withBorrower(firm, 'company'), partners: { interest: '1.5 L', rate: '15' } });
    expect(n(co, /partners’ pay/)).toBeUndefined();
  });
  it('asks again for a figure not understood, at its box', () => {
    const s = { ...firm, partners: { interest: 'lots' } }, p = preview(s);
    expect(p.needs).toContain('The interest to partners a year, as a figure');
    expect(needLinks(s, p).find((l) => l.full.startsWith('The interest to partners'))?.to).toBe('fld-dscr-partners-interest');
  });
});

describe('the project report, a firm, expert', () => {
  // Case R (tests/report-page.test.ts, a firm, every fact typed) with the partners' interest ₹1,50,000 at 15%: the capital
  // is ₹10,00,000, 12% of it ₹1,20,000 is allowed, so ₹30,000 a year is added back for the tax (worked by hand).
  const withPartners = (): ReportState => ({
    ...EMPTY, borrower: 'firm',
    cost: { ...EMPTY.cost, building: '10 L', machinery: '20 L', furniture: '2 L', preliminary: '1 L' },
    loan: { amount: '25 L', ratePct: '10', disbursed: '2026-04', moratoriumMonths: '0', instalments: '60', repayment: 'monthly' },
    salesBy: 'typed', monthsToStart: '0', sales: '1.2 Cr', salesGrowth: '10', variablePct: '65', fixed: '18 L', fixedGrowth: '5', wcLimit: '5 L', wcRate: '11',
    partners: { interest: '1.5 L', rate: '15' },
  });
  it('shows the add-back as a line before the profit for tax, and says its total in the assumption', () => {
    const p = reportPreview(withPartners());
    const pl = p.view?.tables.find((t) => t.id === 'pl');
    const row = pl?.rows.find((r) => /partners’ pay and interest above the limits/.test(r.label));
    expect(row?.label).toBe('Add: partners’ pay and interest above the limits');
    expect(row?.n?.every((x) => x === 30000)).toBe(true);
    const total = (row?.n ?? []).reduce<number>((t, x) => t + (x ?? 0), 0);
    expect(p.taxYears?.partners).toBe(total);
    const a = reportAssumptions(withPartners(), p.taxYears).find((x) => x.id === 'taxedAsBooked');
    expect(a?.shown).toContain(`₹${total.toLocaleString('en-IN')} over the years above the Act’s limits`);
  });
  it('a company, or no partners typed, shows no line and the assumption as written', () => {
    for (const s of [{ ...withPartners(), borrower: 'company' as const }, { ...withPartners(), partners: undefined }]) {
      const p = reportPreview(s);
      expect(p.view?.tables.find((t) => t.id === 'pl')?.rows.some((r) => /partners/.test(r.label))).toBe(false);
      expect(reportAssumptions(s, p.taxYears).find((x) => x.id === 'taxedAsBooked')?.shown).toBe(TAXED_AS_BOOKED.shown);
    }
  });
});
