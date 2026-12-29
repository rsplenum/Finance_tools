/**
 * Gate 1C and Gate 2 (Rahul, 28-12-2026): the five answer pages and the files crawlers read. Each figure the pages print is
 * worked here a second time from the typed facts, apart from the engine: the ratios by plain division, the EMI by paying a
 * loan down month by month, the working capital limits from the days. The built HTML is held to its structured data by
 * scripts/seo-guard.mjs (rule e).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { payload } from '../scripts/indexnow-ping.mjs';
import { LEAKS } from '../scripts/seo-guard.mjs';
import { dscrExcel } from '../site/src/guide/dscr-excel';
import { dscrGuides } from '../site/src/guide/dscr-guides';
import { reportGuides, ruleBenchProblems } from '../site/src/guide/report-guides';
import { rulePage, rulePages } from '../site/src/guide/rule-pages';
import { NORMS_VARY } from '../site/src/guide/source-words';
import { cellFlow, evenWidths, share } from '../site/src/guide/whole-cols';
import { ruleData } from '../site/src/seo';
import { schedule } from './hand-dscr';

const inr = (n: number) => Math.round(n).toLocaleString('en-IN');
const page = (path: string) => { const p = rulePage(path); if (!p) throw new Error(`no page ${path}`); return p; };
const table = (path: string, id: string) => { const t = page(path).tables.find((x) => x.id === id); if (!t) throw new Error(`no table ${id}`); return t.rows.map((r) => r.cells); };
const bench = (path: string) => page(path).bench.table.rows.map((r) => r.cells);
const words = (s: string) => s.trim().split(/\s+/).length;

describe('the answer pages', () => {
  it('are the fifteen rule pages, each with a direct answer of 45 to 80 words, a table to tap and its questions', () => {
    expect(rulePages().map((p) => p.path)).toEqual(['/dscr/iscr/', '/cma/working-capital/', '/eligibility/loan-against-property/', '/dscr/gross-and-net/',
      '/project-report/mudra/', '/project-report/cgtmse/', '/project-report/pmegp/', '/project-report/msme-loan/', '/repayment-schedule/term-loan-emi/', '/repayment-schedule/business-loan-emi/', '/project-report/pmfme/',
      '/repayment-schedule/prepayment/', '/dscr/average-or-lowest/', '/eligibility/by-salary/', '/break-even/']);
    for (const p of [...rulePages(), { path: '/dscr/excel/', ...dscrExcel() }]) {
      expect(words(p.answer), `${p.path}: ${p.answer}`).toBeGreaterThanOrEqual(45);
      expect(words(p.answer), `${p.path}: ${p.answer}`).toBeLessThanOrEqual(80);
      expect(p.faqs.length, p.path).toBeGreaterThanOrEqual(3);
      for (const f of p.faqs) expect(f.q, p.path).toMatch(/\?$/);
    }
    for (const p of rulePages()) {
      expect(ruleBenchProblems(p.bench), p.path).toEqual([]);
      for (const t of p.tables) for (const r of t.rows) expect(r.cells.length, `${p.path} ${t.id}`).toBe(t.cols.length);
    }
  });
  it('mark up the very strings they print', () => {
    const p = page('/dscr/iscr/'), g = ruleData('https://arthaganit.com/', { path: p.path, name: 'ISCR', answer: p.answer, hub: { name: 'DSCR statement', href: '/dscr/' }, calc: p.calc, faqs: p.faqs })['@graph'] as Record<string, any>[];
    expect(g.map((x) => x['@type'])).toEqual(['WebPage', 'BreadcrumbList', 'WebApplication', 'FAQPage']);
    expect([g[0].description, g[0].url, g[2].name]).toEqual([p.answer, 'https://arthaganit.com/dscr/iscr/', p.calc]);
    expect(g[3].mainEntity.map((q: any) => ({ q: q.name, a: q.acceptedAnswer.text }))).toEqual(p.faqs);
  });
});

describe('what a page says of its source (UX-101.1)', () => {
  it('is plain banking words on every guide, with no note to ourselves', () => {
    // The guides' own words (a guide also carries its case's statement whole, with the data's own notes, which no page prints: seo-guard reads the pages).
    const all = JSON.stringify([rulePages(), { ...dscrExcel(), c: 0, p: 0 }, dscrGuides().map((g) => [g.answer, g.blocks]), reportGuides().map((g) => [g.source, g.description, g.blocks.map((b) => [b.head, b.text, b.table])])]);
    for (const re of LEAKS) expect(all.match(re)?.[0], String(re)).toBeUndefined();
    for (const p of ['/dscr/iscr/', '/eligibility/loan-against-property/']) expect(page(p).source, p).toContain(NORMS_VARY);
  });
});

describe('a wide table shows whole columns (UX-101.2, whole-cols.ts)', () => {
  it('as many columns as hold the widest figure share the room, so the edge falls on a column’s edge', () => {
    // By hand: 356 px less a 168 px label is 188; figures 93 px wide: two columns of 94. At 326 px, 158 left: one alone.
    expect(share(188, 93, 9)).toEqual({ n: 2, width: 94 });
    expect(share(158, 93, 9)).toEqual({ n: 1, width: 158 });
    expect(share(300, 40, 3)).toEqual({ n: 3, width: 100 });
  });
  it('a table at its closest widens its tightest gaps first, and never narrows a column (UX-106)', () => {
    // By hand: 356 px less an 80 px label leaves 276. Figures 60, 50, 50 and 40 wide under heads of 65, 60, 55 and 60:
    // the last head's 60 already gives 20; the other three share 276 - 60 - 160 = 56, 18.67 each.
    evenWidths(356, 80, [65, 60, 55, 60], [60, 50, 50, 40]).forEach((w, i) => expect(w).toBeCloseTo([78.67, 68.67, 68.67, 60][i], 1));
    expect(evenWidths(300, 80, [75, 65, 62, 58], [60, 50, 50, 40])).toEqual([75, 65, 62, 58]);
  });
  it('words wrap in their cell and a figure never does', () => {
    expect(['Lowest year and average', '₹1,12,34,567', '₹70,00,000 (80%)'].map(cellFlow)).toEqual(['min-w-24 sm:min-w-28', 'whitespace-nowrap', 'sm:whitespace-nowrap']);
  });
  it('every guide table that scrolls is measured', () => {
    for (const f of ['guide/RuleWorkbench.astro', 'guide/RuleTables.astro', 'guide/SchemePage.astro', 'guide/FormatShowcase.astro', 'pages/dscr/[guide].astro', 'pages/dscr/excel/index.astro', 'pages/samples/cma-data/index.astro']) {
      const src = readFileSync(`site/src/${f}`, 'utf8').replace(/<div[^\n]*role="tablist"[^\n]*/g, '');
      for (const l of src.split('\n').filter((x) => /<div [^\n]*overflow-x-auto/.test(x))) expect(l, f).toContain('data-whole-cols');
    }
  });
});

