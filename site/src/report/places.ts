/**
 * Where a mark sits on the report's drawn pictures (PAPER2b): the months a step of the timeline names, and the prices a
 * band of the price ladder names, read back from the words the tree prints. Only to place a bar or a line: no figure read
 * here is ever printed, and a picture whose words cannot be read prints as its table instead (paper.ts).
 */

const NAMES = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?(?:[\s,'’-]*((?:19|20)\d\d)\b)?|\b(\d{1,2})[-/]((?:19|20)\d\d)\b/gi;

/** A month counted from the year nought (a year is twelve), so months subtract. */
export type Month = number;
export const monthOf = (year: number, m: number): Month => year * 12 + m;

/**
 * The months a few words name, in order ("Nov 2026 to Jan 2027", "Feb 2027", "03-2027", "Nov to Jan 2027"). A month
 * with no year takes the next named month's (a year less when it falls later in the year), else follows `after`, the
 * month before it (a year more when it falls earlier). "may" is a month only as "May" or with a year after it.
 */
export function monthsOf(text: string, after?: Month): Month[] {
  const found: { m: number; y?: number }[] = [];
  for (const x of text.matchAll(MONTH)) {
    if (x[1]) {
      if (/^may$/i.test(x[1]) && x[1] !== 'May' && !x[2]) continue;
      found.push({ m: NAMES.indexOf(x[1].slice(0, 3).toLowerCase()), ...(x[2] ? { y: Number(x[2]) } : {}) });
    } else {
      const m = Number(x[3]) - 1;
      if (m >= 0 && m < 12) found.push({ m, y: Number(x[4]) });
    }
  }
  for (let i = found.length - 2; i >= 0; i--) {
    const next = found[i + 1];
    if (found[i].y === undefined && next.y !== undefined) found[i].y = next.y - (found[i].m > next.m ? 1 : 0);
  }
  let prev = after;
  const out: Month[] = [];
  for (const f of found) {
    const y = f.y ?? (prev === undefined ? undefined : Math.floor(prev / 12) + (f.m < prev % 12 ? 1 : 0));
    if (y === undefined) continue;
    prev = monthOf(y, f.m);
    out.push(prev);
  }
  return out;
}

/** A month's short name and its year ("Oct", "2026"). */
export const monthName = (n: Month): [string, string] => {
  const m = n % 12;
  return [`${NAMES[m][0].toUpperCase()}${NAMES[m].slice(1)}`, String(Math.floor(n / 12))];
};

const TIMES: Record<string, number> = { lakh: 1e5, lac: 1e5, lakhs: 1e5, crore: 1e7, crores: 1e7, cr: 1e7, k: 1e3, thousand: 1e3 };
const NUMBER = /(₹|\brs\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lac|crores?|cr|k|thousand)?\b/gi;

/** A price band as written: from `lo` to `hi`, on past `lo` when `open`, in `unit` ("kg" for "a kg"; '' for none). */
export interface Price { lo: number; hi: number; open?: boolean; unit: string }

/**
 * The price a few words give ("₹160 to ₹200 a kg, sold loose", "Above ₹400 a kg", "₹220 a kg", "Below ₹150 per kg",
 * "₹1.2 to 1.5 lakh a machine"): one number or two, with lakh, crore or thousand after them. Where any carries ₹ or Rs,
 * only those count and the one a range joins to them ("to", a dash): a pack's "200 g" is not a price. Undefined where
 * none, or more than two, can be read.
 */
export function priceOf(text: string): Price | undefined {
  const all = [...text.matchAll(NUMBER)].map((x) => ({ at: x.index ?? 0, end: (x.index ?? 0) + x[0].length, money: Boolean(x[1]), n: Number(x[2].replace(/,/g, '')), times: TIMES[(x[3] ?? '').toLowerCase()] }));
  const kept: typeof all = [];
  for (const x of all) {
    const prev = kept[kept.length - 1];
    if (x.money || (prev && /^\s*(?:to|-|–|—)\s*$/i.test(text.slice(prev.end, x.at)))) kept.push(x);
  }
  const nums = all.some((x) => x.money) ? kept : all;
  if (!nums.length || nums.length > 2) return undefined;
  // "₹1.2 to 1.5 lakh": the second's lakh is the first's too.
  const times = nums[nums.length - 1].times ?? 1, values = nums.map((x) => x.n * (x.times ?? times));
  if (values.some((v) => !Number.isFinite(v))) return undefined;
  const lead = text.slice(0, nums[0].at).trim().toLowerCase(), last = nums[nums.length - 1];
  const unit = (text.slice(last.end).match(/^\s*(?:an?|per|\/)\s*([a-z]+)/i)?.[1] ?? '').toLowerCase();
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  if (values.length === 1 && /\b(above|over|more than|upwards of|from|at least)$/.test(lead)) return { lo, hi, open: true, unit };
  if (values.length === 1 && /\b(below|under|up to|less than|at most)$/.test(lead)) return { lo: 0, hi, unit };
  return { lo, hi, unit };
}
