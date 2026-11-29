#!/usr/bin/env python3
"""
DSCR8's figures worked by hand, a second way: this script knows only each case's loan terms and the law, never the
engine (no import of engine/, no figure read from it). Run: python3 -I scripts/dscr8-hand.py

The law (docs/LAWS-DRAFT.md T2, T3; Income-tax Act 2025 s.37(1), s.37(4); 1961 s.43B Expl. 3D): interest added to a loan
in its holiday is not paid, so it is not deducted in the year it is added; it is deducted in the year an instalment
repays it. The release is earliest first (D-POL-29, Rahul 29-11-2026): each instalment's principal is applied first to
the added interest still unpaid. Pro rata and last are worked too, as DSCR8.md's tests name them.

Book profit keeps the added interest as a cost of its year (accrual); only the tax moves. DSCR = (PAT + depreciation +
term-loan interest charged) / (term-loan interest paid + principal), the common term-loan method: the added interest is
added back to cash (charged, not paid) and is not debt service.
"""
import sys


def months_of(amount, rate_pct, start_y, start_m, holiday, n, added=True):
    """The loan month by month: (fy, interest, added, principal). EMI on the balance when the holiday ends."""
    r = rate_pct / 1200.0
    bal, rows = float(amount), []
    for k in range(holiday + n):
        y, m = start_y + (start_m - 1 + k) // 12, (start_m - 1 + k) % 12 + 1
        fy = y if m >= 4 else y - 1
        i = bal * r
        if k < holiday:
            if added:
                bal += i
                rows.append((fy, i, i, 0.0))
            else:
                rows.append((fy, i, 0.0, 0.0))
            continue
        if k == holiday:
            emi = bal * r / (1 - (1 + r) ** -n)
        p = bal if k == holiday + n - 1 else emi - i
        bal -= p
        rows.append((fy, i, 0.0, p))
    return rows


def by_year(rows):
    out = {}
    for fy, i, a, p in rows:
        t = out.setdefault(fy, [0.0, 0.0, 0.0])
        t[0] += i; t[1] += a; t[2] += p
    return out


def releases(yrs, how):
    """Added interest deducted in each year, by the release: 'earliest', 'pro-rata' to principal, 'last', or 'when-added'
    (today's engine, D-POL-16, the error)."""
    fys = sorted(yrs)
    A = sum(yrs[f][1] for f in fys)
    P = sum(yrs[f][2] for f in fys)
    out, left, cum_p = {}, A, 0.0
    for f in fys:
        p = yrs[f][2]
        if how == 'when-added':
            out[f] = yrs[f][1]
        elif how == 'earliest':
            x = min(left, p); left -= x; out[f] = x
        elif how == 'pro-rata':
            out[f] = A * p / P
        elif how == 'last':
            out[f] = A if f == fys[-1] else 0.0
        cum_p += p
    return out


def dscr(case, how):
    yrs = by_year(months_of(*case['loan']))
    rel = releases(yrs, how)
    fys = sorted(yrs)
    res, tot_tax, tot_a, tot_s = {}, 0.0, 0.0, 0.0
    for k, f in enumerate(fys):
        i, a, p = yrs[f]
        pbdit, dep, wc = case['pbdit'](k), case['dep'], case['wc'](k)
        pbt = pbdit - dep - wc - i                      # book profit: all interest charged is a cost of its year
        taxable = pbt + a - rel[f]                      # tax: added interest out, released interest in
        tax = max(0.0, taxable) * case['tax']
        pat = pbt - tax
        avail = pat + dep + i                           # interest charged added back (paid and added alike)
        serv = (i - a) + p                              # interest paid in cash, and principal
        tot_tax += tax
        res[f] = dict(tax=tax, avail=avail, serv=serv, dscr=avail / serv if p > 0 else None, added=a, released=rel[f], interest=i, principal=p)
        if p > 0:
            tot_a += avail; tot_s += serv
    return res, tot_tax, tot_a / tot_s


TRIPADI = dict(
    loan=(42230000, 9.0, 2026, 12, 12, 108),
    pbdit=lambda k: 1e7 * 1.1 ** k, dep=1e6, wc=lambda k: 1e6 * 1.1 ** k, tax=0.25168,
)
SMALL = dict(
    loan=(1000000, 12.0, 2026, 1, 3, 24),  # drawn 1 January: holiday Jan to Mar (one fy), EMIs from April
    pbdit=lambda k: 900000.0, dep=0.0, wc=lambda k: 0.0, tax=0.25,
)


def fy_name(f):
    return f"{f}-{(f + 1) % 100:02d}"


def show(name, case):
    print(f"== {name}")
    for how in ('when-added', 'earliest', 'pro-rata', 'last'):
        res, tt, avg = dscr(case, how)
        cells = '  '.join(f"{fy_name(f)} {r['dscr']:.4f}" for f, r in res.items() if r['dscr'] is not None)
        print(f"  {how:10s} total tax {tt:,.0f}  average {avg:.4f}")
        print(f"             {cells}")
        if how == 'earliest':
            for f, r in res.items():
                print(f"             {fy_name(f)} tax {r['tax']:,.0f} added {r['added']:,.0f} released {r['released']:,.0f}")
            A = sum(r['added'] for r in res.values()); R = sum(r['released'] for r in res.values())
            print(f"             added over the loan {A:,.2f} = released {R:,.2f}")