describe('/dscr/iscr/', () => {
  // By hand: PBDIT 48 lakh, depreciation 8, interest 15: EBIT 40, taxable 25, tax 31.2% = 7.8; cash 48 − 7.8 = 40.2 lakh.
  const PBDIT = 4800000, INTEREST = 1500000, TAX = (PBDIT - 800000 - INTEREST) * 0.312, CASH = PBDIT - TAX;
  it('five amounts of principal: the ISCR stands at 3.20 while the DSCR falls', () => {
    expect(TAX).toBe(780000);
    expect(bench('/dscr/iscr/')).toEqual([500000, 1100000, 1700000, 2220000, 2800000].map((p) => [inr(p), '15,00,000', (PBDIT / INTEREST).toFixed(2), (CASH / (INTEREST + p)).toFixed(2)]));
    expect(bench('/dscr/iscr/').map((r) => r[3])).toEqual(['2.01', '1.55', '1.26', '1.08', '0.93']);
  });
  it('the year side by side passes the ISCR and misses the DSCR', () => {
    const rows = Object.fromEntries(table('/dscr/iscr/', 'worked').map(([a, ...b]) => [a, b]));
    expect(rows['Less income tax at 31.2%'][1]).toBe(inr(TAX));
    expect(rows['Cash counted']).toEqual(['48,00,000', inr(CASH)]);
    expect(rows['Due in the year']).toEqual(['15,00,000', inr(INTEREST + 2220000)]);
    expect(rows.Ratio).toEqual(['3.20', '1.08']);
    expect(rows.Result).toEqual(['Passes', 'Falls short']);
    expect(table('/dscr/iscr/', 'formulas').map((r) => r[2])).toEqual(['₹48 lakh ÷ ₹15 lakh = 3.20', `₹40 lakh ÷ ₹15 lakh = ${(4000000 / INTEREST).toFixed(2)}`, '₹40.2 lakh ÷ ₹37.2 lakh = 1.08']);
    expect(page('/dscr/iscr/').tables[1].text).toContain(`leaves only ₹${inr(CASH - INTEREST - 2220000)}.`);
  });
});

