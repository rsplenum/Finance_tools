/** The sums Kiran Packaging's figures must keep, worked again from the parts. Empty when they all hold. */
export interface Books {
  outlay: string; loan: string; own: string;
  sheet: Record<string, { v: string | number }>;
  stops: { lakhs: number }[];
}
export const rupees = (t: string): number => { const n = Number(t.replace(/[₹,\s]/g, '')); if (!Number.isInteger(n)) throw new Error(`"${t}" is not a sum in rupees`); return n; };

export const unreconciled = (k: Books): string[] => {
  const cell = (r: number) => Number(k.sheet[`B${r}`]?.v), outlay = rupees(k.outlay), termLoan = rupees(k.loan), promoterContribution = rupees(k.own);
  const lines = [17, 18, 19, 20, 21].reduce((t, r) => t + cell(r), 0);
  const sums: [string, number, number][] = [
    ['outlay = term loan + promoter contribution', outlay, termLoan + promoterContribution],
    ['total cost in the workbook = its five lines', cell(22), lines],
    ['total cost in the workbook = outlay on the cover', cell(22), outlay],
    ['total means in the workbook = contribution + term loan', cell(26), cell(24) + cell(25)],
    ['total means in the workbook = outlay on the cover', cell(26), outlay],
    ['contribution in the workbook = contribution on the cover', cell(24), promoterContribution],
    ['term loan in the workbook = term loan on the cover', cell(25), termLoan],
    ['the workbook’s check = 0', cell(31), 0],
    ['the cockpit’s last stop = term loan on the cover', Math.round((k.stops.at(-1)?.lakhs ?? NaN) * 1e5), termLoan],
  ];
  return sums.filter(([, a, b]) => a !== b).map(([what, a, b]) => `${what}: ${a} is not ${b}`);
};
