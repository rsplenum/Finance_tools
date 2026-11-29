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


if __name__ == '__main__':
    show('Tripadi Enterprises', TRIPADI)
    show('The small case', SMALL)
    sys.exit(0)