describe('/dscr/gross-and-net/', () => {
  it('falls step by step, each item worked by hand', () => {
    let cash = 4200000 + 300000, due = 2500000;
    const want = [['Gross DSCR', (cash / due).toFixed(2), 'Nil', inr(cash)]];
    for (const [name, off, owed] of [['Without other income', 300000, 0], ['After income tax', 624000, 0], ['After drawings', 600000, 0], ['With existing EMIs', 0, 300000]] as const) {
      cash -= off; due += owed;
      want.push([name, (cash / due).toFixed(2), inr(off || owed), inr(cash)]);
    }
    expect(bench('/dscr/gross-and-net/')).toEqual(want);
    // The last step raises the instalments, not the cash: the words above the table say from what to what.
    expect(page('/dscr/gross-and-net/').bench.text).toContain(`The instalments due are ₹${inr(due - 300000)}; with existing EMIs, they are ₹${inr(due)}.`);
    expect(want.map((r) => r[1])).toEqual(['1.80', '1.68', '1.43', '1.19', '1.06']);
    expect(table('/dscr/gross-and-net/', 'levels')).toEqual([['Average over the loan', '1.50', '1.80', '1.06'], ['Lowest single year', '1.25', '1.80', '1.06']]);
  });
  it('the drawings’ own fall in the questions is the drawings ÷ the instalments', () => {
    expect(page('/dscr/gross-and-net/').faqs[2].a).toContain(`by ${(600000 / 2500000).toFixed(2)}.`);
  });
});

