/**
 * DSCR8's figures worked by hand, a second way: this script knows only each case's loan terms and the law, never the
 * engine (no import of engine/, no figure read from it). Run: node scripts/dscr8-hand.ts
 *
 * Exact decimals, written here: every amount is a BigInt holding the value × 10^40, and each product or quotient is
 * rounded half to even at the 40th place, so no binary float touches a figure (D-TECH-120, Rahul 29-11-2026: TypeScript
 * only, no shortcuts). Powers are repeated products.
 *
 * The law (docs/LAWS-DRAFT.md T2, T3; Income-tax Act 2025 s.37(1), s.37(4); 1961 s.43B Expl. 3D): interest added to a
 * loan in its holiday is not paid, so it is not deducted in the year it is added; it is deducted in the year an
 * instalment repays it. The release is earliest first (D-POL-29, Rahul 29-11-2026): each instalment's principal is
 * applied first to the added interest still unpaid. Pro rata and last are worked too, as DSCR8.md's tests name them.
 *
 * Book profit keeps the added interest as a cost of its year (accrual); only the tax moves. DSCR = (PAT + depreciation +
 * term-loan interest charged) / (term-loan interest paid + principal), the common term-loan method: the added interest
 * is added back to cash (charged, not paid) and is not debt service.
 */

// ---- Exact decimals: a bigint is the value × 10^40. ----
type D = bigint;
const PLACES = 40;
const S = 10n ** BigInt(PLACES);
const ZERO: D = 0n;
const ONE: D = S;

/** A decimal from its written digits, such as '0.25168' or '42230000'. */
function dec(s: string | number): D {
  const t = String(s).trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(t);
  if (!m) throw new Error(`not a decimal: ${t}`);
  const frac = (m[3] ?? '');
  if (frac.length > PLACES) throw new Error(`more than ${PLACES} places: ${t}`);
  const v = BigInt(m[2]) * S + BigInt(frac.padEnd(PLACES, '0') || '0');
  return m[1] ? -v : v;
}

/** n / d rounded half to even. */
function divRound(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new Error('division by nil');
  if (d < 0n) { n = -n; d = -d; }
  const neg = n < 0n, a = neg ? -n : n;
  let q = a / d;
  const r2 = (a % d) * 2n;
  if (r2 > d || (r2 === d && q % 2n === 1n)) q += 1n;
  return neg ? -q : q;
}
const mul = (a: D, b: D): D => divRound(a * b, S);
const div = (a: D, b: D): D => divRound(a * S, b);
const max = (a: D, b: D): D => (a > b ? a : b);
const min = (a: D, b: D): D => (a < b ? a : b);
const sum = (xs: D[]): D => xs.reduce((t, x) => t + x, ZERO);
/** x to a whole power k ≥ 0, by repeated products. */
function pow(x: D, k: number): D {
  let out = ONE;
  for (let j = 0; j < k; j++) out = mul(out, x);
  return out;
}

