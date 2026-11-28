"""ELIG1's second computation (rule 15), from Rahul's norms alone and not the engine's closed forms: the room month by
month, the largest loan of each way by summing each month's value today (Decimal, 40 digits), equal principal checked
instalment by instalment, tiers by trying every cut into one to four. tests/fixtures/eligibility-python.json holds its
figures for a fixed sweep of 80 cases, which tests/eligibility.test.ts holds the engine to. One case by hand:
  python3 scripts/eligibility-model.py '{"loan":"home","applicants":[{"age":50,"incomes":[{"kind":"business","amount":1200000}]}],"running":0,"ratePct":8.5}'
The norms here are typed again from engine/data/eligibility.json (27-11-2026): change both together."""
from decimal import Decimal as D, getcontext
from itertools import combinations
import json, sys
getcontext().prec = 40

KINDS_MONTH = {'salary', 'pension', 'rent'}
RETIRE = {'salary'}
def monthly(kind, amount):
    if kind == 'future': return D(amount) * D('3.5') / 100 / 12
    return D(amount) if kind in KINDS_MONTH else D(amount) / 12
def keep(g):
    return g * D('0.4') if g <= D(1500000) / 12 else D(50000)

def rooms(case):
    """Room for the new instalment in months 1..H, and H (None when unknown)."""
    hold = case.get('build', {}).get('months', 0) if case.get('build') else 0
    lines = []
    for a in case['applicants']:
        for l in a['incomes']:
            k, amt = l['kind'], l.get('amount')
            if not amt: continue
            m = monthly(k, amt)
            frm = 1
            if k == 'cash': c = D(0)
            elif k == 'rent': c = max(D(0), m - D(l['taxes']) / 12)
            elif k == 'future':
                if case.get('home') != 'own-live': c = D(0)
                else: c, frm = m * D('0.6'), hold + 1
            else: c = m
            exit_age = a['retireAge'] if k in RETIRE else 75
            to = (exit_age - a['age']) * 12
            if c > 0: lines.append((c, frm, to))
    if not lines: return [None], 0, hold
    byloan = {'home': 30, 'property': 15, 'vehicle': 7, 'personal': 5}[case['loan']] * 12
    H = min([byloan, max(t for _, _, t in lines)] + ([case['years'] * 12] if case.get('years') else []))
    ends = case.get('ends', [])
    room = [None]
    for t in range(1, H + 1):
        g = sum((c for c, f, to in lines if f <= t <= to), D(0))
        run = D(case['running']) - sum((D(e['emi']) for e in ends if e['monthsLeft'] < t), D(0))
        room.append((g, g - keep(g) - run, run))
    return room, H, hold

def largest(case):
    room, H, M = rooms(case)
    if H <= M: return {}, room, H, M
    r = D(case['ratePct']) / 1200
    v = 1 / (1 + r)
    interest = (case.get('build') or {}).get('interest')
    hol = v ** M if (M and interest == 'added') else D(1)
    cap = None
    if M and interest == 'paid': cap = min(room[t][1] for t in range(1, M + 1)) / r
    clip = lambda x: max(D(0), min(x, cap) if cap is not None else x)
    out = {}
    # One EMI: every tenure; the EMI is the least room in it; PV summed month by month.
    best, low, pv = (D(0), 0), None, D(0)
    for T in range(M + 1, H + 1):
        low = room[T][1] if low is None else min(low, room[T][1])
        if low <= 0: break
        pv += v ** (T - M)
        x = clip(low * pv * hol)
        if x > best[0] + D('1e-6'): best = (x, T)
    if best[0] > 0: out['emi'] = best
    # Tiers: the runs of months with the same room after possession; try every cut into 1..4 tiers and every end.
    runs = []
    for t in range(M + 1, H + 1):
        if room[t][1] <= 0: break
        if runs and room[t][1] == runs[-1][2] and room[t][0] == runs[-1][3]: runs[-1][1] = t
        else: runs.append([t, t, room[t][1], room[t][0]])
    tb = (D(0), 0, None)
    pvm = [D(0)] + [v ** (t - M) for t in range(1, H + 1)]
    for end in range(len(runs)):
        for k in range(0, min(3, end) + 1):
            for cut in combinations(range(1, end + 1), k):
                bounds = [0, *cut, end + 1]
                tot = D(0)
                tiers = []
                for a, b in zip(bounds, bounds[1:]):
                    e = min(x[2] for x in runs[a:b])
                    f, to = runs[a][0], runs[b - 1][1]
                    tot += e * sum(pvm[t] for t in range(f, to + 1))
                    tiers.append((f, to, e))
                x = clip(tot * hol)
                if x > tb[0] + D('1e-6'): tb = (x, runs[end][1], tiers)
    if tb[0] > 0 and len(tb[2]) > 1: out['tiered'] = tb
    # Equal principal: balance B over n instalments; instalment j = B/n + r × balance before it; every month checked.
    best = (D(0), 0)
    for T in range(M + 1, H + 1):
        n = T - M
        B = None
        for j in range(1, n + 1):
            ro = room[M + j][1]
            if ro <= 0: B = D(0); break
            # paid_j = B/n + r × B × (n − j + 1)/n ≤ room
            lim = ro / (D(1) / n + r * (n - j + 1) / n)
            B = lim if B is None else min(B, lim)
        if not B or B <= 0: break
        x = clip(B * hol)
        if x > best[0] + D('1e-6'): best = (x, T)
    if best[0] > 0: out['principal'] = best
    # Step-up: EMI of repayment year y is e0 × (1+s)^y, the income × (1+s)^y, running EMIs as they are.
    if case.get('stepPct'):
        s = D(case['stepPct']) / 100
        best, e0, tot = (D(0), 0), None, D(0)
        for T in range(M + 1, H + 1):
            j = T - M; y = (j - 1) // 12; g = (1 + s) ** y
            inc = room[T][0] * g
            ro = inc - keep(inc) - room[T][2]
            e0 = ro / g if e0 is None else min(e0, ro / g)
            if e0 <= 0: break
            tot += g * v ** j
            x = clip(e0 * tot * hol)
            if x > best[0] + D('1e-6'): best = (x, T)
        if best[0] > 0: out['step'] = best
    return out, room, H, M

def emi_up(P, r, n):
    P = D(P)
    if r == 0: return -(-P // n)
    x = P * r / (1 - (1 + r) ** -n)
    return x.to_integral_value(rounding='ROUND_CEILING')

if __name__ == '__main__':
    case = json.loads(sys.argv[1])
    out, room, H, M = largest(case)
    print('H', H, 'M', M)
    for k, v in out.items():
        print(k, 'exact', round(v[0], 4), 'floor1000', int(v[0] // 1000 * 1000), 'T', v[1], *(v[2:] if len(v) > 2 else []))