describe('/cma/working-capital/', () => {
  // By hand: sales 2.4 crore, cost 80%; stock 60 days and creditors 30 of the cost, debtors 45 days of the sales.
  const SALES = 24000000, COST = SALES * 0.8, stock = Math.round(COST * 60 / 365), debtors = Math.round(SALES * 45 / 365), creditors = Math.round(COST * 30 / 365);
  const assets = stock + debtors, gap = assets - creditors, margin = Math.round(assets * 0.25);
  it('both methods on the distributor', () => {
    expect(table('/cma/working-capital/', 'worked')).toEqual([
      ['Working capital requirement', inr(SALES * 0.25), inr(gap)], ['Less margin money', inr(SALES * 0.05), inr(margin)], ['Limit', inr(SALES * 0.2), inr(gap - margin)],
      ['Current ratio, limit fully drawn', (assets / (creditors + SALES * 0.2)).toFixed(2), (assets / (creditors + gap - margin)).toFixed(2)]]);
    expect([inr(SALES * 0.2), inr(gap - margin)]).toEqual(['48,00,000', '30,08,219']);
    expect(page('/cma/working-capital/').tables[1].note).toContain(`₹${inr(SALES * 0.2 - gap)} more than the working capital gap of ₹${inr(gap)}`);
  });
  it('each kind of business, from its own row’s days', () => {
    const rows = page('/cma/working-capital/').bench.table.rows;
    expect(rows).toHaveLength(5);
    for (const r of rows) {
      const s = r.snap!.set as Record<string, number>, cost = s.sales * s.costPct / 100, d = (base: number, days: number) => Math.round(base * days / 365);
      const own = d(cost, s.stockDays) + d(s.sales, s.debtorDays), need = own - d(cost, s.creditorDays), m = Math.round(own * 0.25);
      expect(r.cells.slice(1), r.cells[0]).toEqual([s.sales * 0.25 > 50000000 ? 'Above ₹5 crore' : inr(s.sales * 0.2), inr(Math.max(0, need - m)), inr(m), inr(s.sales), String(s.stockDays + s.debtorDays - s.creditorDays).replace('-', '−')]);
    }
  });
});

describe('/eligibility/loan-against-property/', () => {
  // The EMI apart from the engine: the one instalment that pays a loan down to nil, found by halving, month by month.
  const paid = (loan: number, rate: number, months: number) => {
    const left = (e: number) => { let b = loan; for (let k = 0; k < months; k++) b += b * rate / 1200 - e; return b; };
    let lo = loan / months, hi = loan;
    for (let k = 0; k < 90; k++) { const mid = (lo + hi) / 2; if (left(mid) > 0) lo = mid; else hi = mid; }
    return Math.ceil(hi - 1e-6); // the EMI is charged in whole rupees, rounded up
  };
  /** The interest paid: each month's on what is left, the last instalment clearing the loan. */
  const interest = (loan: number, rate: number, e: number) => { let b = loan, sum = 0; while (b > 0) { const i = b * rate / 1200; sum += i; b = b + i <= e ? 0 : b + i - e; } return sum; };
  const INCOME = (2400000 + 150000 - 420000) / 12, ROOM = INCOME * 0.6 - 20000, CAP = 12000000 * 0.6;
  it('five tenures: the EMI, the interest, and the lower of the property’s limit and the income’s', () => {
    const rows = bench('/eligibility/loan-against-property/');
    expect(ROOM).toBe(86500);
    expect(rows).toEqual([5, 7, 10, 12, 15].map((y) => {
      const e = paid(7000000, 10, y * 12), one = paid(1000000000, 10, y * 12) / 1000000000, carries = Math.floor(ROOM / one / 1000) * 1000;
      return [String(y), inr(e), inr(interest(7000000, 10, e)), inr(Math.min(CAP, carries)), inr(carries)];
    }));
    expect(rows[4]).toEqual(['15', '75,223', '65,39,874', '72,00,000', '80,49,000']);
  });
  it('the EMI at four rates and three tenures', () => {
    expect(table('/eligibility/loan-against-property/', 'rates')).toEqual([9, 10, 11, 12].map((r) => [String(r), ...[5, 10, 15].map((y) => inr(paid(7000000, r, y * 12)))]));
  });
  it('ten years in place of fifteen, as the questions say it', () => {
    const a = paid(7000000, 10, 180), b = paid(7000000, 10, 120);
    expect(page('/eligibility/loan-against-property/').faqs[2].a).toBe(`It costs less. Over 10 years in place of 15, the example pays ₹${inr(interest(7000000, 10, a) - interest(7000000, 10, b))} less interest, and its EMI rises by ₹${inr(b - a)} per month.`);
  });
});

