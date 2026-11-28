"""ELIG2's third route (rule 15), from Rahul's norms alone and not the engine's closed forms or its code: the room month by
month, the largest loan of each way by summing each month's value today (Decimal, 40 digits), equal principal checked
instalment by instalment, tiers by trying every cut into one to four, a balloon and interest only by running the loan
month by month; the asset's limit (the value less the margin, RBI's bands for a home loan); a running loan's last year
interest from its balance run back month by month; the no-cost EMI's interest, GST and true rate by its own sums.

One case by hand:
  python3 scripts/eligibility-model.py '{"loan":"home","purpose":"ready","asset":{"value":50000000,"marginPct":20},"letting":false,
    "applicants":[{"age":50,"incomes":[{"kind":"business","amount":1200000,"depreciation":0,"tax":0}]}],"running":0,"ratePct":8.5}'
The fixed sweep over every loan, profile and way, which tests/eligibility.test.ts holds the engine to:
  python3 scripts/eligibility-model.py --sweep   (writes tests/fixtures/eligibility-python.json)
The norms here are typed again from engine/data/eligibility.json and engine/data/defaults.json (28-11-2026): change both
together."""
from decimal import Decimal as D, getcontext, ROUND_CEILING
from itertools import combinations
import json, random, sys
getcontext().prec = 40

MAX_YEARS = {'home': 30, 'mortgage': 15, 'property': 15, 'lrd': 12, 'vehicle': 7, 'personal': 5, 'consumer': 2, 'nce': 2}
WAYS = {'home': ['emi', 'tiered', 'principal', 'step', 'down'], 'mortgage': ['emi', 'tiered', 'principal', 'step', 'down', 'bullet'],
        'property': ['emi', 'tiered', 'principal', 'step', 'down', 'bullet'], 'lrd': ['emi', 'principal', 'step'],
        'vehicle': ['emi', 'tiered', 'principal', 'step', 'down', 'balloon'], 'personal': ['emi', 'tiered', 'step', 'down'],
        'consumer': ['emi'], 'nce': []}
COST = {'home': 'purpose', 'mortgage': 'value', 'property': 'value', 'lrd': 'value', 'vehicle': 'price', 'consumer': 'price'}
BUILDS = {'under-construction', 'plot-build', 'build'}
LETS = {'under-construction', 'ready', 'resale', 'plot-build', 'build'}
NO_RBI = {'improve'}
RBI = [(3000000, 90), (7500000, 80), (None, 75)]
MONTHLY = {'salary', 'pension', 'rent', 'lease'}
FULL = {'director', 'commission', 'share', 'remuneration', 'capital', 'exempt', 'pension', 'farm', 'interest', 'other'}
PROFIT = {'business', 'profession'}
LRD_SHARE = 85
GST = D(18)

def ok(x): return isinstance(x, (int, float)) and not isinstance(x, bool)
def month(s):
    """'YYYY-MM' or 'YYYY-MM-DD' as months since year 0."""
    y, m = int(s[:4]), int(s[5:7])
    return y * 12 + m - 1

def keep(case, g):
    if case['loan'] == 'lrd':
        share = case.get('lease', {}).get('sharePct')
        share = share if ok(share) and 0 < share <= 100 else LRD_SHARE
        return g * (100 - D(share)) / 100
    return g * D('0.4') if g * 12 <= D(1500000) else D(50000)

def hold_of(case):
    if case['loan'] != 'home': return 0
    p, b = case.get('purpose'), case.get('build') or {}
    if p and p not in BUILDS: return 0
    if not p and not case.get('build'): return 0
    if b.get('ready'): return max(0, month(b['ready']) - month(case['today']))
    return b['months']

def exit_months(a, age_out, today):
    if a.get('dob'):
        by, bm, ty, tm = int(a['dob'][:4]), int(a['dob'][5:7]), int(today[:4]), int(today[5:7])
        return max(0, (by + age_out - ty) * 12 + (bm - tm))
    return max(0, (age_out - a['age']) * 12)

def salary(l):
    net = D(l['amount']) - D(l['deductions'])
    if l.get('hasVariable'): net += D(l['variable'])
    b = l.get('bonus') or {}
    if l.get('hasBonus') and b.get('all3'): net += D(b['amount']) / 12
    return max(D(0), net)

def profit_year(l):
    now = D(l['amount']) + D(l['depreciation']) - D(l['tax'])
    q = l.get('prior') or {}
    if l.get('hasPrior') and l['amount'] >= q['profit']:
        before = D(q['profit']) + D(q.get('depreciation') or 0) - D(q['tax'])
        return (now + before) / 2
    return now

