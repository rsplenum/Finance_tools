/**
 * FLOW1 (Rahul, 28-11-2026): "Every initial choice the user makes should dictate what down the line choices he should be
 * served with." The project report's choice map (`site/src/report/choices.ts`), walked: each early choice with every later
 * item it rules out typed in first, as a user who changed their mind would leave it. A ruled-out item still counted by the
 * engine or printed on the paper fails. Figures: the page's fictional worked example (`site/src/report/example.ts`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REPORT_CHOICES, fitted, ruledOut } from '../site/src/report/choices';
import { assumptionsOf, inputOf, preview, taxYearsOf, workView, type ReportState } from '../site/src/report/model';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { REPORT_HOME } from '../site/src/report/home-case';
import { docText } from '../site/src/doc/doc';
import DATA from '../engine/data/report.json';

const TODAY = '2026-10-15';
const paper = (s: ReportState) => { const p = preview(s), d = reportDoc(s, p, TODAY); return d ? docText(d) : ''; };
const ids = (s: ReportState) => assumptionsOf(s).map((a) => a.id);
const rule = (id: string) => DATA.assumptions.find((a) => a.id === id) as { shown: string; expansion?: { shown: string } };

describe('the project report: what each early choice rules out', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-10-15T12:00:00')); });
  afterEach(() => { vi.useRealTimers(); });
  const EX = () => reportExample();

  it('the worked example as it stands: nothing typed is taken away, the same object back', () => {
    const s = EX();
    expect(fitted(s)).toBe(s);
    expect(fitted(fitted({ ...s, wcLimit: '5 L' }))).toEqual(fitted({ ...s, wcLimit: '5 L' }));
  });

  it('an expansion is never offered PMEGP: the scheme is set aside, and the saved answers keep it', () => {
    const s: ReportState = { ...EX(), mode: 'expert', salesBy: 'expansion', scheme: 'pmegp', category: 'general', area: 'rural' } as ReportState;
    expect(ruledOut(s).has('scheme:pmegp')).toBe(true);
    expect(fitted(s).scheme).toBe('');
    expect(inputOf(s).scheme).toBeUndefined();
    expect(s.scheme).toBe('pmegp');
    // PMEGP's own rule no longer holds once it is set aside; with no scheme left, no subsidy is asked (PR-08).
    expect(REPORT_CHOICES.filter((r) => r.holds(fitted(s)) && r.rulesOut.some((x) => x.id === 'subsidy')).map((r) => r.when)).toEqual(['No government scheme']);
  });

  it('PMEGP: a capital subsidy typed before is never counted, its margin money is the subsidy', () => {
    const s: ReportState = { ...EX(), mode: 'expert', scheme: 'pmegp', subsidy: '2 L', category: 'general', area: 'rural' } as ReportState;
    expect(ruledOut(s).has('subsidy')).toBe(true);
    expect(fitted(s).subsidy).toBe('');
    expect(inputOf(s).subsidy).toBeUndefined();
  });

  it('Mudra: collateral typed before is neither counted nor printed', () => {
    const s: ReportState = { ...EX(), scheme: 'mudra', collateral: '30 L' };
    expect(ruledOut(s).has('collateral')).toBe(true);
    expect(inputOf(s).collateral).toBeUndefined();
    expect(paper(s)).not.toMatch(/Collateral security/);
  });

  it('simple mode, no property backing the loan: no collateral counted or printed', () => {
    const s: ReportState = { ...EX(), security: 'neither', collateral: '30 L' };
    expect(ruledOut(s).has('collateral')).toBe(true);
    expect(inputOf(s).collateral).toBeUndefined();
    expect(paper(s)).not.toMatch(/Collateral security/);
    // With a property chosen it is counted: the rule, not a bug, takes it away.
    expect(inputOf({ ...s, security: 'property' }).collateral).toBe(3000000);
    // And printed, beside the project's assets (READ, ChatGPT's 8): the words the negations above look for.
    expect(paper({ ...s, security: 'property' })).toMatch(/Collateral security: ₹[\d,]+ at market value, in addition to the project assets/);
  });

  it('no moratorium: interest during the moratorium is neither counted nor listed as assumed', () => {
    const s: ReportState = { ...EX(), mode: 'expert', loan: { ...EX().loan, moratoriumMonths: '0', holidayInterest: 'added' } };
    expect(ruledOut(s).has('holidayInterest')).toBe(true);
    expect(inputOf(s).loan.holidayInterest).toBeUndefined();
    expect(ids(s)).not.toContain('holidayInterest');
    expect(ids({ ...s, loan: { ...s.loan, moratoriumMonths: '3', holidayInterest: undefined } })).toContain('holidayInterest');
  });

  it('no working-capital limit: a limit and rate typed before are never counted, no limit rows or method printed', () => {
    const s: ReportState = { ...EX(), wcBy: 'none', wcLimit: '5 L', wcRate: '11' };
    expect([...ruledOut(s)].sort()).toEqual(['collateral', 'drawings', 'subsidy', 'wcLimit', 'wcRate']);
    const x = inputOf(s);
    expect(x.wcLimit).toBe(0);
    expect(fitted(s).wcRate).toBe('');
    expect(ids(s)).not.toContain('wcUsed');
    const t = paper(s);
    expect(t).not.toMatch(/The working-capital method|Bank finance, 75% of the working-capital requirement|Limit applied for/);
    // With the limit worked out, the method and the rows are printed.
    expect(paper(EX())).toMatch(/Bank finance, 75% of the working-capital requirement/);
    expect(ids(EX())).toContain('wcUsed');
  });

  it('the limit worked out by the engine: a limit typed before is never counted', () => {
    const s: ReportState = { ...EX(), wcLimit: '50 L' };
    expect(ruledOut(s).has('wcLimit')).toBe(true);
    expect(inputOf(s).wcLimit).toBe(inputOf(EX()).wcLimit);
    expect(inputOf(s).wcLimit).not.toBe(5000000);
  });

  it('an expansion is told its own case: the moratorium paid from its earnings, the new line’s first sales', () => {
    const s: ReportState = { ...EX(), mode: 'expert', salesBy: 'expansion' };
    const a = assumptionsOf(s), hi = a.find((x) => x.id === 'holidayInterest');
    expect(hi?.shown).toBe(rule('holidayInterest').expansion?.shown);
    expect(hi?.shown).toMatch(/own earnings/);
    expect(assumptionsOf(EX()).find((x) => x.id === 'holidayInterest')?.shown).toMatch(/by the promoters/);
  });

  it('the loss assumptions only where a year can use them', () => {
    const s: ReportState = { ...EX(), mode: 'expert', salesBy: 'expansion' };
    expect(assumptionsOf(s, { loss: false, taxed: true }).map((a) => a.id)).not.toContain('losses');
    expect(assumptionsOf(s, { loss: true, taxed: false }).map((a) => a.id)).not.toContain('lossesBefore');
    expect(assumptionsOf(s, { loss: true, taxed: true }).map((a) => a.id)).toEqual(expect.arrayContaining(['losses', 'lossesBefore']));
    expect(taxYearsOf([{ pbt: -1, tax: 0 }, { pbt: 5, tax: 1 }])).toEqual({ loss: true, taxed: true });
    expect(taxYearsOf([{ pbt: 5, tax: 0 }])).toEqual({ loss: false, taxed: false });
    // The page's preview carries the engine's years, read by the paper's assumed list.
    expect(preview(EX()).taxYears).toBeDefined();
  });

  it('a trader is never asked for plant and machinery, nor offered a larger plant (REPORT9)', () => {
    const s: ReportState = { ...EX(), mode: 'expert', kind: 'trading' };
    expect([...ruledOut(s)]).toEqual(expect.arrayContaining(['machinery', 'plant']));
    expect(s.cost.machinery).not.toBe('');
    expect(fitted(s).cost.machinery).toBe('');
    expect(inputOf(s).cost.machinery ?? 0).toBe(0);
    expect(paper(s)).not.toMatch(/Plant and machinery/);
    // Case R as a shop, its machines' 20 L put in fit-out: Make it work never offers a larger plant, and asks what the shop can sell.
    const home: ReportState = { ...REPORT_HOME, plantSales: '1.6 Cr' }, shop: ReportState = { ...home, kind: 'trading', cost: { ...REPORT_HOME.cost, furniture: '22 L' } };
    const w = workView(shop)!, cards = [...w.keep, ...w.keepNot, ...w.change, ...w.changeNot];
    expect(cards.map((c) => c.id)).not.toContain('capacity');
    expect(cards.map((c) => c.ask?.note ?? '').join(' ')).not.toMatch(/plant/);
    // A maker who gave the plant's own sales is told how the change sits in it; one who typed the sales as one sum is asked nothing of it (ARCH3).
    expect(workView(home)!.keep[0].ask?.note).toMatch(/Within the plant/);
    expect(workView(REPORT_HOME)!.keep[0].ask).toBeUndefined();
    expect([...ruledOut(EX())]).not.toContain('machinery');
  });

  it('covers every rule in the map', () => {
    const all: ReportState = { ...EX(), mode: 'expert', scheme: 'mudra', wcBy: 'none', loan: { ...EX().loan, moratoriumMonths: '0' } };
    const hit = new Set<string>();
    for (const s of [all, { ...all, scheme: 'pmegp' as const }, { ...all, scheme: 'pmfme' as const }, { ...all, salesBy: 'expansion' as const }, { ...EX(), mode: 'simple' as const }, { ...all, scheme: 'other' as const, otherScheme: 'standUp' as const }, { ...all, purpose: 'new' as const }, { ...EX(), wcBy: 'worked' as const }, { ...EX(), kind: 'trading' as const }])
      for (const r of REPORT_CHOICES) if (r.holds(s)) hit.add(`${r.choice}:${r.when}`);
    expect(hit.size).toBe(REPORT_CHOICES.length);
  });
});