# ---- DSCR8a A3 to A6, the same way: worked from the loan's terms and the law alone, earliest first. ----

def with_rate(case, plus):
    amount, rate, y, m, h, n = case['loan']
    return dict(case, loan=(amount, rate + plus, y, m, h, n))


def counted(res):
    return {f: r for f, r in res.items() if r['dscr'] is not None}


def lowest(res):
    c = counted(res)
    f = min(c, key=lambda k: c[k]['dscr'])
    return f, c[f]['dscr']


def year_of(case, how, fy):
    """The year's book figures again, for the closed forms below."""
    yrs = by_year(months_of(*case['loan']))
    rel = releases(yrs, how)
    fys = sorted(yrs)
    k = fys.index(fy)
    i, a, p = yrs[fy]
    pbt = case['pbdit'](k) - case['dep'] - case['wc'](k) - i
    return dict(pbt=pbt, taxable=pbt + a - rel[fy], dep=case['dep'], i=i, a=a, p=p, wc=case['wc'](k))


def bisect(f, lo, hi, it=200):
    """The root of f, increasing or decreasing, between lo and hi."""
    flo = f(lo)
    for _ in range(it):
        mid = (lo + hi) / 2
        if (f(mid) > 0) == (flo > 0):
            lo, flo = mid, f(mid)
        else:
            hi = mid
    return (lo + hi) / 2


def extras(name, case, bench=1.25):
    print(f"== {name}: A3 to A6, earliest first")
    res, _, avg = dscr(case, 'earliest')
    # A3: the rate +1 and +2 points, the whole schedule worked again.
    for plus in (1, 2):
        r2, _, a2 = dscr(with_rate(case, plus), 'earliest')
        f, lo = lowest(r2)
        print(f"  A3 rate +{plus}: lowest {f_name(f)} {lo:.6f}, average {a2:.6f}")
    # A4: the lowest year, its headroom in rupees, and the break points.
    f, lo = lowest(res)
    r = res[f]
    head = r['avail'] - bench * r['serv']
    print(f"  A4 lowest {f_name(f)} {lo:.6f}: available {r['avail']:.4f}, service {r['serv']:.4f}, headroom {head:.4f}")
    y = year_of(case, 'earliest', f)
    # PBDIT of that year alone falls by x: cash falls by x less the tax it saves (closed form while the profit for tax stays above nil).
    x = head / (1 - case['tax'])
    assert y['taxable'] - x > 0
    print(f"     PBDIT fall in {f_name(f)}: {x:.4f} ({100 * x / case['pbdit'](sorted(res).index(f)):.4f}% of it)")
    # The tax rate at which the lowest of all years meets the benchmark: each year's closed form, the least.
    ts = []
    for g, rr in counted(res).items():
        yy = year_of(case, 'earliest', g)
        if yy['taxable'] > 0:
            ts.append(((yy['pbt'] + yy['dep'] + yy['i'] - bench * rr['serv']) / yy['taxable'], g))
    t, g = min(ts)
    print(f"     tax rate: {100 * t:.6f}% (binds {f_name(g)})")
    # The rate rise at which the lowest of all years meets it: bisection on the hand model.
    pts = bisect(lambda d: lowest(dscr(with_rate(case, d), 'earliest')[0])[1] - bench, 0.0, 20.0)
    print(f"     rate rise: {pts:.6f} points")
    # A5: the average without the first part year (fewer instalments than a whole year), without the last, without both.
    c = counted(res)
    fys = sorted(c)
    months_in = {}
    for fy_, _, _, p in months_of(*case['loan']):
        if p > 0:
            months_in[fy_] = months_in.get(fy_, 0) + 1
    first_part = fys[0] if months_in[fys[0]] < 12 else None
    last_part = fys[-1] if months_in[fys[-1]] < 12 else None
    def avg_without(skip):
        keep = [k for k in fys if k not in skip]
        return sum(c[k]['avail'] for k in keep) / sum(c[k]['serv'] for k in keep)
    print(f"  A5 first part {first_part and f_name(first_part)} ({first_part and months_in[first_part]} instalments): without it {avg_without({first_part}):.6f}; without the last {avg_without({last_part}):.6f}; without both {avg_without({first_part, last_part}):.6f}")
    # A6: all borrowings: working-capital interest added back to the cash and counted in the service.
    yrs = sorted(res)
    allb = {}
    for k, g in enumerate(yrs):
        rr = res[g]
        if rr['dscr'] is None:
            continue
        wc = case['wc'](k)
        allb[g] = ((rr['avail'] + wc), (rr['serv'] + wc))
    lo6 = min(allb, key=lambda g: allb[g][0] / allb[g][1])
    print(f"  A6 all borrowings: lowest {f_name(lo6)} {allb[lo6][0] / allb[lo6][1]:.6f}, average {sum(v[0] for v in allb.values()) / sum(v[1] for v in allb.values()):.6f}; " + '  '.join(f"{f_name(g)} {v[0] / v[1]:.4f}" for g, v in allb.items()))


f_name = fy_name

if __name__ == '__main__':
    show('Tripadi Enterprises', TRIPADI)
    show('The small case', SMALL)
    # A3 to A6 (DSCR8a's hand-off); 1.25 is a test input here, never a lender's norm in the engine.
    extras('Tripadi Enterprises', TRIPADI)
    extras('The small case', SMALL)