/** The decimal to `places`, rounded half to even, with commas every three digits when asked (as Python's `,.2f`). */
function fmt(x: D, places: number, commas = false): string {
  const q = divRound(x, 10n ** BigInt(PLACES - places));
  const neg = q < 0n, digits = (neg ? -q : q).toString().padStart(places + 1, '0');
  let whole = digits.slice(0, digits.length - places);
  const frac = digits.slice(digits.length - places);
  if (commas) whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}${whole}${places ? `.${frac}` : ''}`;
}

// ---- The loan month by month. ----
type Loan = [amount: D, ratePct: D, startY: number, startM: number, holiday: number, n: number];
interface Month { fy: number; i: D; a: D; p: D }

/** The loan month by month: its FY, interest, interest added, principal. The EMI on the balance when the holiday ends. */
function monthsOf([amount, ratePct, startY, startM, holiday, n]: Loan, added = true): Month[] {
  const r = div(ratePct, dec(1200));
  let bal = amount, emi = ZERO;
  const rows: Month[] = [];
  for (let k = 0; k < holiday + n; k++) {
    const y = startY + Math.floor((startM - 1 + k) / 12), m = ((startM - 1 + k) % 12) + 1;
    const fy = m >= 4 ? y : y - 1;
    const i = mul(bal, r);
    if (k < holiday) {
      if (added) { bal += i; rows.push({ fy, i, a: i, p: ZERO }); }
      else rows.push({ fy, i, a: ZERO, p: ZERO });
      continue;
    }
    // EMI = B·r / (1 − (1 + r)^−n), with (1 + r)^−n as 1 / (1 + r)^n.
    if (k === holiday) emi = div(mul(bal, r), ONE - div(ONE, pow(ONE + r, n)));
    const p = k === holiday + n - 1 ? bal : emi - i;
    bal -= p;
    rows.push({ fy, i, a: ZERO, p });
  }
  return rows;
}

type Years = Map<number, { i: D; a: D; p: D }>;
function byYear(rows: Month[]): Years {
  const out: Years = new Map();
  for (const { fy, i, a, p } of rows) {
    const t = out.get(fy) ?? { i: ZERO, a: ZERO, p: ZERO };
    out.set(fy, { i: t.i + i, a: t.a + a, p: t.p + p });
  }
  return out;
}
const sorted = (yrs: Map<number, unknown>): number[] => [...yrs.keys()].sort((x, y) => x - y);

type How = 'when-added' | 'earliest' | 'pro-rata' | 'last';
/** Added interest deducted in each year, by the release: earliest first, pro rata to principal, last, or when added
 * (the engine before DSCR8a, D-POL-16, the error). */
function releases(yrs: Years, how: How): Map<number, D> {
  const fys = sorted(yrs);
  const A = sum(fys.map((f) => yrs.get(f)!.a)), P = sum(fys.map((f) => yrs.get(f)!.p));
  const out = new Map<number, D>();
  let left = A;
  for (const f of fys) {
    const { a, p } = yrs.get(f)!;
    if (how === 'when-added') out.set(f, a);
    else if (how === 'earliest') { const x = min(left, p); left -= x; out.set(f, x); }
    else if (how === 'pro-rata') out.set(f, div(mul(A, p), P));
    else out.set(f, f === fys[fys.length - 1] ? A : ZERO);
  }
  return out;
}

interface Case { loan: Loan; pbdit: (k: number) => D; dep: D; wc: (k: number) => D; tax: D }
interface YearResult { tax: D; avail: D; serv: D; dscr?: D; added: D; released: D; interest: D; principal: D }

function dscr(c: Case, how: How): { res: Map<number, YearResult>; totTax: D; average: D } {
  const yrs = byYear(monthsOf(c.loan)), rel = releases(yrs, how);
  const res = new Map<number, YearResult>();
  let totTax = ZERO, totA = ZERO, totS = ZERO;
  sorted(yrs).forEach((f, k) => {
    const { i, a, p } = yrs.get(f)!;
    const pbt = c.pbdit(k) - c.dep - c.wc(k) - i;        // book profit: all interest charged is a cost of its year
    const taxable = pbt + a - rel.get(f)!;               // tax: added interest out, released interest in
    const tax = mul(max(ZERO, taxable), c.tax);
    const pat = pbt - tax;
    const avail = pat + c.dep + i;                       // interest charged added back (paid and added alike)
    const serv = i - a + p;                              // interest paid in cash, and principal
    totTax += tax;
    res.set(f, { tax, avail, serv, ...(p > ZERO ? { dscr: div(avail, serv) } : {}), added: a, released: rel.get(f)!, interest: i, principal: p });
    if (p > ZERO) { totA += avail; totS += serv; }
  });
  return { res, totTax, average: div(totA, totS) };
}

const L = (s: string) => dec(s);
const TRIPADI: Case = {
  loan: [L('42230000'), L('9'), 2026, 12, 12, 108],
  pbdit: (k) => mul(L('10000000'), pow(L('1.1'), k)), dep: L('1000000'), wc: (k) => mul(L('1000000'), pow(L('1.1'), k)), tax: L('0.25168'),
};
const SMALL: Case = {
  loan: [L('1000000'), L('12'), 2026, 1, 3, 24], // drawn 1 January: holiday January to March (one FY), EMIs from April
  pbdit: () => L('900000'), dep: ZERO, wc: () => ZERO, tax: L('0.25'),
};

const fyName = (f: number) => `${f}-${String((f + 1) % 100).padStart(2, '0')}`;

function show(name: string, c: Case): void {
  console.log(`== ${name}`);
  for (const how of ['when-added', 'earliest', 'pro-rata', 'last'] as How[]) {
    const { res, totTax, average } = dscr(c, how);
    const cells = [...res].filter(([, r]) => r.dscr !== undefined).map(([f, r]) => `${fyName(f)} ${fmt(r.dscr!, 4)}`).join('  ');
    console.log(`  ${how.padEnd(10)} total tax ${fmt(totTax, 0, true)}  average ${fmt(average, 4)}`);
    console.log(`             ${cells}`);
    if (how === 'earliest') {
      for (const [f, r] of res) console.log(`             ${fyName(f)} tax ${fmt(r.tax, 0, true)} added ${fmt(r.added, 0, true)} released ${fmt(r.released, 0, true)}`);
      const A = sum([...res.values()].map((r) => r.added)), R = sum([...res.values()].map((r) => r.released));
      console.log(`             added over the loan ${fmt(A, 2, true)} = released ${fmt(R, 2, true)}`);
    }
  }
}

// ---- DSCR8a A3 to A6, the same way: worked from the loan's terms and the law alone, earliest first. ----

function withRate(c: Case, plus: D): Case {
  const [amount, rate, y, m, h, n] = c.loan;
  return { ...c, loan: [amount, rate + plus, y, m, h, n] };
}
const counted = (res: Map<number, YearResult>) => new Map([...res].filter(([, r]) => r.dscr !== undefined));
function lowest(res: Map<number, YearResult>): [number, D] {
  let best: [number, D] | undefined;
  for (const [f, r] of counted(res)) if (!best || r.dscr! < best[1]) best = [f, r.dscr!];
  return best!;
}

/** The year's book figures again, for the closed forms below. */
function yearOf(c: Case, how: How, fy: number) {
  const yrs = byYear(monthsOf(c.loan)), rel = releases(yrs, how), k = sorted(yrs).indexOf(fy);
  const { i, a, p } = yrs.get(fy)!;
  const pbt = c.pbdit(k) - c.dep - c.wc(k) - i;
  return { pbt, taxable: pbt + a - rel.get(fy)!, dep: c.dep, i, a, p, wc: c.wc(k) };
}

/** The root of f, rising or falling, between lo and hi, by halving 200 times (as far as 40 places can tell). When f
 * keeps one sign over the whole range, it gives hi: no root, the end of the range. */
function bisect(f: (x: D) => D, lo: D, hi: D, it = 200): D {
  let flo = f(lo);
  for (let j = 0; j < it; j++) {
    const mid = divRound(lo + hi, 2n), fm = f(mid);
    if ((fm > ZERO) === (flo > ZERO)) { lo = mid; flo = fm; }
    else hi = mid;
  }
  return divRound(lo + hi, 2n);
}

function extras(name: string, c: Case, bench = L('1.25')): void {
  console.log(`== ${name}: A3 to A6, earliest first`);
  const { res } = dscr(c, 'earliest');
  // A3: the rate +1 and +2 points, the whole schedule worked again.
  for (const plus of [1, 2]) {
    const r2 = dscr(withRate(c, dec(plus)), 'earliest'), [f, lo] = lowest(r2.res), k2 = counted(r2.res), keep = sorted(k2).slice(0, -1);
    console.log(`  A3 rate +${plus}: lowest ${fyName(f)} ${fmt(lo, 6)}, average ${fmt(r2.average, 6)}, without its last year ${fmt(div(sum(keep.map((k) => k2.get(k)!.avail)), sum(keep.map((k) => k2.get(k)!.serv))), 6)}`);
  }
  // A4: the lowest year, its headroom in rupees, and the break points.
  const [f, lo] = lowest(res), r = res.get(f)!;
  const head = r.avail - mul(bench, r.serv);
  console.log(`  A4 lowest ${fyName(f)} ${fmt(lo, 6)}: available ${fmt(r.avail, 4)}, service ${fmt(r.serv, 4)}, headroom ${fmt(head, 4)}`);
  const y = yearOf(c, 'earliest', f);
  // PBDIT of that year alone falls by x: cash falls by x less the tax it saves (closed form while the profit for tax
  // stays above nil).
  const x = div(head, ONE - c.tax);
  if (!(y.taxable - x > ZERO)) throw new Error('the profit for tax goes below nil: the closed form does not hold');
  const yearsAll = sorted(res);
  console.log(`     PBDIT fall in ${fyName(f)}: ${fmt(x, 4)} (${fmt(div(mul(dec(100), x), c.pbdit(yearsAll.indexOf(f))), 4)}% of it)`);
  // The tax rate at which the lowest of all years meets the benchmark: each year's closed form, the least.
  // cash = pbt − t·taxable + dep + i = bench·serv, so t = (pbt + dep + i − bench·serv) / taxable.
  let tBest: [D, number] | undefined;
  for (const [g, rr] of counted(res)) {
    const yy = yearOf(c, 'earliest', g);
    if (yy.taxable > ZERO) {
      const t = div(yy.pbt + yy.dep + yy.i - mul(bench, rr.serv), yy.taxable);
      if (!tBest || t < tBest[0]) tBest = [t, g];
    }
  }
  const [t, g] = tBest!;
  console.log(`     tax rate: ${fmt(mul(dec(100), t), 6)}% (binds ${fyName(g)})`);
  // The rate rise at which the lowest of all years meets it: halving on this model. 20.000000 means no root up to 20.
  const pts = bisect((d) => lowest(dscr(withRate(c, d), 'earliest').res)[1] - bench, ZERO, dec(20));
  console.log(`     rate rise: ${fmt(pts, 6)} points`);
  // A5: the average without the first part year (fewer instalments than a whole year), without the last, without both.
  const cnt = counted(res), fys = sorted(cnt);
  const monthsIn = new Map<number, number>();
  for (const m of monthsOf(c.loan)) if (m.p > ZERO) monthsIn.set(m.fy, (monthsIn.get(m.fy) ?? 0) + 1);
  const firstPart = monthsIn.get(fys[0])! < 12 ? fys[0] : undefined;
  const lastPart = monthsIn.get(fys[fys.length - 1])! < 12 ? fys[fys.length - 1] : undefined;
  const avgWithout = (skip: (number | undefined)[]) => {
    const keep = fys.filter((k) => !skip.includes(k));
    return div(sum(keep.map((k) => cnt.get(k)!.avail)), sum(keep.map((k) => cnt.get(k)!.serv)));
  };
  const first = firstPart === undefined ? 'None (None instalments)' : `${fyName(firstPart)} (${monthsIn.get(firstPart)} instalments)`;
  console.log(`  A5 first part ${first}: without it ${fmt(avgWithout([firstPart]), 6)}; without the last ${fmt(avgWithout([lastPart]), 6)}; without both ${fmt(avgWithout([firstPart, lastPart]), 6)}`);
  // A6: all borrowings: working-capital interest added back to the cash and counted in the service.
  const allb = new Map<number, [D, D]>();
  yearsAll.forEach((g2, k) => {
    const rr = res.get(g2)!;
    if (rr.dscr === undefined) return;
    const wc = c.wc(k);
    allb.set(g2, [rr.avail + wc, rr.serv + wc]);
  });
  let lo6: number | undefined;
  for (const [g2, [a, s]] of allb) if (lo6 === undefined || div(a, s) < div(...allb.get(lo6)!)) lo6 = g2;
  const [la, ls] = allb.get(lo6!)!;
  const avg6 = div(sum([...allb.values()].map((v) => v[0])), sum([...allb.values()].map((v) => v[1])));
  const cells = [...allb].map(([g2, [a, s]]) => `${fyName(g2)} ${fmt(div(a, s), 4)}`).join('  ');
  console.log(`  A6 all borrowings: lowest ${fyName(lo6!)} ${fmt(div(la, ls), 6)}, average ${fmt(avg6, 6)}, without its last year ${fmt(div(sum([...allb.values()].slice(0, -1).map((v) => v[0])), sum([...allb.values()].slice(0, -1).map((v) => v[1]))), 6)}; ${cells}`);
}

/**
 * DSCR8e (D-12 point 18): the depreciation, cut by one share in every year. Each year's profit for tax stays above nil,
 * so every rupee less of depreciation is a rupee more taxed: the cash available falls by x·t in every year, the debt
 * service not at all. With none at all, each year's DSCR is (available − d·t) ÷ service; at bench, the year's own fall is
 * x = (available − bench·service) ÷ t, and the least of them binds.
 */
function depBreak(name: string, c: Case, benches: D[]): void {
  console.log(`== ${name}: the depreciation, D-12 point 18`);
  const { res } = dscr(c, 'earliest'), cnt = counted(res);
  // `taxable` is after the depreciation: at nil or above, every rupee less of it is taxed in full.
  for (const [g] of cnt) if (yearOf(c, 'earliest', g).taxable < ZERO) throw new Error('the profit for tax is below nil: the closed form does not hold');
  let nil: [number, D] | undefined;
  for (const [g, r] of cnt) { const v = div(r.avail - mul(c.dep, c.tax), r.serv); if (!nil || v < nil[1]) nil = [g, v]; }
  console.log(`  none at all: lowest ${fyName(nil![0])} ${fmt(nil![1], 6)} (each year's cash ${fmt(mul(c.dep, c.tax), 2, true)} less)`);
  // The same, worked through the whole model again with the depreciation set to nil: it must agree.
  const again = lowest(dscr({ ...c, dep: ZERO }, 'earliest').res);
  console.log(`  none at all, the whole model again: lowest ${fyName(again[0])} ${fmt(again[1], 6)}`);
  for (const bench of benches) {
    let best: [number, D] | undefined;
    for (const [g, r] of cnt) { const x = div(r.avail - mul(bench, r.serv), c.tax); if (!best || x < best[1]) best = [g, x]; }
    const [g, x] = best!;
    if (x >= c.dep) console.log(`  at ${fmt(bench, 2)}: none at all still meets it`);
    else console.log(`  at ${fmt(bench, 2)}: depreciation may fall ${fmt(x, 4, true)} (${fmt(div(mul(dec(100), x), c.dep), 6)}% of it) before ${fyName(g)} reaches it`);
  }
}

