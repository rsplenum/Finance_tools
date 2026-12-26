import { describe, expect, it } from 'vitest';
import { OTHER_SCHEMES, otherSubsidy, schemeFlags } from '../engine/other-scheme';
import { countedPapers, primarySecurity } from '../engine/security';
import { quoted } from '../engine/quotes';
import { shortRs } from '../engine/util';
import { releaseAmount, releaseShare } from '../engine/loan';
import { lineMonth } from '../engine/sold-by';
import { drawsAt, drawsOf } from '../site/src/LoanDraws';
import { answerRows } from '../site/src/report/answers';
import { REPORT_HOME } from '../site/src/report/home-case';
import { applyWay, assumptionsOf, canon, filingOf, inputOf, preview, type ReportState } from '../site/src/report/model';
import { treeInput } from '../site/src/report/document';
import { composeReport } from '../engine/report-compose';
import { boxSays, explainOn, stepSays } from '../site/src/report/explain';
import { officerNotes } from '../site/src/report/officer-notes';
import { offersOf, otherText, typedSubsidy, withOffer, withOther, withSecurity } from '../site/src/report/offers';
import { fitted, ruledOut } from '../site/src/report/choices';

describe('REPORT37-W3: the other schemes (PR-05)', () => {
  // The second working, by hand from the Order's table, on the assets less land.
  const odop = (l: number) => otherSubsidy({ id: 'odop', cost: { machinery: l * 1e5 } })?.subsidy;
  it('works ODOP’s scale at each tier and at its edges', () => {
    // 25% of 10 lakh; 25% of 25; the higher of 20% of 28 (5.6) and 6.25; 20% of 40; the higher of 10% of 60 (6) and 10; 10% of 120; 10% of 180; 10% of 300 held at 20.
    expect([10, 25, 28, 40, 60, 120, 180, 300].map((l) => Math.round((odop(l) as number) / 1000) / 100)).toEqual([2.5, 6.25, 6.25, 8, 10, 12, 18, 20]);
    for (let l = 0.37; l < 400; l += 0.73) expect(odop(l), `${l} lakh`).toBeDefined();
  });
  it('leaves land and the preliminary expenses out of the cost it works on', () => {
    expect(otherSubsidy({ id: 'odop', cost: { land: 5e6, preliminary: 5e4, machinery: 1e6 } })).toMatchObject({ base: 1e6, subsidy: 250000 });
  });
  it('holds CM Yuva at its most, gives no subsidy where the scheme has none, and takes a typed share and limit', () => {
    expect(otherSubsidy({ id: 'cmYuva', cost: { machinery: 4e5 } })?.subsidy).toBe(40000);
    expect(otherSubsidy({ id: 'cmYuva', cost: { machinery: 9e5 } })).toMatchObject({ subsidy: 50000, held: true });
    expect(otherSubsidy({ id: 'aif', cost: { machinery: 9e5 } })).toBeUndefined();
    expect(otherSubsidy({ id: 'state', cost: { machinery: 4e6 }, pct: 15 })?.subsidy).toBe(600000);
    expect(otherSubsidy({ id: 'state', cost: { machinery: 4e6 }, pct: 15, cap: 5e5 })).toMatchObject({ subsidy: 500000, held: true });
    expect(otherSubsidy({ id: 'custom', cost: { machinery: 4e6 } })).toBeUndefined();
  });
  it('flags a loan outside the scheme’s own limits', () => {
    expect(schemeFlags('standUp', 1e6, 2e6)).toEqual([{ kind: 'least', at: 1e6 }]);
    expect(schemeFlags('standUp', 1.8e6, 2e6)).toMatchObject([{ kind: 'share', at: 85 }]);
    expect(schemeFlags('cmYuva', 6e5, 1e6)).toEqual([{ kind: 'most', at: 5e5 }]);
    expect(schemeFlags('standUp', 1.7e6, 2e6)).toEqual([]);
    expect(OTHER_SCHEMES.map((s) => s.id)).toEqual(['odop', 'cmYuva', 'standUp', 'aif', 'state', 'custom']);
  });
});
describe('REPORT37-W3: security (PR-13, PR-15)', () => {
  it('counts a deposit, a policy and savings whole and gold bonds at three quarters', () => {
    expect(countedPapers({ deposit: 5e5, insurance: 2e5, savings: 1e5, goldBond: 4e5 })).toMatchObject({ value: 12e5, counted: 11e5 });
    expect(countedPapers({})).toMatchObject({ value: 0, counted: 0 });
  });
  it('splits what the loan buys into mortgaged and hypothecated', () => {
    const p = primarySecurity({ cost: { land: 1e6, building: 2e6, machinery: 5e6, furniture: 5e5, contingency: 9e5 }, vehicles: 12e5, wcLimit: 1e6 });
    expect(p).toMatchObject({ civil: 3e6, movable: 5.5e6, total: 8.5e6 });
    expect(p?.lines.map((l) => [l.id, l.amount])).toEqual([['land', 1e6], ['building', 2e6], ['machinery', 3.8e6], ['vehicles', 1.2e6], ['fittings', 5e5], ['stocks', undefined]]);
  });
});
describe('REPORT37-W3: quotations and the shorthand (PR-14, PR-07)', () => {
  it('multiplies and adds the quotations, and sets them against the machinery’s cost', () => {
    const q = quoted([{ item: 'Mixer', qty: 2, price: 150000 }, { item: 'Oven', qty: 1, price: 725000.5 }, { item: 'Not priced', qty: 1, price: NaN }], 1e6);
    expect([q?.lines.length, q?.total, q?.over]).toEqual([2, 1025000.5, 25000.5]);
    expect(quoted([], 1e6)).toBeUndefined();
  });
  it('says a sum in lakh and crore, never in long words', () => {
    expect([5000000, 5059000, 15800000, 45000, 9999].map(shortRs)).toEqual(['₹50 lakh', '₹50.59 lakh', '₹1.58 crore', '₹0.45 lakh', undefined]);
  });
});

