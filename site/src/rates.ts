/** The engine's own lines (what is still needed, a limit passed) in the website's words for a rate and a monthly or
 *  yearly amount (skill plain-finance-copy, Rule C). The engine and the issued papers keep theirs; only a screen reads this. */
const WORDS: [RegExp, string][] = [
  [/% per year/g, '% p.a.'],
  [/^Sales growth per year/, 'Annual sales growth'], [/^Fixed costs growth per year/, 'Annual fixed-cost growth'],
  [/^Drawings per month/, 'Monthly drawings'], [/\bprice growth per year/, 'annual price growth'], [/\bgrowth per year/g, 'annual growth'],
  [/\bthe EMI per month/g, 'the monthly EMI'], [/\bthe rate per year/g, 'the annual rate'],
  [/ per month\b(?= \(0 if none\))/g, ' each month'],
];
export const rateWords = (line: string): string => WORDS.reduce((t, [re, w]) => t.replace(re, w), line);
