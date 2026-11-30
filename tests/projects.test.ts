/**
 * Projects and versions (SUBS3): each tool's answers kept under a client, a version at each paper, the record on every
 * tool's paper, and two versions compared as their papers printed them. The compare works nothing out (CLAUDE.md 12): its
 * figures are the engine's own numbers on the paper, and each printed figure read back agrees with the engine's number (the
 * second reading). The worked case is the DSCR's fictional example (tests/dscr-worked.test.ts works it twice).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { numberOf as recordNo, type ReportRecord, type Stamp } from '../engine/report-record';
import { setActive } from '../site/src/clients/active';
import { addPaper, copyProject, getProject, listPapers, listProjects, memoryBackend, removeClient, removeProject, restoreRecords, saveClient, saveProject, useBackend } from '../site/src/clients/store';
import { compareDigests, digestOf, numberIn, type Digest } from '../site/src/doc/digest';
import { docText, type Doc } from '../site/src/doc/doc';
import { statementDoc } from '../site/src/dscr/document';
import { exampleState, previewOf } from '../site/src/dscr/worked';
import { clientProblems, EXAMPLE_CLIENT, projectNameProblem } from '../site/src/clients/client';
import { readBook, stamped } from '../site/src/record';

const TODAY = '2026-11-30';
/** The fictional example, named and with its lender, so its paper is final, with the loan asked as given. */
const final = (amount: string) => { const s = exampleState('2026-11'); return { ...s, loan: { ...s.loan, amount }, doc: { borrower: 'Shree Ganesh Traders', lender: 'A bank', preparedBy: '' } }; };
const paper = (amount: string): Doc => {
  const t = final(amount), d = statementDoc(t, previewOf(t), TODAY);
  if (!d) throw new Error('no paper');
  return d;
};

describe('the paper said in short (the digest)', () => {
  it('reads a printed figure back as its number, and only a plain one', () => {
    expect(numberIn('1.47')).toBe(1.47);
    expect(numberIn('18,00,000')).toBe(1800000);
    expect(numberIn('Rs. 12,00,000')).toBe(1200000);
    expect(numberIn('₹ 4,50,000')).toBe(450000);
    expect(numberIn('-3,20,000')).toBe(-320000);
    expect(numberIn('12.5%')).toBe(12.5);
    for (const t of ['', 'Not counted', '1.47 to 2.10', '12 L', '5 years', 'Meets']) expect(numberIn(t)).toBeUndefined();
  });

  it("keeps the paper's facts and key figures, each figure the engine's own number", () => {
    const d = paper('12,00,000'), g = digestOf(d), text = docText(d);
    expect(g.facts.length).toBeGreaterThan(3);
    for (const [k, v] of g.facts) expect(text).toContain(`${k}: ${v}`);
    const tests = d.parts.flatMap((p) => p.blocks).flatMap((b) => (b.kind === 'tests' ? b.items : []));
    expect(tests.length).toBeGreaterThan(0);
    for (const t of tests) expect(g.figures).toContainEqual({ label: t.sub ? `${t.label}, ${t.sub}` : t.label, text: t.value, n: t.n });
    // The second reading: each figure's printed text, read back, is its number as printed (to the paper's decimals).
    for (const f of g.figures) if (f.n !== undefined && numberIn(f.text) !== undefined) {
      const dp = (f.text.split('.')[1] ?? '').replace(/\D/g, '').length;
      expect(numberIn(f.text)).toBeCloseTo(f.n, Math.max(0, dp - 1));
    }
  });

  it('compares two versions: the answer that changed, old to new, and the figures that moved', () => {
    const a = digestOf(paper('12,00,000')), b = digestOf(paper('15,00,000'));
    const c = compareDigests(a, b);
    expect(c.same).toBe(false);
    const asked = c.facts.find((f) => /12,00,000/.test(f.was ?? '') && /15,00,000/.test(f.now ?? ''));
    expect(asked, JSON.stringify(c.facts)).toBeDefined();
    // A larger loan at the same income: every DSCR the paper tests falls, on both papers' own numbers.
    const dscr = c.figures.filter((f) => f.was?.n !== undefined && f.now?.n !== undefined && /dscr|average|lowest/i.test(f.label));
    expect(dscr.length).toBeGreaterThan(0);
    for (const f of dscr) expect(f.now!.n!).toBeLessThan(f.was!.n!);
    expect(compareDigests(a, a)).toMatchObject({ facts: [], same: true });
  });
});

