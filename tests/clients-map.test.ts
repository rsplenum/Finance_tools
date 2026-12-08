import { describe, expect, it } from 'vitest';
import { questions, type EligInput } from '../engine/eligibility';
import { blankClient, EXAMPLE_CLIENT, clientProblems, bookYears, type Client } from '../site/src/clients/client';
import { brought, toCma, toDscr, toEligibility, toProjections, toReport } from '../site/src/clients/map';
import { emptyState as cmaEmpty } from '../site/src/cma/model';
import { emptyState as projEmpty } from '../site/src/projections/model';
import { EMPTY as REPORT_EMPTY } from '../site/src/report/model';
import { blankCase, booksOf, booksProblems, writeBooks, writeFact } from '../site/src/dscr/worked';
import { told } from '../site/src/clients/told';

/*
 * The one map from a client to each tool (SUBS2). The example client is fictional case K (tests/cma.test.ts, C1), its
 * three audited years in lakh; its profit before tax a year, by hand in tests/client.test.ts: 28 L (2023-24), 35 L
 * (2024-25) and 40.5 L (2025-26). Each map lays only what the client holds and keeps every other answer.
 */
const K = EXAMPLE_CLIENT;
const L = 100000;

describe('a client typed once', () => {
  it('the name is needed; an ID number is refused in any box (CLAUDE.md 19)', () => {
    expect(clientProblems(blankClient()).name).toBeTruthy();
    expect(clientProblems(K)).toEqual({});
    expect(clientProblems({ ...K, place: 'GSTIN 27AAAAA0000A1Z5' }).place).toBeTruthy();
    expect(clientProblems({ ...K, name: 'ABCDE1234F' }).name).toBeTruthy();
  });
  it('its years, latest first; a year with nothing typed is not a year', () => {
    expect(bookYears(K)).toEqual([2025, 2024, 2023]);
    expect(bookYears({ books: { 2024: { sales: '' }, 2022: { sales: '10' } } })).toEqual([2022]);
  });
});

describe('what each tool brings over', () => {
  it('names only the facts the card holds, and the books by year', () => {
    expect(brought(K, 'dscr')).toBe('Its name, what it does, where it works and who runs it, with its books for 2023-24, 2024-25, 2025-26.');
    expect(brought(K, 'cma')).toBe('Its name and who runs it, with its books for 2023-24, 2024-25, 2025-26.');
    expect(brought(K, 'report')).toBe('Its name, what it does, where it works and who runs it.');
    const bare = { ...blankClient(), name: 'A' };
    expect(brought(bare, 'report')).toBe('Its name.');
    expect(brought(bare, 'projections')).toBe('Its name. No books yet.');
    expect(brought({ ...bare, borrower: 'firm', trade: 'Bakery' }, 'dscr')).toBe('Its name, what it does and who runs it. No books yet.');
  });
});

describe('the CMA', () => {
  it('fills the three audited columns from the years that match them, and the name and the tax', () => {
    const s = toCma(K, cmaEmpty(2026));
    expect(s.doc.name).toBe('Kiran Steel Furniture');
    expect(s.taxBy).toBe('company');
    expect(s.figures.a1.sales).toBe('3,00,00,000');
    expect(s.figures.a3.sales).toBe('3,90,00,000');
    expect(s.figures.a3.tlInterest).toBe('2,50,000');
    expect(s.figures.est.sales).toBe('');
  });
  it('a head the client lacks keeps what the column holds: the client lays its heads one by one', () => {
    const typed = cmaEmpty(2026);
    typed.figures.a3 = { ...typed.figures.a3, capital: '40,00,000', sales: '99' };
    const s = toCma({ ...K, books: { 2025: { sales: '3,90,00,000', tax: '10,10,000' } } }, typed);
    expect(s.figures.a3.capital).toBe('40,00,000');
    expect(s.figures.a3.sales).toBe('3,90,00,000');
    expect(s.figures.a3.tax).toBe('10,10,000');
  });
  it('a year the client lacks leaves the column as it was; a later start shifts the years', () => {
    const typed = cmaEmpty(2027);
    typed.figures.a3 = { ...typed.figures.a3, sales: '5,00,00,000' };
    const s = toCma(K, typed);
    // 2027's columns are 2024, 2025 and 2026: the client has no 2026, so the typed a3 stays.
    expect(s.figures.a1.sales).toBe('3,45,00,000');
    expect(s.figures.a2.sales).toBe('3,90,00,000');
    expect(s.figures.a3.sales).toBe('5,00,00,000');
  });
  it('a client with no books changes only the name', () => {
    const s = toCma({ ...blankClient(), name: 'A' }, cmaEmpty(2026));
    expect(s.doc.name).toBe('A');
    expect(s.figures).toEqual(cmaEmpty(2026).figures);
    expect(s.taxBy).toBe(cmaEmpty(2026).taxBy);
  });
});