describe('/dscr/excel/', () => {
  const LOAN = schedule(3000000, 10.5, 2026, 11, 60);
  it('its key formulas give the figures beside them', () => {
    const { keys } = dscrExcel(), row = Object.fromEntries(keys.rows.map((r) => [r.cells[0], r.cells]));
    expect(Object.keys(row)).toEqual(['Cash available', 'Debt service', 'DSCR', 'Check', 'Average DSCR', 'Lowest DSCR']);
    const n = (s: string) => Number(s.replace(/[₹,]/g, ''));
    expect((n(row['Cash available'][3]) / n(row['Debt service'][3])).toFixed(2)).toBe(row.DSCR[3]);
    expect([row.Check[1], row.Check[3]]).toEqual(['=C9-C2+C7', '0']);
  });
  it('the CUMIPMT interest it quotes is instalments 6 to 17 of the loan, paid down by hand', () => {
    const said = dscrExcel().faqs.map((f) => f.a).join('\n');
    expect(said).toContain('CUMIPMT');
    expect(said).toContain(`₹${inr(LOAN.fy.get('2027-28')!.i)}`);
    let bal = 3000000, sum = 0;
    for (let k = 1; k <= 17; k++) { const i = bal * 0.105 / 12; if (k >= 6) sum += i; bal -= LOAN.emi - i; }
    expect(inr(sum)).toBe('2,70,826');
  });
});

describe('robots.txt and IndexNow', () => {
  const robots = readFileSync('site/public/robots.txt', 'utf8');
  const BOTS = ['*', 'Googlebot', 'Google-Extended', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
    'Applebot', 'Applebot-Extended', 'Meta-WebIndexer', 'DuckAssistBot'];
  it('allows every crawler Rahul named, keeps two private paths from each, and holds only the standard’s lines', () => {
    const lines = robots.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    for (const l of lines) expect(l).toMatch(/^(User-agent|Allow|Disallow|Sitemap): \S+$/);
    const groups = new Map<string, string[]>(); let names: string[] = [], open = false;
    for (const l of lines) {
      const [k, v] = l.split(': ');
      if (k === 'Sitemap') continue;
      if (k === 'User-agent') { if (!open) names = []; names.push(v); groups.set(v, []); open = true; } else { open = false; for (const n of names) groups.get(n)!.push(l); }
    }
    expect([...groups.keys()].sort()).toEqual([...BOTS].sort());
    for (const [bot, rules] of groups) expect(rules.sort(), bot).toEqual(['Allow: /', 'Disallow: /api/', 'Disallow: /cdn-cgi/']);
    expect(lines.filter((l) => l.startsWith('Sitemap'))).toEqual(['Sitemap: https://arthaganit.com/sitemap.xml']);
  });
  const KEY = '0123456789abcdef0123456789abcdef', file = { name: `${KEY}.txt`, text: KEY }, map = (...u: string[]) => u.map((x) => `<url><loc>${x}</loc></url>`).join('');
  it('the key file in site/public holds its own key and nothing else', () => {
    const files = readdirSync('site/public').filter((n) => /^[0-9a-f]{32}\.txt$/.test(n)).map((name) => ({ name, text: readFileSync(`site/public/${name}`, 'utf8') }));
    const p = payload(map('https://arthaganit.com/', 'https://arthaganit.com/dscr/'), files);
    expect(p).toEqual({ host: 'arthaganit.com', key: files[0].text, keyLocation: `https://arthaganit.com/${files[0].name}`, urlList: ['https://arthaganit.com/', 'https://arthaganit.com/dscr/'] });
  });
  it('refuses a missing or wrong key, an empty map and another host', () => {
    const u = map('https://a.com/');
    expect(() => payload(u, [])).toThrow(/one IndexNow key file/);
    expect(() => payload(u, [{ ...file, text: `${KEY}\n` }])).toThrow(/its own name's key/);
    expect(() => payload('<urlset/>', [file])).toThrow(/no address/);
    expect(() => payload(map('https://a.com/', 'https://b.com/'), [file])).toThrow(/another host/);
  });
});