# ---- A running loan in the books: last year's interest, from its balance today run back a month at a time ----
def rate_of(P, E, n):
    """The monthly rate at which n EMIs of E repay P: by halving on the balance left after n months."""
    P, E = D(P), D(E)
    def left(r):
        b = P
        g = (1 + r) ** n
        return P * g - E * ((g - 1) / r if r else n)
    lo, hi = D(0), D(1)
    for _ in range(200):
        mid = (lo + hi) / 2
        if left(mid) > 0: hi = mid
        else: lo = mid
    return (lo + hi) / 2

def fy_end(case):
    if ok(case.get('profitYear')): return case['profitYear']
    y, m = int(case['today'][:4]), int(case['today'][5:7])
    return y if m >= 4 else y - 1

def interest_last_year(l, case):
    O, N, T = month(l['opened']), month(l['ends']), month(case['today'])
    n, paid = N - O, min(N - O, T - O)
    r = rate_of(l['amount'], l['emi'], n)
    E = D(l['emi'])
    # Balance after EMI k, from today's (after EMI `paid`) back: before an EMI the balance was (after + E) / (1 + r).
    after = {paid: D(l['balance'])}
    for k in range(paid, 0, -1): after[k - 1] = (after[k] + E) / (1 + r)
    fe = fy_end(case)
    start, stop = (fe - 1) * 12 + 3, fe * 12 + 2  # April to March, as months since year 0
    total = D(0)
    for k in range(1, paid + 1):
        if start <= O + k <= stop: total += after[k - 1] * r
    share = D(1) if l['pays'] == 'all' else D(l['part']) / E
    return total, total * share

def books(a):
    return a.get('profile') in ('business', 'professional') or any(l['kind'] in PROFIT for l in a['incomes'])

def running_of(case):
    """The EMIs taken off a month, and those that end (EMI counted, months left); the interest added back to each payer."""
    if case.get('anyRunning') is None: return D(case.get('running', 0)), [(D(e['emi']), e['monthsLeft']) for e in case.get('ends', [])], {}, []
    if not case['anyRunning']: return D(0), [], {}, []
    run, ends, back, interests = D(0), [], {}, []
    for l in case['loans']:
        share = D(1) if l['pays'] == 'all' else D(l['part']) / D(l['emi'])
        counted = D(l['emi']) * share
        left = month(l['ends']) - month(case['today'])
        if left > 0:
            run += counted
            ends.append((counted, left))
        who = l.get('who', 1) if len(case['applicants']) > 1 else 1
        if books(case['applicants'][who - 1]) and l.get('inBooks'):
            whole, added = interest_last_year(l, case)
            interests.append(str(round(whole, 4)))
            back[who] = back.get(who, D(0)) + added
    return run, ends, back, interests

def rooms(case):
    """The room for the new instalment in months 1..H (income, room, running), H and the months held."""
    hold = hold_of(case)
    loan = case['loan']
    lines = []
    if loan == 'lrd':
        L = case['lease']
        lines.append((max(D(0), D(L['rent']) - D(L['taxes']) / 12), 1, L['monthsLeft']))
        run, ends, back, interests = D(0), [], {}, []
    else:
        run, ends, back, interests = running_of(case)
        apps = case['applicants']
        for w, a in enumerate(apps, 1):
            incomes = [l for l in a['incomes'] if not (case.get('letting') is not None and l['kind'] == 'future')]
            if case.get('letting') and case.get('home') == 'own-live' and w == 1:
                incomes = incomes + [{'kind': 'future', 'amount': case['letValue']}]
            has_profit = False
            for l in incomes:
                k, amt = l['kind'], l.get('amount')
                if not amt: continue
                frm = 1
                if k == 'salary': c = salary(l)
                elif k in PROFIT:
                    c = max(D(0), profit_year(l)) / 12
                    if c > 0: has_profit = True
                elif k == 'cash': c = D(0)
                elif k == 'rent': c = max(D(0), D(amt) - D(l['taxes']) / 12)
                elif k == 'future':
                    if case.get('home') != 'own-live': c = D(0)
                    else: c, frm = D(amt) * 4 / 100 / 12 * D('0.6'), hold + 1
                elif k in FULL: c = D(amt) if k in MONTHLY else D(amt) / 12
                else: raise ValueError(k)
                to = exit_months(a, a['retireAge'] if k == 'salary' else 75, case.get('today', ''))
                if c > 0: lines.append((c, frm, to))
            if back.get(w) and has_profit:
                lines.append((back[w] / 12, 1, exit_months(a, 75, case.get('today', ''))))
    if not lines: return [None], 0, hold, interests
    by = [MAX_YEARS[loan] * 12, max(t for _, _, t in lines)] + ([case['years'] * 12] if case.get('years') else [])
    H = min(by)
    room = [None]
    for t in range(1, H + 1):
        g = sum((c for c, f, to in lines if f <= t <= to), D(0))
        r_ = run - sum((e for e, left in ends if left < t), D(0))
        room.append((g, g - keep(case, g) - r_, r_))
    return room, H, hold, interests

