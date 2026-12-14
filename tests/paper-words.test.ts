/**
 * COPY3 (audit of 14-12-2026, batch 2, D-UX-439): every paper a lender is handed, built as a borrower downloads it and read
 * as text, holds no internal note, no row code, no file name, no one's name from this repo, and no line that says what the
 * paper is not or that the lender decides. The source check (`tests/no-disclaimers.test.ts`) reads the code; this one reads
 * what is printed, so a data file's `status`, `source` or `note` that a builder prints is caught too.
 */
import { describe, expect, it } from 'vitest';
import { docText } from '../site/src/doc/doc';
import { papers } from './papers';

/** What a lender must never read in a client's paper. */
const BANNED: [string, RegExp][] = [
  ['a name from this repo', /\b(Claude|Rahul)\b/],
  ['a row or ledger code', /\bRow [A-Z]|\b(?:SCHED|REPAY|CONV|TRUST|CAST|SIM|COPY|UX|D-[A-Z]+)-?\d/],
  ['a file name', /\b[\w-]+\.(?:json|ts|tsx|md|mjs)\b|docs\//],
  ['unverified or unchecked', /unverified|not (?:yet )?(?:checked|confirmed)|needs review/i],
  ['our own choice', /our own (?:choice|reading)|illustrative/i],
  ['the lender decides', /lender['’]s norm|each lender sets its own|lenders set their own|sanction letter decides|the lender decides/i],
  ['a dated source to come', /to be set from a dated source/i],
  ['not a norm', /not a norm|does not audit/i],
  ['a screen direction', /More options|\bin Professional\b|first screen|on (?:this|the) page/i],
  ['a status line', /^Status:/m],
  ['the page\'s verdict', /\bthe verdict\b/i],
];

describe('every paper reads clean of internal text', () => {
  const all = papers();
  it('builds every paper', () => expect(all.length).toBeGreaterThan(10));
  it.each(BANNED)('no paper holds %s', (_, re) => {
    const hits = all.flatMap(([id, d]) => docText(d).split('\n').filter((l) => re.test(l)).map((l) => `${id}: ${l}`));
    expect([...new Set(hits)]).toEqual([]);
  });
  it('no paper holds an unclosed bracket', () => {
    const hits = all.flatMap(([id, d]) => docText(d).split('\n')
      .filter((l) => (l.match(/\(/g) ?? []).length > (l.match(/\)/g) ?? []).length).map((l) => `${id}: ${l}`));
    expect([...new Set(hits)]).toEqual([]);
  });
});