describe('the projections', () => {
  it('last year’s books and the year before’s, as the CMA hands them over; two years read as not audited', () => {
    const s = toProjections(K, projEmpty(2026));
    expect(s.doc.name).toBe('Kiran Steel Furniture');
    expect(s.borrower).toBe('company');
    expect(s.books.last.sales).toBe('3,90,00,000');
    expect(s.books.before.sales).toBe('3,45,00,000');
    expect(s.audited).toBe('no');
  });
  it('one year: audited; an answer already given stays', () => {
    const one: Client = { ...K, books: { 2025: K.books['2025'] } };
    expect(toProjections(one, projEmpty(2026)).audited).toBe('yes');
    expect(toProjections(one, { ...projEmpty(2026), audited: 'no' }).audited).toBe('no');
  });
  it('a head the client lacks keeps what was typed in last year’s books', () => {
    const typed = projEmpty(2026);
    typed.books.last = { ...typed.books.last, capital: '40,00,000' };
    const s = toProjections({ ...K, books: { 2025: { sales: '3,90,00,000', tax: '10,10,000' } } }, typed);
    expect(s.books.last.capital).toBe('40,00,000');
    expect(s.books.last.sales).toBe('3,90,00,000');
  });
  it('no books: the books stay blank, never 0', () => {
    const s = toProjections({ ...blankClient(), name: 'A' }, projEmpty(2026));
    expect(s.books).toEqual(projEmpty(2026).books);
  });
});

describe('the project report', () => {
  it('the name, what it does, where, and who runs it; the rest as typed', () => {
    const s = toReport(K, { ...REPORT_EMPTY, doc: { ...REPORT_EMPTY.doc, lender: 'Any bank' } });
    expect(s.doc).toMatchObject({ name: 'Kiran Steel Furniture', activity: 'Makes steel furniture', address: 'Pune', lender: 'Any bank' });
    expect(s.borrower).toBe('company');
    expect(s.cost).toEqual(REPORT_EMPTY.cost);
  });
  it('an 80-letter name passes whole; a blank trade keeps what was typed', () => {
    const name = 'A'.repeat(80);
    const s = toReport({ ...K, name, trade: '' }, { ...REPORT_EMPTY, doc: { ...REPORT_EMPTY.doc, activity: 'Bakery' } });
    expect(s.doc.name).toBe(name);
    expect(s.doc.activity).toBe('Bakery');
  });
});