show('Tripadi Enterprises', TRIPADI);
show('The small case', SMALL);
// A3 to A6 (DSCR8a's hand-off); 1.25 is a test input here, never a lender's norm in the engine.
extras('Tripadi Enterprises', TRIPADI);
extras('The small case', SMALL);
// DSCR8e: 1.25 and 1.33 are test inputs, never a lender's norm.
depBreak('Tripadi Enterprises', TRIPADI, [L('1.25'), L('1.33')]);

/**
 * ISCR (Rahul, 14-12-2026): each year of the loan's life with interest charged, the holiday's too, the cash before
 * interest (profit before interest, depreciation and tax less the tax: PAT + depreciation + every interest charged) over
 * every interest charged (the term loan's, paid or added, and working capital's). The average is total over total.
 */
function iscrHand(name: string, c: Case): void {
  const { res } = dscr(c, 'earliest'), all = sorted(res);
  const rows = all.map((f, k) => {
    const r = res.get(f)!, interest = r.interest + c.wc(k), cash = c.pbdit(k) - r.tax;
    return { f, cash, interest, v: div(cash, interest) };
  }).filter((x) => x.interest > ZERO);
  const lo = rows.reduce((a, b) => (b.v < a.v ? b : a));
  const avg = div(sum(rows.map((x) => x.cash)), sum(rows.map((x) => x.interest)));
  console.log(`== ${name}: ISCR, lowest ${fyName(lo.f)} ${fmt(lo.v, 6)}, average ${fmt(avg, 6)} over ${rows.length} years`);
  for (const x of rows) console.log(`  ${fyName(x.f)} cash ${fmt(x.cash, 2, true)} interest ${fmt(x.interest, 2, true)} ISCR ${fmt(x.v, 6)}`);
}
iscrHand('Tripadi Enterprises', TRIPADI);
iscrHand('The small case', SMALL);
