/**
 * No ID number anywhere on the site (IDS1, D-BIZ-39 point 7): the shared refusal in site/src/ids.ts. A PAN, GSTIN, Udyam or
 * Aadhaar number is refused in a box of words, never printed, and lost from a draft as it is read. The Aadhaar numbers
 * here are made up to pass Verhoeff's check (234123412346: worked digit by digit below), never a real person's.
 */
import { describe, it, expect } from 'vitest';
import { ENGLISH_SAID, ID_SAID, boxSaid, idIn, onPaper, textNeed, verhoeff, withoutId, withoutIds } from '../site/src/ids';
import { keptRead } from '../site/src/worked/kept';
import { blankCase } from '../site/src/dscr/worked';

describe('what counts as an ID number', () => {
  it('Verhoeff: 23412341234 takes 6 as its check digit, and any other last digit fails', () => {
    // A second computation by Verhoeff's own rule: the check digit c makes the whole number check to 0; only one c does.
    const ok = [...'0123456789'].filter((c) => verhoeff(`23412341234${c}`));
    expect(ok).toEqual(['6']);
    expect(verhoeff('0')).toBe(true);
  });
  it('a PAN, a GSTIN, an Udyam number and an Aadhaar number, in any case and spacing', () => {
    for (const t of ['abcde1234f', 'PAN: ABCDE1234F', '27ABCDE1234F1Z5', 'Udyam-MH-26-0012345', 'UDYAM MH 26 0012345', '2341 2341 2346', '2341-2341-2346', '234123412346'])
      expect(idIn(t), t).toBe(true);
  });
  it('an amount, a phone, a pin code and twelve digits that fail the check are not', () => {
    for (const t of ['18,00,000', '12,00,00,00,000', 'Phone 98765 43210', 'Pune 411026', '2341 2341 2345', '1234 5678 9012', 'ABCD1234F', 'Plot 12, MIDC'])
      expect(idIn(t), t).toBe(false);
  });
});

describe('a box of words refuses one, and a paper never prints one', () => {
  it('the ID is said first, then the English letters; empty and plain words say nothing', () => {
    expect(boxSaid('12 MIDC Road, PAN ABCDE1234F')).toBe(ID_SAID);
    expect(boxSaid('श्री ABCDE1234F')).toBe(ID_SAID);
    expect(boxSaid('श्री गणेश')).toBe(ENGLISH_SAID);
    expect(boxSaid('')).toBeUndefined();
    expect(boxSaid('12 MIDC Road, Bhosari')).toBeUndefined();
  });
  it('the paper leaves the text out and asks for it again without the number', () => {
    expect(onPaper(' Asha Traders ')).toBe('Asha Traders');
    expect(onPaper('Asha Traders, GSTIN 27ABCDE1234F1Z5')).toBe('');
    expect(textNeed('Asha Traders, GSTIN 27ABCDE1234F1Z5', 'The borrower')).toBe('The borrower, without the ID number');
    expect(textNeed('', 'The lender', false)).toBeUndefined();
    expect(textNeed('', 'The lender')).toBe('The lender');
  });
});

describe('a kept answer loses its ID number, label and all; figures stay', () => {
  it('withoutId', () => {
    expect(withoutId('12 MIDC Road, Pune, PAN: ABCDE1234F')).toBe('12 MIDC Road, Pune');
    expect(withoutId('GSTIN no. 27ABCDE1234F1Z5, 12 MIDC Road')).toBe('12 MIDC Road');
    expect(withoutId('Owner Aadhaar 2341 2341 2346 and wife')).toBe('Owner and wife');
    expect(withoutId('234123412346')).toBe('234123412346'); // a box of figures: an amount, never touched
    expect(withoutId('Plot 12, MIDC')).toBe('Plot 12, MIDC');
  });
  it('withoutIds drops a key naming one, deep, and keeps the rest', () => {
    const old = { doc: { borrower: 'Asha Traders', gstin: '27ABCDE1234F1Z5', address: 'Pune, PAN ABCDE1234F' }, loans: [{ amount: '18,00,000', note: 'Udyam UDYAM-MH-26-0012345' }], PAN: 'x', aadhar: 'y' };
    expect(withoutIds(old)).toEqual({ doc: { borrower: 'Asha Traders', address: 'Pune' }, loans: [{ amount: '18,00,000', note: '' }] });
  });
  it('an old DSCR draft holding a GSTIN, and a PAN in its address, opens without either (step 2)', () => {
    const blank = blankCase('2026-11');
    const s = { ...blank.s, doc: { ...blank.s.doc, borrower: 'Asha Traders', gstin: '27ABCDE1234F1Z5', address: '12 MIDC Road, Pune, PAN ABCDE1234F' } };
    const raw = JSON.stringify({ v: 4, c: { s, mine: ['borrower'] } });
    const got = keptRead({ tool: 'dscr', version: 4, blank: () => blankCase('2026-11') }, raw)!;
    expect(got.s.doc).toMatchObject({ borrower: 'Asha Traders', address: '12 MIDC Road, Pune' });
    expect(JSON.stringify(got)).not.toMatch(/gstin|27ABCDE1234F1Z5|ABCDE1234F/i);
    // An older version goes through its step forward already cleaned.
    let seen = '';
    keptRead({ tool: 'dscr', version: 5, blank: () => blankCase('2026-11'), forward: (o) => { seen = JSON.stringify(o); return undefined; } }, raw);
    expect(seen).toContain('Asha Traders');
    expect(seen).not.toMatch(/gstin|ABCDE1234F/i);
  });
});