const H = REPORT_HOME;
describe('REPORT37-W3: the loan released in stages (PR-12)', () => {
  it('takes a release as a share or in rupees, the same either way', () => {
    // ₹5,00,000 of ₹20,00,000 is a quarter: 5 ÷ 20.
    expect([releaseShare(500000, 2000000), releaseAmount(25, 2000000)]).toEqual([25, 500000]);
    const at = (pct: string) => drawsOf([{ month: '06-2027', pct }], 2000000);
    expect(at('25%')).toEqual([{ month: '2027-06', pct: 25 }]);
    expect(at('5,00,000')).toEqual(at('25%'));
    expect(at('5 L')).toEqual(at('25'));
  });
});
describe('REPORT37-W3: what an early choice takes away (PR-04, PR-05)', () => {
  const with_ = (o: Partial<ReportState>): ReportState => ({ ...H, ...o });
  it('has no subsidy without a scheme, and one of the reader’s own with it', () => {
    expect(ruledOut(with_({ scheme: '' })).has('subsidy')).toBe(true);
    expect(inputOf(with_({ scheme: '', subsidy: '2 L' })).subsidy).toBeUndefined();
    expect(inputOf(with_({ scheme: 'other', otherScheme: 'custom', subsidy: '2 L' })).subsidy).toBe(200000);
  });
  it('keeps a subsidy typed before the schemes were named, but not one left behind when the scheme is taken away', () => {
    expect(canon(with_({ scheme: '', subsidy: '2 L' }))).toMatchObject({ scheme: 'other', otherScheme: 'custom', subsidy: '2 L' });
    expect(canon(with_({ scheme: '', otherScheme: 'custom', subsidy: '2 L' })).scheme).toBe('');
  });
  it('asks no full-capacity sales when the year’s sales are typed whole, and stamps nothing provisional', () => {
    const p = preview(with_({ salesBy: 'typed', pending: 'plantSales' }));
    expect(p.needs).toEqual([]);
  });
  it('asks a new business nothing of dues unpaid', () => {
    expect(ruledOut(with_({ purpose: 'new' })).has('dues')).toBe(true);
    expect(ruledOut(with_({ purpose: 'grow' })).has('dues')).toBe(false);
  });
});
describe('REPORT37-W3: the read-back, the explainers and the officer', () => {
  const rows = (s: ReportState) => Object.values(answerRows(s)).flat().map(([label, value]) => `${label}: ${value}`);
  it('reads back the business first, then what was added', () => {
    const s: ReportState = { ...withOffer(withOffer({ ...H, doc: { ...H.doc, name: 'Demo Foods' }, employees: '6' }, 'deposit', true), 'guarantor', true), paperValues: { deposit: '3 L' }, guarantor: 'Asha Verma' };
    const all = rows(s);
    for (const line of ['Business name: Demo Foods', 'Number of employees: 6', 'Guarantor: Asha Verma']) expect(all).toContain(line);
    expect(filingOf(s)).toMatchObject({ papers: ['deposit'], guarantor: { name: 'Asha Verma' }, employees: 6 });
    expect(inputOf(s).securities).toEqual({ deposit: 300000 });
  });
  it('explains by default, and in Expert only when asked', () => {
    expect([explainOn(H, false), explainOn(H, true), explainOn({ ...H, explain: true }, true)]).toEqual([true, false, true]);
    expect(stepSays('costs', H, true)).toBeTruthy();
    expect([stepSays('costs', H, false), boxSays('fld-tl-amount', false)]).toEqual([undefined, undefined]);
  });
  it('puts each officer’s question on a step, once', () => {
    const notes = officerNotes({ ...H, loan: { ...H.loan, amount: '1 Cr' } }), all = Object.values(notes).flat();
    expect(all.length).toBeGreaterThan(0);
    expect(new Set(all.map((n) => n?.id)).size).toBe(all.length);
    for (const n of all) expect(n?.question).toMatch(/\?$/);
  });
  it('multiplies a product line’s month', () => {
    expect([lineMonth(1200, 45.5), lineMonth(1200), lineMonth(0, 5)]).toEqual([54600, undefined, undefined]);
  });
  it('says the subsidy’s tax only when there is one', () => {
    expect(assumptionsOf({ ...H, scheme: '' }).map((a) => a.id)).not.toContain('subsidyTax');
  });
});
describe('REPORT37-W3: what the fresh review found', () => {
  const at = (s: ReportState) => preview(s).view?.tables.find((v) => v.id === 'collateral')?.rows.map((x) => [x.label, x.n?.[0]]);
  it('keeps the property’s values its own beside a paper, and says none of a property not offered', () => {
    const both: ReportState = { ...withOffer(withOffer({ ...H, security: undefined, offers: undefined }, 'property', true), 'deposit', true), collateral: '10 L', paperValues: { deposit: '10 L' } };
    // By hand: 90% and 80% of 10 lakh, the deposit whole, 9 + 10 counted.
    expect(at(both)?.map((x) => x[1])).toEqual([1e6, 9e5, 8e5, 1e6, 1.9e6]);
    const paper: ReportState = { ...withOffer({ ...H, security: undefined, offers: undefined, collateral: '' }, 'deposit', true), paperValues: { deposit: '10 L' } };
    expect(at(paper)).toEqual([['Fixed deposit, 100% of its value counted', 1e6]]);
  });
  it('prints no ID number from a supplier, a guarantor, a scheme’s name or a milestone', () => {
    const id = 'ABCDE1234F', s: ReportState = { ...withOffer(H, 'guarantor', true), guarantor: id, scheme: 'other', otherScheme: 'custom', otherName: id, cost: { ...H.cost, machinery: '34 L' },
      quotations: [{ item: 'Cutter', vendor: id, qty: '1', price: '34 L', ref: id }], loan: { ...H.loan, moratoriumMonths: '12', draws: [{ month: H.loan.disbursed || '2027-01', pct: '40', stage: id }] } };
    const f = filingOf(s);
    expect(f.quotes).toEqual([{ item: 'Cutter', qty: 1, price: 3.4e6 }]);
    expect(JSON.stringify(f)).not.toContain(id);
    expect(JSON.stringify(composeReport(treeInput(s, preview(s), '2026-12-26')))).not.toContain(id);
  });
  it('moves no figure of an older draft whose subsidy stood beside a scheme', () => {
    const old = (o: Partial<ReportState>) => inputOf(canon({ ...H, otherScheme: undefined, subsidy: '2 L', ...o })).subsidy;
    expect([old({ scheme: 'pmegp', salesBy: 'expansion' }), old({ scheme: 'pmfme', kind: 'trading' }), old({ scheme: 'mudra' }), old({ scheme: '' })]).toEqual([2e5, 2e5, 2e5, 2e5]);
  });
  it('counts the scheme’s own subsidy once the scheme or its share changes, and 25% as 25', () => {
    const s: ReportState = { ...H, scheme: 'other', otherScheme: 'custom', subsidy: '2 L', cost: { ...H.cost, land: '', building: '', machinery: '32 L' } };
    const only = { ...s, cost: Object.fromEntries(Object.keys(s.cost).map((k) => [k, k === 'machinery' ? '32 L' : ''])) as ReportState['cost'] };
    expect([typedSubsidy(only), otherText(only)]).toEqual([2e5, '2 L']);
    expect([otherText(withOther(only, { otherPct: '25' })), otherText(withOther(only, { otherPct: '25%' })), otherText(withOther(only, { otherScheme: 'odop' }))]).toEqual(['800000', '800000', '640000']);
    expect(withOther(only, { otherPct: '' })).toBe(only);
    expect(otherText(withOther(only, { otherPct: '150' }))).toBe('');
  });
  it('keeps a release typed in rupees at its share when a plan moves the loan', () => {
    expect(drawsAt([{ month: '2027-01', pct: '15 L' }, { month: '2027-03', pct: '10%' }], 25e5, 12.5e5)?.map((d) => d.pct)).toEqual(['7,50,000', '10%']);
    const s: ReportState = { ...H, loan: { ...H.loan, amount: '25 L', moratoriumMonths: '12', draws: [{ month: '2027-01', pct: '15 L' }] } };
    expect(inputOf(applyWay(s, { change: { amount: 12.5e5 } }).s).loan.draws?.[0].pct).toBeCloseTo(60, 6);
  });
  it('drops a maker’s quotations from a trader’s report', () => {
    const s: ReportState = { ...H, kind: 'trading', quotations: [{ item: 'Cutter', vendor: '', qty: '1', price: '5 L', ref: '' }], vehicles: '1 L' };
    expect(ruledOut(s).has('machinery')).toBe(true);
    expect(filingOf(fitted(s))).not.toHaveProperty('quotes');
    expect(treeInput(s, preview(s), '2026-12-26').filing).not.toHaveProperty('quotes');
  });
  it('says Stand-Up India’s own limit on the loan, and keeps a deposit when the review’s list is used', () => {
    const s: ReportState = { ...H, scheme: 'other', otherScheme: 'standUp', loan: { ...H.loan, amount: '3 Cr' } };
    expect(Object.values(officerNotes(s)).flat().find((n) => n?.id === 'loanShare')?.says).toBeTruthy();
    const d = withOffer({ ...H, security: undefined, offers: undefined }, 'deposit', true);
    expect(offersOf(withSecurity(d, 'hybrid'))).toEqual(['deposit', 'cgtmse']);
    expect(offersOf(withSecurity(H, 'neither'))).toEqual([]);
  });
});