describe('projects under a client', () => {
  beforeEach(() => useBackend(memoryBackend()));
  const stamp = (v: number, date: string): { stamp: Stamp; record: ReportRecord } => {
    const no = recordNo('2026', 'AAAA', '', 'DS');
    return { stamp: { no, version: v, date, answers: `A${v}`, edition: '' }, record: { no, versions: Array.from({ length: v }, (_, i) => ({ v: i + 1, date, answers: `A${i + 1}`, edition: '' })) } };
  };

  it('a name is needed and holds no ID number, said for the card, not the report', () => {
    expect(projectNameProblem('  ')).toBe('Give it a name.');
    expect(projectNameProblem('DSCR for the bank')).toBeUndefined();
    for (const said of [projectNameProblem('ABCDE1234F'), clientProblems({ ...EXAMPLE_CLIENT, name: 'ABCDE1234F' }).name]) {
      expect(said).toBe('A PAN, GSTIN or Udyam number stays on the paper itself: it is not kept here. Leave the number out.');
    }
  });

  it('keeps a version at each paper, copies under a new number, deletes and puts back', async () => {
    const c = await saveClient(EXAMPLE_CLIENT);
    let p = await saveProject({ tool: 'dscr', name: 'DSCR 1', state: { x: 1 } }, c.id);
    const one = stamp(1, '2026-11-29'), said: Digest = { facts: [['Loan', '12,00,000']], figures: [{ label: 'DSCR', text: '1.47', n: 1.4712 }] };
    p = await addPaper(p, one.stamp, one.record, { x: 2 }, said);
    const two = stamp(2, TODAY);
    p = await addPaper(p, two.stamp, two.record, { x: 3 });
    expect(p.body).toMatchObject({ state: { x: 3 }, record: two.record });
    const papers = await listPapers(p.id);
    expect(papers.map((x) => [x.body.v, x.body.date, x.body.state])).toEqual([[1, '2026-11-29', { x: 2 }], [2, TODAY, { x: 3 }]]);
    expect(papers[0].body.said).toEqual(said);
    const copy = await copyProject(p, 'DSCR 1, a copy');
    expect(copy.body).toEqual({ tool: 'dscr', name: 'DSCR 1, a copy', state: { x: 3 } });
    expect((await listProjects(c.id)).map((x) => x.id).sort()).toEqual([p.id, copy.id].sort());
    const gone = await removeProject(p.id);
    expect(gone.map((x) => x.kind).sort()).toEqual(['paper', 'paper', 'project']);
    expect(await getProject(p.id)).toBeUndefined();
    await restoreRecords(gone);
    expect(await listPapers(p.id)).toHaveLength(2);
    // Removing the client takes its work with it; Undo puts all of it back.
    const all = await removeClient(c.id);
    expect(all.map((x) => x.kind).sort()).toEqual(['client', 'paper', 'paper', 'project', 'project']);
    expect(await listProjects(c.id)).toEqual([]);
    await restoreRecords(all);
    expect(await listProjects(c.id)).toHaveLength(2);
  });
});

describe("every tool's paper carries its record", () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  });
  afterEach(() => { vi.unstubAllGlobals(); setActive('dscr'); });
  const no = (d: Doc) => d.footer.match(/^No\. (\S+), version (\d+) of (\S+) · /);

  it("the DSCR's own letters; the same paper again is the same version; a changed one is the next", () => {
    const d1 = stamped('', paper('12,00,000'), 'Shree Ganesh Traders', TODAY);
    const m1 = no(d1);
    expect(m1?.[1]).toMatch(/^DS-2026-[A-HJ-NP-Z2-9]{6}$/);
    expect(m1?.slice(2)).toEqual(['1', '30-11-2026']);
    expect(no(stamped('', paper('12,00,000'), 'Shree Ganesh Traders', TODAY))?.slice(1)).toEqual(m1?.slice(1));
    // Made again on another day: the same paper, so the same version (its date set aside in the fingerprint).
    const later = statementDoc(final('12,00,000'), previewOf(final('12,00,000')), '2026-12-02')!;
    expect(no(stamped('', later, 'Shree Ganesh Traders', '2026-12-02'))?.[2]).toBe('1');
    const d2 = stamped('', paper('15,00,000'), 'Shree Ganesh Traders', TODAY);
    expect(no(d2)?.slice(1, 3)).toEqual([m1?.[1], '2']);
    expect(Object.keys(readBook('dscr'))).toHaveLength(1);
    expect(store.has('records:report:v1')).toBe(false);
  });

  it('a provisional paper is stamped as the next version but never kept', () => {
    const d = paper('12,00,000'), prov = { ...d, mark: 'Provisional' };
    expect(no(stamped('', prov, 'A firm', TODAY))?.[2]).toBe('1');
    expect(readBook('dscr')).toEqual({});
  });

  it("while a tool is for a client, the project's record is the one stamped, with what the paper said", () => {
    const got: [Stamp, ReportRecord, Digest | undefined][] = [];
    const a = { record: undefined as ReportRecord | undefined, kept: (s: Stamp, r: ReportRecord, said?: Digest) => void got.push([s, r, said]) };
    setActive('dscr', a);
    const d = stamped('', paper('12,00,000'), 'Shree Ganesh Traders', TODAY);
    expect(got).toHaveLength(1);
    expect(no(d)?.[1]).toBe(got[0][0].no);
    expect(got[0][2]?.figures.length).toBeGreaterThan(0);
    expect(a.record).toBe(got[0][1]);
    expect(readBook('dscr')).toEqual({});
    stamped('', paper('12,00,000'), 'Shree Ganesh Traders', TODAY);
    expect(got).toHaveLength(1);
  });
});
