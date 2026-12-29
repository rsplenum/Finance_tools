/** The engine's own lines (what is still needed, a limit passed) in the website's words for a rate and a monthly or
 *  yearly amount (skill plain-finance-copy, Rule C). The engine and the issued papers keep theirs; only a screen reads this. */
const WORDS: [RegExp, string][] = [
  [/% a year/g, '% p.a.'],
  [/^Sales growth a year/, 'Annual sales growth'], [/^Fixed costs growth a year/, 'Annual fixed-cost growth'],
  [/^Drawings a month/, 'Monthly drawings'], [/\bprice growth a year/, 'annual price growth'], [/\bgrowth a year/g, 'annual growth'],
  [/\bthe EMI a month/g, 'the monthly EMI'], [/\bthe rate a year/g, 'the annual rate'],
  [/ a month\b(?= \(0 if none\))/g, ' each month'],
];
export const rateWords = (line: string): string => WORDS.reduce((t, [re, w]) => t.replace(re, w), line);
