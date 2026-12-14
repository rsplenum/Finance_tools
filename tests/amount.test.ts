/** The amount field's read-back: 70 lakh is 70,00,000 and 1.2 crore is 1,20,00,000 by definition of the units. */
import { describe, it, expect } from 'vitest';
import { readBack } from '../site/src/amount';
import { isFault } from '../site/src/words';

describe('amount read-back', () => {
  it('reads Indian shorthand back in figures and words', () => {
    expect(readBack('70 L')).toBe('₹70,00,000 (Rupees Seventy Lakh Only)');
    expect(readBack('1.2 Cr')).toBe('₹1,20,00,000 (Rupees One Crore Twenty Lakh Only)');
    expect(readBack('₹7,00,000')).toBe('₹7,00,000 (Rupees Seven Lakh Only)');
  });
  it('says nothing while empty, and says what is wrong otherwise', () => {
    expect(readBack('  ')).toBe('');
    expect(readBack('seventy')).toBe('Type the loan amount in rupees, for example 70 L, 1.2 Cr or 70,00,000.');
    expect(isFault(readBack('seventy'))).toBe(true);
    expect(readBack('0')).toBe('Type a loan amount above zero.');
    expect(readBack('-5 L')).toBe('Type a loan amount above zero.');
  });
});
