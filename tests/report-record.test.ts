/**
 * Every paper its own record (REC1, D-DOC-26): the answers' fingerprint, the edition, the number and the versions.
 * The hash is checked against the FIPS 180-4 examples and against Node's own SHA-256 (a second computation by others).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canonical, edition, fingerprint, numberOf, sha256, shortOf, stampFor } from '../engine/report-record';
import { docText } from '../site/src/doc/doc';
import { reportDoc } from '../site/src/report/document';
import { reportExample } from '../site/src/report/example';
import { preview } from '../site/src/report/model';
import { RECORD_KEY, keyOf, recordOf, records } from '../site/src/report/record';

/** The browser's and Node's own SHA-256 (Web Crypto), the second computation. */
const node = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');

describe('the fingerprint', () => {
  it('SHA-256 as FIPS 180-4 works it, and as Web Crypto works it', async () => {
    expect(sha256('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
    for (const s of ['₹18.00 lakh, Ahilyanagar', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'y'.repeat(1000), JSON.stringify(reportExample())]) expect(sha256(s)).toBe(await node(s));
  });

  it('the same answers in any order give the same fingerprint; one changed answer, another', async () => {
    expect(canonical({ b: 1, a: [2, { d: 3, c: undefined }] })).toBe('{"a":[2,{"d":3}],"b":1}');
    expect(fingerprint({ a: 1, b: 2 })).toBe(fingerprint({ b: 2, a: 1 }));
    expect(fingerprint({ a: 1, b: 2 })).not.toBe(fingerprint({ a: 1, b: 3 }));
    expect(fingerprint({ a: 1 })).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
    expect(shortOf(await node('{"a":1}'))).toBe(fingerprint({ a: 1 }));
    expect(edition(['b@1', 'a@2'], { r: 1 })).toBe(edition(['a@2', 'b@1'], { r: 1 }));
    expect(edition(['a@2'], {})).not.toBe(edition(['a@3'], {}));
  });
});

describe('the record: a number that stays, versions that only add', () => {
  it('first, the same again, a change, then the first answers again', () => {
    const one = stampFor(undefined, 'AAAA', 'E1', '2026-11-26');
    expect(one.stamp).toMatchObject({ version: 1, date: '2026-11-26' });
    expect(one.stamp.no).toMatch(/^FS-2026-[A-HJ-NP-Z2-9]{6}$/);
    expect(one.stamp.no).toBe(numberOf('2026', 'AAAA', 'E1'));
    const again = stampFor(one.record, 'AAAA', 'E1', '2026-12-01');
    expect(again.stamp).toEqual(one.stamp);
    expect(again.record).toBe(one.record);
    const two = stampFor(one.record, 'BBBB', 'E1', '2026-12-01');
    expect(two.stamp).toMatchObject({ no: one.stamp.no, version: 2, date: '2026-12-01' });
    expect(two.record.versions[0]).toEqual(one.record.versions[0]);
    const newWords = stampFor(two.record, 'BBBB', 'E2', '2026-12-02');
    expect(newWords.stamp.version).toBe(3);
    expect(stampFor(newWords.record, 'AAAA', 'E1', '2027-01-05').stamp).toEqual(one.stamp);
    expect(newWords.record.versions.map((v) => v.v)).toEqual([1, 2, 3]);
  });
});

describe('the paper carries its record on every page', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  const own = (rate?: string) => {
    const s = reportExample();
    s.doc.name = 'Example Spice Works';
    if (rate !== undefined) s.loan.ratePct = rate;
    return { s, p: preview(s) };
  };

  // What a paper was made from: printed once, in the declaration's chapter, never on the footer (Rahul, 16-11-2026).
  const made = (d: { parts: { section?: string }[] }) => docText(d as never).match(/^Version reference: particulars ([0-9A-F-]{14}); rules and wording ([0-9A-F-]{14})\. /m)?.slice(1);
  // The number and the version: on the cover. The footer is the line every issued paper carries, on the version's date (D-UX-455).
  const ref = (d: { parts: { section?: string }[] }) => docText(d as never).match(/^Report reference: (No\. FS-2026-[A-HJ-NP-Z2-9]{6}, version \d+)$/m)?.[1] ?? '';

  it('two versions of one report: the same number, version 2 after a change, version 1 remade as it was', () => {
    const a = own(), d1 = reportDoc(a.s, a.p, '2026-11-26')!;
    expect(ref(d1)).toMatch(/, version 1$/);
    expect(docText(d1)).toContain('\nDate: 26 November 2026\n');
    expect(d1.footer).toBe('Prepared using Arthaganit · 26-11-2026');
    expect(made(d1)).toHaveLength(2);
    expect(docText(d1).match(/[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}/g)).toHaveLength(2);
    const no = ref(d1).match(/FS-2026-\w{6}/)![0];
    const later = reportDoc(a.s, a.p, '2026-11-28')!;
    expect([later.footer, ref(later)]).toEqual([d1.footer, ref(d1)]);
    const b = own(String(Number(a.s.loan.ratePct) + 0.5)), d2 = reportDoc(b.s, b.p, '2026-11-28')!;
    expect([ref(d2), d2.footer]).toEqual([`No. ${no}, version 2`, 'Prepared using Arthaganit · 28-11-2026']);
    expect(docText(d2)).toContain('\nDate: 28 November 2026\n');
    expect(made(d2)![0]).not.toBe(made(d1)![0]);
    expect(made(d2)![1]).toBe(made(d1)![1]);
    const again = reportDoc(a.s, a.p, '2026-12-10')!;
    expect([again.footer, ref(again), made(again)]).toEqual([d1.footer, ref(d1), made(d1)]);
    expect(recordOf('  Example   SPICE works ')?.versions).toHaveLength(2);
    // No word of the borrower's on the device, in any case of letters: the name too is kept only as a fingerprint (REC1 review).
    expect(store.get(RECORD_KEY)).not.toMatch(/spice|works|example|ahilyanagar|ratePct/i);
    expect(Object.keys(records())).toEqual([keyOf('Example Spice Works')]);
  });

  it('the free preview (PAY1) is stamped as the paper would be, but keeps no version', () => {
    const a = own(), shown = reportDoc(a.s, a.p, '2026-11-26', true)!;
    expect([ref(shown).replace(/^.*, /, ''), shown.footer]).toEqual(['version 1', 'Prepared using Arthaganit · 26-11-2026']);
    expect(store.has(RECORD_KEY)).toBe(false);
    const d1 = reportDoc(a.s, a.p, '2026-11-26')!, b = own(String(Number(a.s.loan.ratePct) + 0.5));
    reportDoc(b.s, b.p, '2026-11-27', true);
    expect(recordOf('Example Spice Works')?.versions).toHaveLength(1);
    const second = reportDoc(b.s, b.p, '2026-11-28')!;
    expect([ref(second), second.footer]).toEqual([`${ref(d1).split(',')[0]}, version 2`, 'Prepared using Arthaganit · 28-11-2026']);
  });

  it('no storage: still stamped, version 1, nothing kept', () => {
    vi.stubGlobal('localStorage', undefined);
    const a = own(), d = reportDoc(a.s, a.p, '2026-11-26')!;
    expect([ref(d).replace(/^.*, /, ''), d.footer]).toEqual(['version 1', 'Prepared using Arthaganit · 26-11-2026']);
    expect(made(d)).toHaveLength(2);
  });
});