def cap_of(case):
    """The most the asset allows, to the thousand: its cost less the margin; for a home loan, RBI's band as well."""
    kind = COST.get(case['loan'])
    if not kind: return None
    a = case['asset']
    cost = D(a['value']) + (D(a['plot']) if case.get('purpose') == 'plot-build' else 0)
    best = cost * (100 - D(a['marginPct'])) / 100
    if case['loan'] == 'home' and case.get('purpose') not in NO_RBI:
        # The largest loan L with L ≤ its band's share of the cost: a band counts only when its share reaches past the band below.
        rbi, low = D(0), D(0)
        for top, pct in RBI:
            x = cost * pct / 100
            if top is not None: x = min(x, D(top))
            if x > low: rbi = max(rbi, x)
            low = D(top) if top is not None else low
        best = min(best, rbi)
    return int(best // 1000 * 1000)

def run_loan(L, r, n, M, emi, added, balloon=D(0), interest_only=False):
    """The balance left after the last month, the loan run a month at a time: M months of interest (added or paid), then
    n instalments of `emi` (interest only: the month's interest), a balloon paid with the last."""
    b = D(L)
    for _ in range(M):
        if added: b += b * r
    for j in range(1, n + 1):
        i_ = b * r
        b = b + i_ - (i_ if interest_only else emi)
    return b - balloon

def largest(case):
    room, H, M, interests = rooms(case)
    loan = case['loan']
    if H <= M: return {}, room, H, M, interests
    allowed = WAYS[loan]
    r = D(case['ratePct']) / 1200
    v = 1 / (1 + r)
    interest = (case.get('build') or {}).get('interest') if M else None
    hol = v ** M if interest == 'added' else D(1)
    paidcap = None
    if interest == 'paid': paidcap = max(D(0), min(room[t][1] for t in range(1, M + 1))) / r if r else None
    clip = lambda x: max(D(0), min(x, paidcap) if paidcap is not None else x)
    pvm = [D(0)]
    for t in range(1, H + 1): pvm.append(pvm[-1] * v if t > M + 1 else (v if t == M + 1 else D(0)))
    out = {}
    # One EMI: every tenure; the EMI is the least room in it; PV summed month by month.
    best, low, pv = (D(0), 0), None, D(0)
    for T in range(M + 1, H + 1):
        low = room[T][1] if low is None else min(low, room[T][1])
        if low <= 0: break
        pv += pvm[T]
        x = clip(low * pv * hol)
        if x > best[0] + D('1e-6'): best = (x, T)
    if best[0] > 0: out['emi'] = best
    # Tiers: runs of months with the same room after possession; every cut into 1..4 tiers and every end.
    if 'tiered' in allowed:
        runs = []
        for t in range(M + 1, H + 1):
            if room[t][1] <= 0: break
            if runs and room[t][1] == runs[-1][2] and room[t][0] == runs[-1][3]: runs[-1][1] = t
            else: runs.append([t, t, room[t][1], room[t][0]])
        tb = (D(0), 0, None)
        for end in range(len(runs)):
            for k in range(0, min(3, end) + 1):
                for cut in combinations(range(1, end + 1), k):
                    bounds = [0, *cut, end + 1]
                    tot, tiers = D(0), []
                    for a, b in zip(bounds, bounds[1:]):
                        e = min(x[2] for x in runs[a:b])
                        f, to = runs[a][0], runs[b - 1][1]
                        tot += e * sum(pvm[f:to + 1])
                        tiers.append((f, to, e))
                    x = clip(tot * hol)
                    if x > tb[0] + D('1e-6'): tb = (x, runs[end][1], tiers)
        if tb[0] > 0 and len(tb[2]) > 1: out['tiered'] = tb
    # Equal principal: instalment j = B/n + r × the balance before it, (n − j + 1) B / n; every month checked.
    if 'principal' in allowed:
        best = (D(0), 0)
        for T in range(M + 1, H + 1):
            n, B = T - M, None
            for j in range(1, n + 1):
                ro = room[M + j][1]
                if ro <= 0: B = D(0); break
                lim = ro / (D(1) / n + r * (n - j + 1) / n)
                B = lim if B is None else min(B, lim)
            if not B or B <= 0: break
            x = clip(B * hol)
            if x > best[0] + D('1e-6'): best = (x, T)
        if best[0] > 0: out['principal'] = best
    # Step-up: the EMI of repayment year y is e0 × (1+s)^y, the income × (1+s)^y; step-down: e0 × (1−d)^y, the income as it is.
    for way, key, up in (('step', 'stepPct', True), ('down', 'downPct', False)):
        if way not in allowed or not case.get(key): continue
        s = D(case[key]) / 100
        best, e0, tot = (D(0), 0), None, D(0)
        for T in range(M + 1, H + 1):
            j = T - M; y = (j - 1) // 12; g = (1 + s) ** y if up else (1 - s) ** y
            if up:
                inc = room[T][0] * g
                ro = inc - keep(case, inc) - room[T][2]
            else: ro = room[T][1]
            e0 = ro / g if e0 is None else min(e0, ro / g)
            if e0 <= 0: break
            tot += g * pvm[T]
            x = clip(e0 * tot * hol)
            if x > best[0] + D('1e-6'): best = (x, T)
        if best[0] > 0: out[way] = best
    # A balloon: level EMIs at the least room and b of the loan with the last; the loan whose run leaves nothing, found from
    # two runs (the balance left is a straight line in the loan).
    if 'balloon' in allowed and case.get('balloonPct'):
        b = D(case['balloonPct']) / 100
        best, low = (D(0), 0), None
        for T in range(M + 1, H + 1):
            low = room[T][1] if low is None else min(low, room[T][1])
            if low <= 0: break
            n = T - M
            z0 = run_loan(0, r, n, M, low, interest == 'added')
            z1 = run_loan(1, r, n, M, low, interest == 'added', balloon=b)
            x = clip(-z0 / (z1 - z0))
            if x > best[0] + D('1e-6'): best = (x, T)
        if best[0] > 0: out['balloon'] = best
    # Interest only to the end, the loan repaid then from the sum the applicants will have: each month's interest within
    # its room, and the balance at the end within that sum.
    if 'bullet' in allowed and case.get('lump') and H > M:
        low = min(room[t][1] for t in range(M + 1, H + 1))
        if low > 0:
            grow = run_loan(1, r, 0, M, 0, interest == 'added')
            L = min(low / (r * grow) if r else D(10) ** 15, D(case['lump']) / grow)
            out['bullet'] = (clip(L), H)
    cap = cap_of(case)
    if cap is not None:
        out = {k: ((min(x[0], D(cap)), *x[1:]) if x[0] > cap else x) for k, x in out.items()}
    # Tiers that come to no more than the one EMI (to the thousand) are not a way of their own.
    if 'tiered' in out and 'emi' in out and out['tiered'][0] // 1000 <= out['emi'][0] // 1000: del out['tiered']
    return out, room, H, M, interests

def no_cost(case):
    """A no-cost EMI: the EMI is the price over the months; the loan what they repay at the rate; the interest the EMIs
    less the loan; GST at 18% on each month's interest on a credit card; the true rate a year by halving."""
    n = case['noCost']
    P, m, r = D(n['price']), n['months'], D(case['ratePct']) / 1200
    emi = P / m
    loan = sum(emi / (1 + r) ** k for k in range(1, m + 1))
    out = {'emi': str(round(emi, 4)), 'loan': str(round(loan, 4)), 'interest': str(round(emi * m - loan, 4))}
    if 'card' not in n: return out
    b, gst = loan, []
    for k in range(1, m + 1):
        i_ = b * r
        gst.append(i_ * GST / 100 if n['card'] else D(0))
        b = b + i_ - emi
    out['gst'] = str(round(sum(gst), 4))
    if 'fee' not in n: return out
    fee = D(n['fee'])
    out['cost'] = str(round(sum(gst) + fee, 4))
    if sum(gst) + fee <= 0: out['ratePct'] = '0'; return out
    lo, hi = D(0), D(1)
    for _ in range(200):
        mid = (lo + hi) / 2
        pv = sum((emi + gst[k - 1]) / (1 + mid) ** k for k in range(1, m + 1)) - (P - fee)
        if pv > 0: lo = mid
        else: hi = mid
    out['ratePct'] = str(round((lo + hi) / 2 * 1200, 6))
    return out

def model(case):
    if case['loan'] == 'nce': return {'nce': no_cost(case)}
    out, room, H, M, interests = largest(case)
    res = {k: [str(round(v[0], 2)), v[1]] for k, v in out.items()}
    extra = {}
    cap = cap_of(case)
    if cap is not None: extra['cap'] = cap
    if interests: extra['interest'] = interests
    return {**res, **({'extra': extra} if extra else {})}

# ---- The sweep: fixed, from a seed, over every loan, profile, purpose and way ----
TODAY = '2026-11-28'
def sweep(count=120, seed=20261128):
    R = random.Random(seed)
    loans = ['home', 'mortgage', 'property', 'lrd', 'vehicle', 'personal', 'consumer', 'nce']
    purposes = ['under-construction', 'ready', 'resale', 'plot-build', 'build', 'plot', 'improve', 'takeover']
    profiles = {'salaried': ['commission', 'director'], 'business': ['share', 'remuneration', 'capital', 'exempt', 'director', 'commission'],
                'professional': ['salary', 'commission']}
    common = ['rent', 'pension', 'farm', 'interest', 'other', 'cash']
    cases = []
    for k in range(count):
        loan = loans[k % len(loans)]
        rate = R.choice([7.5, 8.5, 9.25, 10.5, 12, 14])
        if loan == 'nce':
            c = {'loan': 'nce', 'applicants': [], 'ratePct': R.choice([13, 15, 16, 18]),
                 'noCost': {'price': R.randrange(10000, 300000), 'months': R.choice([3, 6, 9, 12, 18, 24]), 'card': k % 3 != 0, 'fee': R.choice([0, 99, 199, 499])}}
            cases.append(c); continue
        if loan == 'lrd':
            c = {'loan': 'lrd', 'applicants': [], 'ratePct': rate, 'lease': {'rent': R.randrange(50000, 800000), 'taxes': R.randrange(0, 400000), 'monthsLeft': R.randrange(24, 200)},
                 'asset': {'value': R.randrange(20000000, 300000000), 'marginPct': R.choice([25, 35, 40, 50])}}
            if k % 3: c['lease']['sharePct'] = R.choice([70, 75, 80, 90])
            if k % 4 == 1: c['stepPct'] = 5
            if k % 5 == 2: c['years'] = R.randrange(3, 12)
            cases.append(c); continue
        c = {'loan': loan, 'today': TODAY, 'ratePct': rate, 'applicants': []}
        if loan in ('mortgage', 'property'): c['forWhom'] = 'own'
        if loan == 'home':
            p = purposes[(k // len(loans)) % len(purposes)]
            c['purpose'] = p
            c['asset'] = {'value': R.randrange(1500000, 40000000) if k % 2 else R.randrange(400000000, 900000000), 'marginPct': R.choice([10, 15, 20, 25])}
            if p == 'plot-build': c['asset']['plot'] = R.randrange(500000, 10000000)
            if p in BUILDS:
                c['build'] = {'interest': R.choice(['paid', 'added'])}
                if k % 2: c['build']['ready'] = f"{2027 + R.randrange(0, 3)}-{R.randrange(1, 13):02d}"
                else: c['build']['months'] = R.randrange(3, 40)
            if p in LETS:
                c['letting'] = k % 3 != 0
                if c['letting']: c['letValue'] = R.randrange(2000000, 30000000)
        elif loan in COST:
            big = k % 2 == 0  # half the cases with an asset far above what the income carries, so the income decides
            c['asset'] = {'value': (R.randrange(200000, 50000000) if loan != 'consumer' else R.randrange(20000, 400000)) * (100 if big else 1), 'marginPct': R.choice([0, 10, 20, 30, 40])}
        c['home'] = R.choice(['own-live', 'own-away', 'none'])
        n = 1 + (k % 4)
        c['joint'] = n > 1
        for j in range(n):
            prof = list(profiles)[(k + j) % 3]
            a = {'profile': prof, 'incomes': []}
            if (k + j) % 2: a['dob'] = f"{1955 + R.randrange(0, 47)}-{R.randrange(1, 13):02d}-{R.randrange(1, 29):02d}"
            else: a['age'] = R.randrange(21, 74)
            def sal():
                l = {'kind': 'salary', 'amount': R.randrange(15000, 600000), 'deductions': 0, 'hasVariable': R.random() < 0.4, 'hasBonus': R.random() < 0.4}
                l['deductions'] = R.randrange(0, l['amount'] // 3)
                if l['hasVariable']: l['variable'] = R.randrange(0, 60000)
                if l['hasBonus']:
                    l['bonus'] = {'all3': R.random() < 0.6}
                    if l['bonus']['all3']: l['bonus']['amount'] = R.randrange(10000, 800000)
                return l
            def biz(kind):
                l = {'kind': kind, 'amount': R.randrange(-200000, 6000000), 'depreciation': R.randrange(0, 600000), 'tax': R.randrange(0, 900000), 'hasPrior': R.random() < 0.5}
                if l['hasPrior']: l['prior'] = {'profit': R.randrange(0, 6000000), 'depreciation': R.randrange(0, 600000), 'tax': R.randrange(0, 900000)}
                return l
            if prof == 'salaried': a['retireAge'] = R.choice([58, 60, 62, 65]); a['incomes'].append(sal())
            else: a['incomes'].append(biz('business' if prof == 'business' else 'profession'))
            if R.random() < 0.5:
                extra = R.choice(profiles[prof])
                if extra == 'salary': a['retireAge'] = R.choice([58, 60, 62, 65]); a['incomes'].append(sal())
                else: a['incomes'].append({'kind': extra, 'amount': R.randrange(10000, 3000000)})
            if R.random() < 0.6:
                kind = R.choice(common)
                l = {'kind': kind, 'amount': R.randrange(5000, 200000) if kind in MONTHLY else R.randrange(20000, 2500000)}
                if kind == 'rent': l['taxes'] = R.randrange(0, 60000)
                a['incomes'].append(l)
            c['applicants'].append(a)
        # Running loans by their terms on half the cases; the old lump EMI on a quarter; none on the rest.
        mode = k % 4
        if mode in (0, 1):
            c['anyRunning'] = mode == 0
            if mode == 0:
                c['loans'] = []
                for q in range(1 + k % 2):
                    amt, rr, nn = R.randrange(100000, 8000000), R.choice([8, 9.5, 11, 13]) / 1200, R.randrange(24, 240)
                    emi = int((D(amt) * D(rr) / (1 - (1 + D(rr)) ** -nn)).to_integral_value(rounding=ROUND_CEILING))
                    paid = R.randrange(1, nn - 1)
                    op = month(TODAY) - paid
                    g = (1 + rr) ** paid
                    bal = max(0, amt * g - emi * (g - 1) / rr)
                    if q == 1: bal *= 0.97  # a part prepayment: the balance today rules
                    ln = {'emi': emi, 'ends': f"{(op + nn) // 12}-{(op + nn) % 12 + 1:02d}", 'pays': 'all' if (k + q) % 3 else 'part',
                          'who': 1 + (q % n), 'inBooks': (k + q) % 2 == 0, 'amount': amt, 'balance': round(bal), 'opened': f"{op // 12}-{op % 12 + 1:02d}"}
                    if ln['pays'] == 'part': ln['part'] = emi // 2
                    c['loans'].append(ln)
                if k % 3 == 0: c['profitYear'] = 2026
        elif mode == 2:
            c['running'] = R.randrange(0, 60000)
            c['ends'] = [{'emi': c['running'] // 2, 'monthsLeft': R.randrange(1, 60)}] if c['running'] and k % 3 == 0 else []
        else: c['running'] = 0
        if R.random() < 0.3: c['years'] = R.randrange(1, MAX_YEARS[loan] + 1)
        ways = WAYS[loan]
        if 'step' in ways and k % 3 == 0: c['stepPct'] = R.choice([3, 5, 8])
        if 'down' in ways and k % 3 == 1: c['downPct'] = R.choice([2, 5])
        if 'balloon' in ways: c['balloonPct'] = R.choice([10, 20, 30])
        if 'bullet' in ways: c['lump'] = R.randrange(500000, 30000000)
        if k % 7 == 0: c['wanted'] = R.randrange(100000, 50000000)
        cases.append(c)
    return [{'case': c, 'python': model(c)} for c in cases]

if __name__ == '__main__':
    if sys.argv[1:] == ['--sweep']:
        out = sweep()
        with open('tests/fixtures/eligibility-python.json', 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in out) + '\n]\n')
        print(len(out), 'cases written')
    else:
        print(json.dumps(model(json.loads(sys.argv[1])), indent=1))