describe('the DSCR', () => {
  it('who runs it, the latest year, and that year’s lines; only the principal repaid is left to ask', () => {
    const x = toDscr(K, blankCase('2026-11'));
    expect(x.s.doc.borrower).toBe('Kiran Steel Furniture');
    expect(x.s.latestFy).toBe('2025-26');
    expect(x.mine).toEqual(expect.arrayContaining(['borrower', 'fy']));
    const a = booksOf(x.s);
    // Profit before tax worked by the engine (40.5 L, by hand in tests/client.test.ts); the rest as typed.
    expect(a.years[0]).toEqual({ pbt: '40,50,000', tax: '10,10,000', depreciation: '7,00,000', interestTL: '2,50,000', interestOther: '7,00,000', principalTL: '' });
    expect(booksProblems(a).map((p) => p.at)).toEqual(['principalTL-0']);
    expect(told(K, 'dscr')).toBe(`${brought(K, 'dscr')} Left to type for 2025-26: the term-loan principal repaid.`);
  });
  // A case typed for another year and borrower: FY 2019-20, its principal 9,99,999 and its own profit and lines.
  const typedCase = () => {
    const x = blankCase('2026-11'), s = writeFact(x.s, 'fy', '2019-20'), a = booksOf(s);
    a.years[0] = { pbt: '5,00,000', tax: '1,25,000', depreciation: '50,000', interestTL: '40,000', interestOther: '60,000', principalTL: '9,99,999' };
    return { ...x, s: writeBooks(s, a) };
  };
  it('the case’s own principal never stays under the client’s year: it is blank and asked', () => {
    const before = typedCase();
    expect(booksOf(before.s).years[0].principalTL).toBe('9,99,999');
    const x = toDscr(K, before);
    const a = booksOf(x.s);
    expect(x.s.latestFy).toBe('2025-26');
    expect(a.years[0].pbt).toBe('40,50,000');
    expect(a.years[0].principalTL).toBe('');
    expect(booksProblems(a).map((p) => p.at)).toContain('principalTL-0');
  });
  it('a client year without tax: no line of the case’s own stays, the base year too, and the band says what is left', () => {
    const { tax: _, ...rest } = K.books['2025'];
    const noTax: Client = { ...K, books: { 2025: rest } };
    const before = typedCase();
    expect(before.s.cells.pbdit?.[0]).toBeTruthy();
    const x = toDscr(noTax, before);
    expect(booksOf(x.s).years[0]).toEqual({ pbt: '', tax: '', depreciation: '7,00,000', interestTL: '2,50,000', interestOther: '7,00,000', principalTL: '' });
    expect(x.s.cells.pbdit?.[0] ?? '').toBe('');
    expect(told(noTax, 'dscr')).toMatch(/Left to type for 2025-26: the profit before tax \(the card lacks its tax\) and the term-loan principal repaid\.$/);
  });
  it('a loss year comes over as a loss', () => {
    const loss: Client = { ...K, books: { ...K.books, 2025: { ...K.books['2025'], materials: '3,40,00,000' } } };
    // 393 − (340 + 39 + 25 + 19 + 7 + 7 + 2.5 = 439.5) = −46.5 L.
    expect(booksOf(toDscr(loss, blankCase('2026-11')).s).years[0].pbt).toBe(`-${'46,50,000'}`);
    expect(393 - (340 + 39 + 25 + 19 + 7 + 7 + 2.5)).toBe(-46.5);
  });
  it('a line missing from the books leaves the profit to ask, never 0', () => {
    const { tax: _, ...rest } = K.books['2025'];
    const x = toDscr({ ...K, books: { 2025: rest } }, blankCase('2026-11'));
    const y = booksOf(x.s).years[0];
    expect(y.pbt).toBe('');
    expect(y.tax).toBe('');
    expect(y.depreciation).toBe('7,00,000');
  });
  it('no books: the year and the books are not touched', () => {
    const before = blankCase('2026-11');
    const x = toDscr({ ...blankClient(), name: 'A', borrower: 'proprietor' }, before);
    expect(x.s.latestFy).toBe(before.s.latestFy);
    expect(x.s.books).toBe(before.s.books);
    expect(x.mine).toEqual(['borrower']);
  });
});

