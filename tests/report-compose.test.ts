/**
 * The project report's compiler (engine/report-compose.ts, LIB1), on the two fictional specimens (site/src/report/
 * specimen.ts): a two-partner snacks unit that repays with room, and a one-owner laundry whose first year is thin.
 * The compiler adds no figure of its own: it picks the engine's, prints them, and puts the library's words round them.
 * So these check that it picks and prints the right ones, worked a second way by hand where it matters (rule 15), that
 * the words hold no figure and no unfilled slot, and that every condition the words name can go both ways.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { emisOf, termsOf, withEmis, withHoliday } from '../engine/loan';
import STANDARD from '../engine/data/report/rules/standard.json';
import SERVICE from '../engine/data/report/rules/service.json';
import { CONDITION_IDS, FACTORY_WORDS, LIBRARY, composeReport, conditionsOf, digitIn, plainText, type Block, type ComposeInput, type Composed, type Span } from '../engine/report-compose';
import { specimen, specimenInput, SPECIMEN_STATES } from '../site/src/report/specimen';
import { inputOf } from '../site/src/report/model';
import { carried } from './report-cases';
import { projectReport, type Report, type ReportYear } from '../engine/report';
import { worse } from '../engine/what-if';
import { months, type LoanTerms } from '../engine/loan';
import { TRADES, packWords } from '../engine/report-trades';
import { firstYearMonthly, type FirstYear } from '../engine/report-month';
import { monthNameAfter } from '../engine/loan';

const S = specimenInput('snacks'), L = specimenInput('laundry'), B = specimenInput('boxes');
const text = (s?: Span[]) => (s ?? []).map((p) => (p.t === 'br' ? ' ' : p.s)).join('');
const lines = (s?: Span[]) => (s ?? []).reduce((a, p) => (p.t === 'br' ? [...a, ''] : [...a.slice(0, -1), a[a.length - 1] + p.s]), ['']);
const blocks = (c: Composed): Block[] => [...c.cover, ...c.summary, ...c.chapters.flatMap((h) => h.blocks)];
const byPiece = (c: Composed, id: string) => blocks(c).filter((b) => b.piece.startsWith(`${id}@`));
const chapter = (c: Composed, id: string) => c.chapters.find((h) => h.id === id)!;
const report = (c: ComposeInput) => projectReport(c.input) as Report;
const rupees = (s: string) => Number(s.replace(/,/g, '').replace('−', '-'));

describe('a cell that repeats the one above (UX-103)', () => {
  it('says it in full on the website, where a ditto reads as an empty pair of quotes', () => {
    for (const id of ['snacks', 'laundry', 'boxes'] as const) expect(plainText(specimen(id)), id).not.toContain('″');
    const open = plainText(specimen('laundry'));
    expect(open).toContain('Laundry machine maker’s quotation, 30-10-2026');
    expect(open).toContain('The proprietor’s contribution is ₹9.93 lakh, 27.6% of the cost of project.');
  });
  it('keeps its ditto on an issued paper, which stays as it was', () => {
    const paper = plainText(composeReport(L) as Composed);
    expect(paper).toContain('″');
    expect(paper).toContain('The proprietor contributes ₹9.93 lakh');
  });
});

describe('the specimens compose, the same every time', () => {
  it('reads the same twice over, with nothing missing', () => {
    for (const id of ['snacks', 'boxes', 'laundry'] as const) {
      const a = specimen(id), b = specimen(id);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      expect(a.missing).toEqual([]);
    }
  });

  it('is written by no AI: the compiler reads only the engine and its data files', () => {
    const src = readFileSync('engine/report-compose.ts', 'utf8');
    const from = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    for (const f of from) expect(f).toMatch(/^\.\/(data\/|report$|report-trades$|report-month$|worth$|report-own$|what-if$|loan$|ratios$|ratio-set$|util$|dscr$|words-check$|cast$|sold-by$|security$|quotes$|other-scheme$)/);
    expect(src).not.toMatch(/\bfetch\(|anthropic|openai|\bdraft\b/i);
  });

  it('reads the cover as lenders would: snacks with room, the laundry thin, a case that falls short as short', () => {
    expect(specimen('snacks').reading).toBe('comfortable');
    expect(specimen('laundry').reading).toBe('tight');
    expect(specimen('boxes').reading).toBe('comfortable');
    const short = composeReport({ ...L, input: worse(L.input, { volumePct: -20, ratePts: 1, lateMonths: 3 }) }) as Composed;
    expect(short.reading).toBe('short');
  });
});

describe('the words', () => {
  it('hold no figure: every number is a slot (a chapter or annex may be named)', () => {
    const both = (t: string) => t.replace(/\[(!?[\w.]+)\?([^[\]|]*)(?:\|([^[\]]*))?\]/g, '$2 $3');
    for (const p of LIBRARY) for (const [part, phrase] of Object.entries(p.parts)) {
      for (const t of typeof phrase === 'string' ? [phrase] : phrase.map((v) => v.text)) expect(digitIn(both(t)), `${p.id}.${part}: ${t}`).toBe(false);
    }
    expect(digitIn('Chapter 9 and A.7, Annex B')).toBe(false);
    expect(digitIn('a loan of 26 lakh')).toBe(true);
    // A number in words is a figure too (WRITE1, docs/WORKED-PAGE.md §7); an ordinal, "one of" and a unit alone are not.
    for (const t of ['twenty per cent', 'one lakh', 'sales double', 'twice the cover', 'half the sales', 'thirty-five buyers', 'all three cases', 'sales a tenth lower', 'a fifth of the work'])
      expect(digitIn(t), t).toBe(true);
    for (const t of ['the first year', 'one of the buyers', 'in ₹ lakh', 'per cent of sales', 'the {cases.n} cases', 'a {pct} share', 'someone', 'often', 'tension'])
      expect(digitIn(t), t).toBe(false);
  });

  it('as composed, say no number in words outside a figure: the library’s words, the rules’ and the trade’s alike (WRITE1)', () => {
    const words = (s?: Span[]) => (s ?? []).flatMap((p) => (p.t === 'text' ? [p.s] : []));
    const cells = (b: Block): string[] => {
      switch (b.kind) {
        case 'para': return [...words(b.kick), ...words(b.title), ...words(b.head), ...words(b.spans)];
        case 'list': return [...words(b.title), ...b.items.flatMap((i) => words(i.spans))];
        case 'facts': return [...words(b.title), ...b.rows.flatMap(([a, v]) => [...words(a), ...words(v)])];
        default: return [...words(b.title), ...words(b.note), ...b.head.flatMap(words), ...b.rows.flatMap((w) => w.cells.flatMap(words)), ...(b.axis ?? []).flatMap(words)];
      }
    };
    for (const id of ['snacks', 'laundry'] as const) {
      const c = specimen(id), all = [...c.cover, ...c.summary, ...c.chapters.flatMap((h) => h.blocks)].flatMap(cells);
      // The contents' chapter numbers ("9 ") are references, as "Chapter 9" is: the only digits the words may hold.
      expect(all.filter((t) => digitIn(t) && !/^(\d{1,2}|[A-Z]) $/.test(t)), id).toEqual([]);
    }
  });

  it('leave no slot unfilled, and say no word of the workshop (exhibit, slot, the engine, architect...)', () => {
    for (const id of ['snacks', 'boxes', 'laundry'] as const) {
      const t = plainText(specimen(id));
      expect(t).not.toMatch(/[{}[\]]|undefined|NaN|Infinity/);
      expect(t.match(FACTORY_WORDS)).toBeNull();
    }
  });

  it('answer each of the nine questions a lender asks, in the chapters that answer it', () => {
    expect(STANDARD.accept).toHaveLength(9);
    for (const id of ['snacks', 'boxes', 'laundry'] as const) {
      const c = specimen(id);
      for (const a of STANDARD.accept) for (const no of a.chapters) expect(c.chapters.find((h) => h.no === no)?.blocks.length, `${id}: ${a.q} (${no})`).toBeGreaterThan(0);
    }
  });

  it('mark each block with the rule that asked for it and the piece that worded it', () => {
    const rules = new Set(STANDARD.rules.map((r) => r.id)), pieces = new Set(LIBRARY.map((p) => `${p.id}@${p.v}`));
    for (const id of ['snacks', 'boxes', 'laundry'] as const) {
      const c = specimen(id);
      for (const b of blocks(c)) { expect(rules.has(b.rule), b.rule).toBe(true); expect(pieces.has(b.piece), b.piece).toBe(true); }
      for (const u of c.used) expect(pieces.has(u)).toBe(true);
    }
  });

  it('no one named to run the business: the name is listed as still to be written, never left out unsaid', () => {
    const c = composeReport({ ...L, story: { ...L.story, promoters: [] } }) as Composed;
    expect(c.missing).toContain('fact.promoter: {promoter.name}');
  });

  it('chapter 3 opens by naming only what it holds: capacity alone, or each part entered, in order (UX-80.7)', () => {
    const lede = (c: Composed) => text((byPiece(c, 'lede.unit')[0] as { spans: Span[] }).spans);
    const bare = composeReport({ ...L, story: { ...L.story, steps: [], ops: [], site: [], inputs: [], people: [] } }) as Composed;
    expect(lede(bare)).toBe('Installed capacity and projected utilisation.');
    // The snacks unit enters every part: the list in the chapter's own order, a comma between and "and" before the last.
    expect(lede(specimen('snacks'))).toBe('Process flow, installed capacity, operating particulars, location, inputs and manpower.');
    const some = lede(composeReport({ ...L, story: { ...L.story, steps: [], ops: [], site: L.story.site.length ? L.story.site : [['Premises', 'Rented shed']], inputs: [], people: [] } }) as Composed);
    expect(some).toBe('Installed capacity and location.');
  });

  it('a typed fact that is missing drops the sentence that needs it, and is listed; it is never made up', () => {
    const c = composeReport({ ...L, story: { ...L.story, why: { ...L.story.why, now: ' ' }, promoters: [{ ...L.story.promoters[0], past: '' }] } }) as Composed;
    expect(c.missing).toEqual(expect.arrayContaining(['why.now.text: {why.now}', 'summary.favour.trade: {past}']));
    expect(byPiece(c, 'why.now')).toHaveLength(0);
    expect(text(byPiece(c, 'summary.favour')[0].kind === 'list' ? (byPiece(c, 'summary.favour')[0] as { items: { spans: Span[] }[] }).items.flatMap((i) => i.spans) : [])).not.toMatch(/knows the trade/);
  });
});

describe('each condition the words name goes both ways', () => {
  const st = SPECIMEN_STATES;
  const variants: Record<string, ComposeInput> = {
    S, L, B,
    // A snacks firm already selling, adding the line (D-UX-251 (a)): the packs' expansion variants.
    expansion: { ...S, input: { ...S.input, salesBy: 'expansion', sales: 4000000, salesGrowthPct: 5,
      running: [{ amount: 500000, ratePct: 10, start: '2024-04', tenureMonths: 60, holidayMonths: 0, frequency: 'monthly', style: 'emi' }] } },
    quarterly: { ...S, input: withEmis({ ...S.input, loan: { ...S.input.loan, style: 'equal-principal' as const, frequency: 'quarterly' as const } }, emisOf(S.input.loan)!) },
    noLimit: specimenInput('laundry', { ...st.laundry, wcBy: 'none' }),
    added: specimenInput('laundry', { ...st.laundry, loan: { ...st.laundry.loan, holidayInterest: 'added' } }),
    // DSCR8f: the holiday's interest paid in one sum when the holiday ends after the first sale.
    lump: { ...L, input: withHoliday({ ...L.input, loan: { ...L.input.loan, holidayInterest: 'lump' as const } }, (L.input.loan.moratoriumMonths ?? 0) + 6) },
    // UX-93: the same interest added to the loan instead, past the first sale; and a loan that closes part-way through the last
    // year of a report whose first year holds a few months of sales (Rahul's case, 26-12-2026).
    addedLater: { ...L, input: withHoliday({ ...L.input, loan: { ...L.input.loan, holidayInterest: 'added' as const } }, (L.input.loan.moratoriumMonths ?? 0) + 6) },
    closesPart: { ...L, input: inputOf(carried('added')) },
    noWait: specimenInput('laundry', { ...st.laundry, sellFrom: '2026-11' }),
    priced: specimenInput('laundry', { ...st.laundry, priceGrowth: '5' }),
    holidayLonger: { ...L, input: withHoliday(L.input, (L.input.loan.moratoriumMonths ?? 0) + 3) },
    costsRise: { ...L, input: { ...L.input, fixedGrowthPct: 15 } },
    // SEO3: fixed costs set for each year (a herd's dry feed), in place of their growth.
    fixedByYear: { ...L, input: { ...L.input, fixedShape: [1, 1.2, 1.2, 1.1] } },
    twoYears: specimenInput('laundry', { ...st.laundry, years: '2' }),
    // §4.2: full use from the second year, so the capacity note names that year and not the third.
    fullSecond: { ...L, input: { ...L.input, utilisationPct: [60, 100, 100, 100, 100] } },
    noReturn: { ...L, input: worse(L.input, { volumePct: -80 }) },
    // D-POL-25: a 73rd instalment falls alone in 2033-34, a last part year; with 10% less sold, the average meets 1.50
    // only through it (1.5353 with it, 1.3715 without).
    part: { ...L, input: withEmis(L.input, 73) },
    partShort: { ...L, input: worse(withEmis(L.input, 73), { volumePct: -10 }) },
    bare: {
      ...L, trade: { rules: { ...L.trade.rules, cases: L.trade.rules.cases.map((k) => ({ ...k, lateMonths: undefined })) } },
      story: { ...L.story, buyers: L.story.buyers.map((b) => ({ ...b, firm: 'trial' as const })), machines: [], quotes: {}, slowest: undefined },
    },
    // No buyer and no seller named yet (WRITE1): the buyers' table and the price ladder stay off the paper.
    unnamed: { ...L, story: { ...L.story, buyers: [], sellers: [] } },
    // TIERS: the Professional report, its first year month by month; a fifth of the sales leaves months short and the total
    // since the first sale below nothing; CGTMSE's guarantee adds its fee.
    professional: { ...L, level: 'professional' },
    professionalShort: { ...L, level: 'professional', input: worse(L.input, { volumePct: -80 }) },
    guaranteed: { ...L, level: 'professional', input: { ...L.input, guarantee: { cgtmse: true, concessions: 0 } } },
    // PR-01: a Mudra loan is composite, the whole working-capital requirement in the cost and the limit in the means.
    composite: { ...L, input: { ...L.input, loan: { ...L.input.loan, amount: 1500000 }, scheme: { id: 'mudra', tarunRepaid: true } } },
    // PR-32: what the documents chapter goes by. A company on its own land, covered by CGTMSE, with land and funds of its own;
    // an LLP offering property; PMEGP for a special-category owner in a rural area over the scheme's class VIII and EDP limits; PMFME.
    company: { ...L, story: { ...L.story, site: [['Premises', 'Owned by the company']] }, input: { ...L.input, taxBy: 'company', cost: { ...L.input.cost, land: 500000 } } },
    llp: { ...L, filing: { property: true }, story: { ...L.story, name: 'Example Laundry LLP' }, input: { ...L.input, taxBy: 'firm', collateral: 5000000 } },
    pmegp: { ...S, filing: { stage: 'new', securitySaid: true }, input: { ...S.input, scheme: { id: 'pmegp', category: 'special', area: 'rural', activity: 'manufacturing' } } },
    // PR-34: sales entered as one amount a year, nothing said of how the business works: no capacity, no operations. The cost is
    // furniture and working capital alone, with an unsecured loan and a rent head.
    // W3: a subsidy paid beside the loan, no scheme named.
    subsidised: { ...L, input: { ...L.input, subsidy: 100000 }, filing: { other: { id: 'odop', label: 'ODOP', paper: 'ODOP application' }, employees: 6 } },
    // W3: each paper security beside a third party's guarantee, valued and not, and the quotations behind the machinery.
    papers: { ...L, input: { ...L.input, securities: { deposit: 300000, insurance: 200000, savings: 100000, goldBond: 100000 } }, filing: { papers: ['deposit', 'insurance', 'savings', 'goldBond'], guarantor: { name: 'Asha Verma' }, vehicles: 100000, quotes: [{ item: 'Washer', vendor: 'Example Machines', qty: 2, price: 250000, ref: 'Q-14' }] } },
    // W3 (PR-12): the loan released in stages, one with its milestone and one without.
    staged: { ...L, filing: { stages: ['Building up to roof level', ''] }, input: { ...L.input, loan: { ...L.input.loan, moratoriumMonths: 5, draws: [{ month: monthNameAfter(L.input.loan.disbursed as string, 1), pct: 25 }, { month: monthNameAfter(L.input.loan.disbursed as string, 2), pct: 15 }] } } },
    papersOpen: { ...L, filing: { papers: ['deposit'], guarantor: {} } },
    lumpSum: { ...L, story: { ...L.story, ops: [], site: [], inputs: [], people: [], steps: undefined }, trade: { rules: L.trade.rules }, input: { ...L.input, salesBy: 'typed', sales: 4000000, products: undefined, utilisationPct: undefined, unsecured: 100000,
      salesGrowthPct: 5, cost: { furniture: (Object.values(L.input.cost) as number[]).reduce((a, b) => a + (b ?? 0), 0) }, costHeads: { fixed: { rent: 240000 } } } },
    pmfme: { ...S, filing: { stage: 'existing' }, input: { ...S.input, scheme: { id: 'pmfme' } } },
    // Equal principal: each month's interest falls, so the months differ.
    professionalUneven: { ...S, level: 'professional', input: { ...S.input, loan: { ...S.input.loan, style: 'equal-principal' } } },
  };
  it('every condition is true for some of these facts and false for others', () => {
    const seen: Record<string, Set<boolean>> = {};
    for (const [k, c] of Object.entries(variants)) {
      const m = conditionsOf(c);
      expect('needs' in m || 'blocked' in m, `${k}: ${JSON.stringify(m).slice(0, 200)}`).toBe(false);
      for (const id of CONDITION_IDS) (seen[id] ??= new Set()).add((m as Record<string, boolean>)[id]);
    }
    expect(CONDITION_IDS.filter((id) => seen[id].size !== 2)).toEqual([]);
  });

  it('a last part year: the average is said with and without it, and the lower one is judged (D-POL-25)', () => {
    const c = variants.partShort, r = projectReport(c.input) as Report, m = conditionsOf(c) as Record<string, boolean>;
    // By hand from the report's own rows: the years counted before 2033-34, cash available over debt service.
    const used = r.years.filter((y) => y.counted), rest = used.slice(0, -1);
    const byHand = rest.reduce((t, y) => t + y.available, 0) / rest.reduce((t, y) => t + y.service, 0);
    expect([used.at(-1)?.fy, r.without?.fy, (r.average as number).toFixed(4), byHand.toFixed(4)]).toEqual(['2033-34', '2033-34', '1.5353', '1.3715']); // the limit at 75% of the requirement (D-POL-86); 1.5436 and 1.3786 before it
    expect(r.without?.average).toBeCloseTo(byHand, 9);
    expect([m.avgPart, m.avgPartShort, m['reading.comfortable']]).toEqual([true, true, false]);
    const t = plainText(composeReport(c) as Composed);
    expect(t).toContain('Average DSCR without 2033-34, the last part year');
    expect(t).toContain('1.37 without 2033-34');
  });
  it('the specimens read as their figures say', () => {
    const s = conditionsOf(S) as Record<string, boolean>, l = conditionsOf(L) as Record<string, boolean>;
    expect([s.one, s.do, s.lowAbove, s.severeSafe, s.profit1, s.bepFalls, s.bepFallsEach]).toEqual([false, false, true, true, true, true, true]);
    expect([l.one, l.do, l.lowAbove, l.downShort, l.severeShort, l.profit2, l.bepOver, l.bepClearLater]).toEqual([true, true, false, true, true, true, true, true]);
  });

  it('an unknown condition stops the build, not the page', () => {
    const p = LIBRARY.find((q) => q.id === 'close')!, was = p.parts.text;
    p.parts.text = [{ when: 'noSuchThing', text: 'x' }];
    try { expect(() => composeReport(L)).toThrow(/no condition "noSuchThing"/); } finally { p.parts.text = was; }
  });
});

describe('the figures, as printed: worked a second way by hand', () => {
  const c = specimen('laundry'), r = report(L);

  it('the laundry: the first year’s sales, the interest before the first sale, the owner’s share', () => {
    // 9,000 kg at ₹38 and 4,000 kg at ₹48 a month, twelve months, at 60% of capacity.
    const sales = (9000 * 38 + 4000 * 48) * 12 * 0.6;
    expect(sales).toBe(3844800);
    const size = byPiece(c, 'summary.size')[0] as Extract<Block, { kind: 'table' | 'picture' }>;
    expect(text(size.rows[0].cells[1])).toBe((sales / 1e5).toFixed(2));
    // ₹26 lakh drawn in November 2026 at 10.5% a year, five months before the first sale in April 2027.
    const idc = 2600000 * 0.105 / 12 * 5;
    expect(idc).toBeCloseTo(113750, 6);
    expect(plainText(c)).toContain(`Interest during construction, ₹${(idc / 1e5).toFixed(2)} lakh, is paid by Farida`);
    // The owner brings what the loan does not: the cost less ₹26 lakh.
    expect(plainText(c)).toContain(`contributes ₹${((r.projectCost - 2600000) / 1e5).toFixed(2)} lakh, ${((1 - 2600000 / r.projectCost) * 100).toFixed(1)}% of the cost of project`);
  });

  it('the first instalment: its amount by the EMI formula, its month from the loan’s own months', () => {
    const i = 0.105 / 12, n = 72, emi = 2600000 * i * (1 + i) ** n / ((1 + i) ** n - 1);
    expect(Math.round(emi)).toBe(48825);
    const first = months(termsOf(L.input.loan) as LoanTerms).find((m) => m.principal > 0)!;
    expect(first.month).toBe('2027-04');
    expect(plainText(c)).toContain(`carries interest at 10.5% a year. It is repayable in 72 monthly instalments from April 2027, the first being ₹48,825`);
  });

  it('the cash for the loan: what is added back leaves nothing over, and what is owed is interest and instalments', () => {
    for (const k of [S, L]) for (const y of report(k).years.filter((v) => v.dscr !== undefined)) {
      expect(Math.abs(y.available - (y.pat + y.depreciation + y.preliminary + y.tlInterest))).toBeLessThan(0.01);
      expect(Math.abs(y.service - (y.tlInterest + y.principal))).toBeLessThan(0.01);
    }
    const t = chapter(c, 'repay').blocks.find((b) => b.piece.startsWith('table.cash-for-loan')) as Extract<Block, { kind: 'table' | 'picture' }>;
    // Profit, depreciation, interest added back; the cash; interest, instalments, owed: no other line. The laundry has no
    // preliminary expenses, and since SIM1p (D-POL-47) its interest before the first sale, 26,00,000 × 10.5/1200 × 5 =
    // 1,13,750, is in the building's and plant's cost, not written off: nothing to write off in any year, so no such line.
    expect(r.years.every((y) => y.preliminary === 0)).toBe(true);
    expect(r.idc.assets).toBeCloseTo(113750, 6);
    expect(t.rows.map((w) => [w.kind, text(w.cells[0])])).toEqual([[undefined, 'Profit after tax'], [undefined, 'Add: depreciation'],
      [undefined, 'Add: interest on term loan'], ['total', 'Cash available for debt service'], [undefined, 'Interest on term loan'], [undefined, 'Principal instalments'], ['total', 'Debt service']]);
  });

  it('A.5: each ratio’s lines add to its two sides as printed, and the ratio printed is the sum done again', () => {
    const want: Record<string, (y: ReportYear) => number | undefined> = {
      // The term loan due within a year a current liability (CONV2, D-POL-74).
      currentRatio: (y) => (y.stock + y.debtors + y.cash) / (y.wcLoan + y.creditors + y.due12),
      // On the tangible net worth (RATIOS fix 1), here the assets less what no buyer would pay for, less what is owed; the
      // term debt the term loan beyond a year and the unsecured loans (CONV2).
      debtEquity: (y) => (y.termLoan - y.due12 + y.unsecured) / (y.assets - y.preliminaryLeft - (y.unsecured + y.termLoan + y.wcLoan + y.creditors)),
      tolTnw: (y) => (y.unsecured + y.termLoan + y.wcLoan + y.creditors) / (y.assets - y.preliminaryLeft - (y.unsecured + y.termLoan + y.wcLoan + y.creditors)),
      interestCover: (y) => (y.pbt + y.tlInterest + y.wcInterest + y.guaranteeFee) / (y.tlInterest + y.wcInterest + y.guaranteeFee),
      netMarginPct: (y) => (y.pat / y.sales) * 100,
      facr: (y) => y.netBlock / y.termLoan,
      dscr: (y) => (y.dscr === undefined ? undefined : y.available / y.service),
      // RATIOS, each by a second route: the variable costs, the other side of the balance sheet, its total.
      grossMarginPct: (y) => ((y.sales - y.variable) / y.sales) * 100,
      ebitdaMarginPct: (y) => ((y.sales - y.variable - y.fixed) / y.sales) * 100,
      roce: (y) => ((y.pbt + y.tlInterest + y.wcInterest + y.guaranteeFee) / (y.assets - y.wcLoan - y.creditors - y.due12)) * 100,
      roe: (y) => (y.pat / y.netWorth) * 100,
      assetTurnover: (y) => y.sales / y.liabilities,
    };
    for (const k of [S, L]) {
      const ys = report(k).years, comp = composeReport(k) as Composed, a5 = chapter(comp, 'annexA').blocks.filter((b): b is Extract<Block, { kind: 'table' | 'picture' }> => b.kind === 'table' && !!b.name);
      expect(a5.map((b) => b.name).sort()).toEqual(Object.keys(want).sort());
      for (const b of a5) {
        const split = b.rows.findIndex((w) => w.kind === 'head'), sides = [b.rows.slice(0, split), b.rows.slice(split + 1, -1)];
        ys.forEach((y, j) => {
          for (const side of sides) {
            const lines = side.length > 1 ? side.slice(0, -1) : side, total = side[side.length - 1];
            const sum = lines.reduce((t, w) => t + rupees(text(w.cells[j + 1])), 0);
            expect(Math.abs(sum - rupees(text(total.cells[j + 1]))), `${b.name} ${y.fy}`).toBeLessThanOrEqual(lines.length * 0.5 + 0.5);
          }
          const v = want[b.name!](y), printed = text(b.rows[b.rows.length - 1].cells[j + 1]);
          if (v === undefined || !Number.isFinite(v)) expect(printed).not.toMatch(/\d/);
          else expect(printed.replace('%', '')).toBe(v.toFixed(2));
        });
      }
    }
  });
});

describe('the stress cases, worked again by hand', () => {
  const cases = SERVICE.cases as { id: string; volumePct?: number; variablePts?: number; ratePts?: number; lateMonths?: number }[];
  const [down, severe, best] = ['down', 'severe', 'best'].map((id) => cases.find((k) => k.id === id)!);
  it('worse() moves only what each case names', () => {
    expect([down.volumePct, down.variablePts, severe.volumePct, severe.ratePts, severe.lateMonths]).toEqual([-10, 2, -20, 1, 3]);
    const d = worse(L.input, down), s = worse(L.input, severe);
    expect(d.products?.map((p) => p.unitsMonth)).toEqual([8100, 3600]);
    expect(d.variablePct).toBe(42);
    expect([d.loan.ratePct, d.monthsToStart]).toEqual([10.5, 5]);
    expect(s.products?.map((p) => p.unitsMonth)).toEqual([7200, 3200]);
    expect([s.loan.ratePct, s.wcRatePct, s.monthsToStart, s.loan.moratoriumMonths, s.variablePct]).toEqual([11.5, (L.input.wcRatePct as number) + 1, 8, 8, 40]);
    // TIERS, the Professional report's better case, by hand: 9,000 and 4,000 a month at full running, a tenth more; materials
    // and the like 40% of sales, two points less.
    const b = worse(L.input, best);
    expect(b.products?.map((p) => p.unitsMonth)).toEqual([9900, 4400]);
    expect([b.variablePct, b.loan.ratePct, b.monthsToStart]).toEqual([38, 10.5, 5]);
  });

  it('Chapter 9 prints the report worked again from the case’s facts, set by hand', () => {
    const byHand = {
      ...L.input, products: L.input.products?.map((p) => ({ ...p, unitsMonth: (p.unitsMonth as number) * 0.8 })),
      loan: { ...withHoliday(L.input, 8).loan, ratePct: 11.5 }, wcRatePct: (L.input.wcRatePct as number) + 1, monthsToStart: 8,
    };
    const r = projectReport(byHand) as Report;
    const t = chapter(specimen('laundry'), 'cases').blocks.find((b) => b.piece.startsWith('table.cases')) as Extract<Block, { kind: 'table' | 'picture' }>;
    const row = t.rows[2];
    expect(text(row.cells[1])).toBe(`${r.lowest!.dscr.toFixed(2)} ${r.lowest!.fy}`);
    expect(text(row.cells[3])).toBe(`${(r.cashShort!.need / 1e5).toFixed(2)} deficit, first in ${r.cashShort!.first}`);
    expect(r.years.length).toBe(report(L).years.length + 1);
  });
});

describe('the trade packs (LIB2)', () => {
  const both = (t: string) => t.replace(/\[(!?[\w.]+)\?([^[\]|]*)(?:\|([^[\]]*))?\]/g, '$2 $3');
  it('hold no figure, name only conditions that exist, and tie every paper to a dated source', () => {
    expect(Object.keys(TRADES).sort()).toEqual(['corrugated-boxes', 'garments', 'laundry', 'roasted-snacks']);
    for (const p of Object.values(TRADES)) {
      for (const t of packWords(p)) expect(digitIn(both(t)), `${p.id}: ${t}`).toBe(false);
      for (const ph of Object.values(p.parts)) if (typeof ph !== 'string') for (const v of ph) for (const c of [v.when ?? []].flat()) expect(CONDITION_IDS, `${p.id}: ${c}`).toContain(c.replace(/^!/, ''));
      const ids = new Set(p.sources.map((x) => x.id));
      for (const x of p.papers) expect(ids.has(x.source), `${p.id}: ${x.what}`).toBe(true);
      for (const x of p.sources) expect(x.date, `${p.id}: ${x.id}`).toMatch(/^\d{4}/);
      expect(p.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.process.length).toBeGreaterThan(2);
      expect(p.kind === 'do').toBe(p.group === 'services');
    }
  });

  it('write the trade into chapters 2, 3, 4 and 10, said as how such units usually run', () => {
    for (const id of ['snacks', 'boxes', 'laundry'] as const) {
      const c = specimen(id), used = c.used.map((u) => u.split('@')[0]);
      for (const piece of ['pack.trade', 'pack.buyers', 'pack.terms', 'pack.usual', 'table.trade-papers']) expect(used, `${id}: ${piece}`).toContain(piece);
      expect(byPiece(c, 'pack.trade')[0]).toMatchObject({ kind: 'para' });
      expect(chapter(c, 'what').blocks.some((b) => b.piece.startsWith('pack.trade@'))).toBe(true);
      expect(chapter(c, 'unit').blocks.some((b) => b.piece.startsWith('table.trade-papers@'))).toBe(true);
      expect(text(byPiece(c, 'pack.usual')[0].kind === 'para' ? (byPiece(c, 'pack.usual')[0] as { spans: Span[] }).spans : [])).toMatch(/usually/);
    }
  });

  it('list only the usual risks the borrower has not named', () => {
    const risks = (c: Composed) => byPiece(c, 'pack.risks').flatMap((b) => (b.kind === 'list' ? b.items.map((i) => text(i.spans)) : []));
    expect(risks(specimen('snacks'))).toEqual([]);
    const box = risks(specimen('boxes'));
    expect(box.map((t) => t.split('. Early indicator')[0])).toEqual(['Damp weakens stock and boxes in the rains']);
    // Take the borrower's paper risk away: the pack's own comes back, with its first sign.
    const without = composeReport({ ...B, story: { ...B.story, risks: B.story.risks.filter((k) => !/paper/i.test(k.risk)) } }) as Composed;
    expect(risks(without)[0]).toBe('Kraft paper costs more. Early indicator: mills raising paper prices month after month.');
    // A pack's word is named only from the start of a word: "training" and "drain" do not name the rains (LIB2 review).
    const told = (risk: string) => composeReport({ ...B, story: { ...B.story, risks: [...B.story.risks, { ...B.story.risks[0], risk, hits: 'Output', sign: 'Slow work' }] } }) as Composed;
    expect(risks(told('New hands need training; the drain by the shed blocks')).map((t) => t.split('. Early indicator')[0])).toEqual(['Damp weakens stock and boxes in the rains']);
    expect(risks(told('Rains soften the stored paper'))).toEqual([]);
  });

  it('choose the expansion variant for a business already selling, the new-unit one otherwise', () => {
    const fresh = specimen('snacks'), grown = composeReport({ ...S, input: { ...S.input, salesBy: 'expansion', sales: 4000000, salesGrowthPct: 5, running: [] } }) as Composed;
    const trade = (c: Composed) => text((byPiece(c, 'pack.trade')[0] as { spans: Span[] }).spans);
    expect(trade(fresh)).toMatch(/^Roasted and fried snacks are among the commonest first food units/);
    expect(trade(grown)).toMatch(/^Roasted and fried snacks are a line a food unit can add/);
  });

  it('a report with no pack prints none of the trade’s words, and misses nothing', () => {
    const c = composeReport({ ...B, trade: { rules: B.trade.rules } }) as Composed;
    expect(c.used.filter((u) => /^(pack\.|table\.trade-papers)/.test(u))).toEqual([]);
    expect(c.missing).toEqual([]);
  });

  it('the box plant: its figures are the engine’s, worked a second way from its inputs (rule 15)', () => {
    const r = report(B), y = r.years[0];
    // By hand: 20,000 kg at ₹50 and 10,000 kg at ₹56 a month at full running = ₹15,60,000; the first year runs twelve
    // months at the plan's first-year use (60%): ₹1,12,32,000.
    expect(20000 * 50 + 10000 * 56).toBe(1560000);
    expect(Math.round(1560000 * 12 * 0.6)).toBe(11232000);
    expect(y.sales).toBeCloseTo(11232000, 0);
    // Materials at 68% of sales; fixed costs ₹1.6 lakh a month.
    expect(y.variable).toBeCloseTo(11232000 * 0.68, 0);
    expect(y.fixed).toBeCloseTo(160000 * 12, 0);
  });
});


describe('chapter 8’s ratios, year by year (RATIOS)', () => {
  it('every ratio under its group, its figures the engine’s, its verdict as the check reads it, a dash with its reason', () => {
    for (const k of [S, L]) {
      const r = report(k), c = composeReport(k) as Composed;
      const t = chapter(c, 'repay').blocks.find((b) => b.piece.startsWith('table.ratios@')) as Extract<Block, { kind: 'table' | 'picture' }>;
      const heads = t.rows.filter((w) => w.kind === 'head').map((w) => text(w.cells[0]));
      expect(heads).toEqual(['Solvency and liquidity', 'Profitability and efficiency', 'Break-even']);
      expect(t.head.map((h) => text(h))).toEqual(['Ratio', ...r.years.map((y) => y.fy)]);
      const row = (label: string) => t.rows.find((w) => text(w.cells[0]).startsWith(`${label} `))!;
      // The figures are the year's own, worked here again from its lines.
      r.years.forEach((y, j) => {
        expect(text(row('Gross margin').cells[j + 1])).toBe(`${(((y.sales - y.variable) / y.sales) * 100).toFixed(1)}%`);
        expect(text(row('Debtor days').cells[j + 1])).toBe(`${Math.round((y.debtors / (y.books.debtorBase)) * 365)} days`);
        const cr = (y.stock + y.debtors + y.cash) / (y.wcLoan + y.creditors + y.due12);
        expect(text(row('Current ratio').cells[j + 1]).replace('↓ ', '')).toMatch(new RegExp(`^${cr.toFixed(2)}`));
      });
      // Under each name, how it reads: the verdict, and the usual level where lenders set one.
      for (const w of t.rows.filter((v) => !v.kind)) expect(lines(w.cells[0])[1]).toMatch(/^(Meets|Near|Falls short)(, benchmark [≥≤] \d+\.\d\d)$|^(Rising|Falling|Steady|Up and down|One year)$/);
      // CONV2: the term loan due within a year counts, so the verdict follows the case; the benchmark is said either way.
      expect(lines(row('Current ratio').cells[0])[1]).toMatch(/, benchmark ≥ 1\.10$/);
      expect(lines(row('TOL/TNW').cells[0])[1]).toMatch(/, benchmark ≤ /);
      expect(plainText(c)).not.toMatch(/undefined|NaN/);
    }
    // The laundry's first full year (sales from April 2027), by hand: sales (9,000 × 38 + 4,000 × 48) × 12 × 60% =
    // 38,44,800, PBDIT 38,44,800 × 60% − 15,60,000 = 7,46,880; the interest before sales, 1,13,750, in the cost of the
    // building and plant, 4 and 30 of 34 lakh (SIM1p): 4,13,382.35 and 31,00,367.65, depreciation 41,338.24 + 4,65,055.15 =
    // 5,06,393.38, nothing written off; term loan interest month by month on the EMI of 48,825.32, 2,57,493.53; the limit's
    // 2,37,008.22 (75% of the requirement, 30 days of the sales: 3,16,010.96) × 10.5% = 24,885.86. Profit before tax
    // 7,46,880 − 5,06,393.38 − 2,57,493.53 − 24,885.86 = −41,892.77;
    // interest cover (−41,892.77 + 2,82,379.39) ÷ 2,82,379.39 = 0.8516 (0.84 when the 1,13,750 was written off over five
    // years beside 4,90,000 of depreciation), and a DSCR of (7,46,880 − 24,885.86) ÷ (12 × 48,825.32) = 1.23, no tax:
    // both under their levels, as the check reads them.
    const t = chapter(composeReport(L) as Composed, 'repay').blocks.find((b) => b.piece.startsWith('table.ratios@')) as Extract<Block, { kind: 'table' | 'picture' }>;
    const row = (label: string) => t.rows.find((w) => text(w.cells[0]).startsWith(`${label} `))!;
    expect(lines(row('Interest cover').cells[0])[1]).toBe('Falls short, benchmark ≥ 1.50');
    expect(text(row('Interest cover').cells[1])).toBe('↓ 0.85');
    expect(lines(row('DSCR').cells[0])[1]).toBe('Near, benchmark ≥ 1.25');
    expect(text(row('DSCR').cells[1])).toBe('↓ 1.23');
    // 2028-29: the limit grows with the sales it funds (CONV3), its interest 24,885.86 × 70 ÷ 60 = 29,033.51; no tax, so
    // (10,53,360 − 29,033.51) ÷ 5,85,903.86 = 1.7483 (1.7549 on the limit before D-POL-86).
    expect(text(row('DSCR').cells[2])).toBe('1.75');
  });
  it('a year with its term loan repaid shows a dash and says why', () => {
    const c = composeReport(L) as Composed, r = report(L);
    const t = chapter(c, 'repay').blocks.find((b) => b.piece.startsWith('table.ratios@')) as Extract<Block, { kind: 'table' | 'picture' }>;
    const facr = t.rows.find((w) => text(w.cells[0]).startsWith('Fixed-asset cover'))!;
    const repaid = r.years.findIndex((y) => y.termLoan < 0.5);
    expect(repaid).toBeGreaterThan(0); // the laundry's loan ends inside its six years
    expect(text(facr.cells[repaid + 1])).toBe('–');
    expect(lines(facr.cells[0])).toContain('– term loan repaid');
    expect(text(facr.cells[repaid])).not.toBe('–');
  });
});

describe('the levels of report (TIERS): one engine, each level choosing its chapters', () => {
  const ids = (c: Composed) => c.chapters.map((h) => h.id);
  const byNo = new Map(STANDARD.chapters.map((h) => [h.no, h.id]));
  const at = (c: ComposeInput, level: 'basic' | 'advanced' | 'professional') => composeReport({ ...c, level }) as Composed;
  const specimens = [['snacks', S], ['boxes', B], ['laundry', L]] as const;
  // D-DOC-41: the specimens' twelve months print alike, so their months are not printed. A moratorium that runs three
  // months past the first sale makes the months differ, and the chapter prints.
  const dipped = (id: 'snacks' | 'boxes' | 'laundry') => specimenInput(id, { ...SPECIMEN_STATES[id], loan: { ...SPECIMEN_STATES[id].loan, moratoriumMonths: '8' } });

  it.each(specimens)('%s: each level composes, numbered from 1 in order, the annexes keeping their letters', (_, c) => {
    for (const level of ['basic', 'advanced', 'professional'] as const) {
      const k = at(c, level);
      expect('chapters' in k, level).toBe(true);
      const nos = k.chapters.map((h) => h.no), numbered = nos.filter((n) => /^\d+$/.test(n));
      expect(numbered, level).toEqual(numbered.map((_, i) => String(i + 1)));
      expect(nos.filter((n) => !/^\d+$/.test(n)), level).toEqual(['A', 'B']);
      // A reference in the words names a chapter this level prints, by the number it prints.
      const t = plainText(k);
      for (const [, n] of t.matchAll(/Chapter (\d+)/g)) expect(numbered, `${level}: Chapter ${n}`).toContain(n);
      expect(t, level).not.toMatch(/[{}[\]]|undefined|NaN|Infinity/);
      expect(t.match(FACTORY_WORDS), level).toBeNull();
    }
  });

  it.each(specimens)('%s: Advanced is the standard form as it stood; Basic leaves out the unit, the timeline and the cases; Professional adds the months after chapter 8 where a month differs', (name, c) => {
    const p = at(c, 'advanced'), b = at(c, 'basic'), a = at(c, 'professional');
    expect(p).toEqual(composeReport(c));
    expect(ids(b)).toEqual(ids(p).filter((id) => !['unit', 'timeline', 'cases'].includes(id)));
    // Twelve months alike, cash left in each: the year's own figures say it, so the months are not printed.
    const fy = firstYearMonthly(c.input, report(c)) as FirstYear, lakh = (v: number) => (v / 1e5).toFixed(2);
    expect(new Set(fy.months.map((m) => [m.sales, m.costs, m.left].map(lakh).join())).size, name).toBe(1);
    expect(fy.short).toHaveLength(0);
    expect(ids(a)).toEqual(ids(p));
    const d = dipped(name), dp = at(d, 'advanced'), da = at(d, 'professional');
    expect(new Set((firstYearMonthly(d.input, report(d)) as FirstYear).months.map((m) => lakh(m.left))).size, name).toBeGreaterThan(1);
    expect(ids(da)).toEqual([...ids(dp).slice(0, ids(dp).indexOf('repay') + 1), 'monthly', ...ids(dp).slice(ids(dp).indexOf('repay') + 1)]);
    expect(blocks(b).some((x) => x.piece.startsWith('table.ratios@'))).toBe(false);
    expect(blocks(p).some((x) => x.piece.startsWith('table.facilities@') || x.piece.startsWith('table.milestones@'))).toBe(false);
    expect(byPiece(a, 'table.facilities')).toHaveLength(1);
    expect(byPiece(a, 'table.milestones')).toHaveLength(1);
    // The figures are the same at every level: the cover's DSCR reads alike.
    expect(text((b.cover.find((x) => x.kind === 'facts') as Extract<Block, { kind: 'facts' }>)?.rows.flat().flat())).toBe(text((p.cover.find((x) => x.kind === 'facts') as Extract<Block, { kind: 'facts' }>)?.rows.flat().flat()));
  });

  it.each(specimens)('%s: each of the nine questions a lender asks is still answered at every level', (_, c) => {
    for (const level of ['basic', 'advanced', 'professional'] as const) {
      const k = at(c, level);
      for (const q of STANDARD.accept) {
        const here = q.chapters.map((no) => byNo.get(no) as string).filter((id) => ids(k).includes(id));
        expect(here.length, `${level}: ${q.q}`).toBeGreaterThan(0);
        for (const id of here) expect(chapter(k, id).blocks.length, `${level}: ${q.q} (${id})`).toBeGreaterThan(0);
      }
    }
  });

  it.each(specimens)('%s: the better case is worked only at Professional, beside the worse ones', (_, c) => {
    const cases = (k: Composed) => chapter(k, 'cases').blocks.find((x) => x.piece.startsWith('table.cases')) as Extract<Block, { kind: 'table' | 'picture' }>;
    const names = (k: Composed) => cases(k).rows.map((w) => text(w.cells[0])).join('|');
    expect(names(at(c, 'advanced'))).not.toMatch(/Favourable case/);
    expect(names(at(c, 'professional'))).toMatch(/Favourable case/);
    expect(cases(at(c, 'professional')).rows.length).toBe(cases(at(c, 'advanced')).rows.length + 1);
    expect(text(chapter(at(c, 'professional'), 'cases').title)).toMatch(/better and worse cases/);
    expect(text(chapter(at(c, 'advanced'), 'cases').title)).not.toMatch(/better/);
  });

  it.each(specimens)('%s: the month table and its picture print the engine’s months, in lakh', (name) => {
    const c = dipped(name), a = at(c, 'professional'), m = firstYearMonthly(c.input, report(c));
    expect('months' in m).toBe(true);
    const fy = m as FirstYear, lk = (v: number) => `${v < -500 ? '−' : ''}${(Math.abs(v) / 1e5).toFixed(2)}`;
    const t = byPiece(a, 'table.months')[0] as Extract<Block, { kind: 'table' | 'picture' }>, pic = byPiece(a, 'picture.months-cover')[0] as Extract<Block, { kind: 'table' | 'picture' }>;
    expect(t.rows).toHaveLength(fy.months.length + 1);
    fy.months.forEach((q, i) => {
      expect(t.rows[i].cells.slice(1).map(text)).toEqual([q.sales, q.costs, q.pbdit, q.finance, q.repaid, q.left, q.total].map(lk));
      expect(text(pic.rows[0].cells[i + 1])).toBe(lk(q.cash));
      expect(text(pic.rows[1].cells[i + 1])).toBe(lk(q.due));
    });
    expect(t.rows.at(-1)!.cells.slice(1, 7).map(text)).toEqual([fy.sum.sales, fy.sum.costs, fy.sum.pbdit, fy.sum.finance, fy.sum.repaid, fy.sum.left].map(lk));
    // A second way: the year's line adds up by its columns, as the months do.
    expect(Math.abs(fy.sum.sales - fy.sum.costs - fy.sum.finance - fy.sum.repaid - fy.sum.left)).toBeLessThan(0.01);
    expect(text(byPiece(a, 'reading.monthly')[0].kind === 'para' ? (byPiece(a, 'reading.monthly')[0] as Extract<Block, { kind: 'para' }>).spans : [])).toMatch(/^(Cash available covers debt service in every month|In |The cumulative surplus)/);
  });

  it('the laundry with a fifth of its sales: months short, and the least in hand said with its month', () => {
    const c: ComposeInput = { ...L, level: 'professional', input: worse(L.input, { volumePct: -80 }) };
    const fy = firstYearMonthly(c.input, report(c)) as FirstYear, k = composeReport(c) as Composed;
    expect(fy.short.length).toBe(12);
    const said = text((byPiece(k, 'reading.monthly')[0] as Extract<Block, { kind: 'para' }>).spans);
    expect(fy.lowest.total).toBeLessThan(0);
    expect(said).toContain(`${(Math.abs(fy.lowest.total) / 1e5).toFixed(2)}`);
    expect(said).toMatch(/As it is negative/);
    expect(text((byPiece(k, 'picture.months-cover')[0] as Extract<Block, { kind: 'table' | 'picture' }>).title)).toBe('Cash available for debt service falls short in twelve months');
  });

  it('each loan and limit, and the dates that matter, from the report’s own terms', () => {
    const k = at(L, 'professional'), r = report(L), f = byPiece(k, 'table.facilities')[0] as Extract<Block, { kind: 'table' | 'picture' }>;
    const loan = f.rows.find((w) => text(w.cells[0]) === 'Proposed term loan')!;
    expect(text(loan.cells[1])).toBe((r.exposure.termLoan / 1e5).toFixed(2)); // as sanctioned; the moratorium's interest has its own line (UX-93)
    expect(text(loan.cells[3])).toMatch(new RegExp(`^${emisOf(L.input.loan)} (monthly|quarterly) instalments from `));
    const d = byPiece(k, 'table.milestones')[0] as Extract<Block, { kind: 'table' | 'picture' }>, whats = d.rows.map((w) => text(w.cells[1]));
    expect(whats[0]).toBe('First disbursement of term loan');
    expect(whats).toEqual(expect.arrayContaining(['Commencement of sales', 'First instalment', 'Term loan repaid in full']));
  });
});