describe('the eligibility', () => {
  const base = { loan: 'personal', joint: false, applicants: [] } as unknown as EligInput;
  it('a firm’s or a company’s profit is not a person’s income: nothing comes over', () => {
    expect(toEligibility(K, base)).toBe(base);
    expect(brought(K, 'eligibility')).toMatch(/^Nothing/);
  });
  it('a proprietor’s latest year comes over as the business income, with the year before for the average', () => {
    const I = toEligibility({ ...K, borrower: 'proprietor' }, base);
    expect(I.applicants[0].profile).toBe('business');
    expect(I.applicants[0].incomes).toEqual([{ kind: 'business', amount: 40.5 * L, depreciation: 7 * L,
      prior: { profit: 35 * L, depreciation: 6 * L } }]);
    // The books' tax is the last ITR's (ELIG6c); its gross total income and the three years' tick are asked.
    expect(I.applicants[0].itr).toEqual({ tax: 10.1 * L });
    // D-POL-63: the year before's tax is the applicant's too, never the income's.
    expect(I.applicants[0].itrPrior).toEqual({ tax: 8_80_000 });
    // The eligibility's own map of questions still runs over it.
    expect(questions(I).length).toBeGreaterThan(0);
  });
  it('a loss brings no business income, and the band says so', () => {
    const loss: Client = { ...K, borrower: 'proprietor', books: { ...K.books, 2025: { ...K.books['2025'], materials: '3,40,00,000' } } };
    expect(toEligibility(loss, base)).toBe(base);
    expect(told(loss, 'eligibility')).toBe('Nothing: 2025-26 shows a loss before tax, so there is no business income to bring over.');
    expect(told({ ...K, borrower: 'proprietor' }, 'eligibility')).toBe(brought({ ...K, borrower: 'proprietor' }, 'eligibility'));
  });
  it('a blank tax line is left for the eligibility to ask, never 0', () => {
    const { tax: _, ...rest } = K.books['2025'];
    const I = toEligibility({ ...K, borrower: 'proprietor', books: { 2025: rest } }, base);
    expect(I).toBe(base);
  });
});

describe('the workspace store, in memory (as when the browser keeps nothing)', () => {
  it('keeps, lists the last changed first, versions and removes; records are shaped for a sync', async () => {
    const { memoryBackend, useBackend, saveClient, listClients, getClient, removeClient, backend } = await import('../site/src/clients/store');
    useBackend(memoryBackend());
    expect((await backend()).kept).toBe(false);
    const a = await saveClient({ ...blankClient(), name: 'A' }, undefined, new Date('2026-11-01T10:00:00Z'));
    const b = await saveClient(K, undefined, new Date('2026-11-02T10:00:00Z'));
    expect(a).toMatchObject({ kind: 'client', client: a.id, version: 1, updated: '2026-11-01T10:00:00.000Z' });
    expect((await listClients()).map((r) => r.body.name)).toEqual(['Kiran Steel Furniture', 'A']);
    const a2 = await saveClient({ ...a.body, trade: 'Bakery' }, a.id, new Date('2026-11-03T10:00:00Z'));
    expect(a2.version).toBe(2);
    expect((await listClients()).map((r) => r.body.name)).toEqual(['A', 'Kiran Steel Furniture']);
    expect((await getClient(a.id))?.body.trade).toBe('Bakery');
    await removeClient(b.id);
    expect((await listClients()).length).toBe(1);
  });
  it('300 clients list whole', async () => {
    const { memoryBackend, useBackend, saveClient, listClients } = await import('../site/src/clients/store');
    useBackend(memoryBackend());
    for (let i = 0; i < 300; i++) await saveClient({ ...blankClient(), name: `Client ${i}` }, undefined, new Date(Date.UTC(2026, 0, 1, 0, 0, i)));
    const all = await listClients();
    expect(all.length).toBe(300);
    expect(all[0].body.name).toBe('Client 299');
  });
});

describe('books kept back into the client', () => {
  it('the CMA’s audited columns and the projections’ two years go back by their years; a round trip changes nothing', async () => {
    const { booksOfCma, booksOfProjections, addsBooks, withBooks } = await import('../site/src/clients/map');
    const cma = toCma(K, cmaEmpty(2026));
    expect(addsBooks(K, booksOfCma(cma))).toBe(false);
    expect(Object.keys(booksOfProjections(toProjections(K, projEmpty(2026)))).sort()).toEqual(['2024', '2025']);
    // A figure typed another way ("390 L") is the same amount: nothing to keep.
    cma.figures.a3 = { ...cma.figures.a3, sales: '390 L' };
    expect(addsBooks(K, booksOfCma(cma))).toBe(false);
    cma.figures.a3 = { ...cma.figures.a3, sales: '4,00,00,000' };
    expect(addsBooks(K, booksOfCma(cma))).toBe(true);
    const kept = withBooks({ ...blankClient(), name: 'A' }, booksOfCma(cma));
    expect(bookYears(kept)).toEqual([2025, 2024, 2023]);
    expect(kept.books['2025'].sales).toBe('4,00,00,000');
  });
});
