/**
 * The project report guides' calculator and the term loan EMI guide's (SEO2b+; the plan's test 2: a working tool, not a
 * funnel): the page's own case filled in and marked as the example, every figure open to change. Each figure is the
 * engine's (engine/guide-schemes.ts: PMEGP's margin money, PMFME's grant, Mudra's level, the EMI and its schedule); this
 * island only reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import { pmegpSplit, pmfmeSplit, mudraFit, loanEmi, breakEven, workingCapital, MUDRA_LEVELS, WC_RULES, type Category, type Area, type Activity } from '../../../engine/guide-schemes';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { Box, Pick, Out, Shell as Card, rs, read, num, HELP } from './calc-parts';

function Pmegp({ c, who }: { c: Extract<Calc, { kind: 'pmegp' }>; who: string }) {
  const seed = inr(c.cost, Number.isInteger(c.cost) ? 0 : 2);
  const [cost, setCost] = useState(seed), [category, setCategory] = useState<Category>(c.category);
  const [area, setArea] = useState<Area>(c.area), [activity, setActivity] = useState<Activity>(c.activity);
  const changed = cost !== seed || category !== c.category || area !== c.area || activity !== c.activity;
  const n = read(cost), p = n === undefined ? undefined : pmegpSplit(n, category, area, activity);
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="cost" label="Eligible project cost" value={cost} set={setCost} bad={n === undefined} />
      <Pick id="activity" label="Sector" value={activity} set={setActivity} options={[['manufacturing', 'Manufacturing'], ['service', 'Business or service']]} />
      <Pick id="category" label="Applicant category" value={category} set={setCategory} options={[['general', 'General category'], ['special', 'Special category']]} />
      <Pick id="area" label="Location of the unit" value={area} set={setArea} options={[['urban', 'Urban area'], ['rural', 'Rural area']]} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!p ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[[`Margin money, ${p.ratePct}%`, rs(p.margin), true], [`Own contribution, at least ${p.ownPct}%`, rs(p.own)], ['Bank loan, at most', rs(p.loan)], ['Loan after subsidy, at most', rs(p.repaid)]]} />
        {p.capped && <p class="mt-4 text-sm text-ink-muted">The subsidy, which PMEGP calls margin money, is calculated on at most {rs(p.ceiling)} of project cost in this sector.</p>}
      </>)}
    </div>
  </Shell>);
}

function Pmfme({ c, who }: { c: Extract<Calc, { kind: 'pmfme' }>; who: string }) {
  const [m, setM] = useState(inr(c.machinery)), [b, setB] = useState(inr(c.building));
  const changed = m !== inr(c.machinery) || b !== inr(c.building);
  const mn = read(m), bn = read(b), p = mn === undefined || bn === undefined ? undefined : pmfmeSplit(mn, bn);
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="machinery" label="Plant and machinery" value={m} set={setM} bad={mn === undefined} />
      <Box id="building" label="Building" value={b} set={setB} bad={bn === undefined} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!p ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[['PMFME grant', rs(p.grant), true], ['Eligible building cost', rs(p.civil)], ['Eligible project cost', rs(p.base)]]} />
        {p.capped && <p class="mt-4 text-sm text-ink-muted">{p.ratePct}% would be {rs(p.worked)}; the grant is capped at {rs(p.ceiling)}.</p>}
      </>)}
    </div>
  </Shell>);
}

function Mudra({ c, who }: { c: Extract<Calc, { kind: 'mudra' }>; who: string }) {
  const [t, setT] = useState(inr(c.termLoan)), [l, setL] = useState(inr(c.limit));
  const changed = t !== inr(c.termLoan) || l !== inr(c.limit);
  const tn = read(t), ln = read(l), f = tn === undefined || ln === undefined ? undefined : mudraFit(tn, ln);
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="term" label="Term loan" value={t} set={setT} bad={tn === undefined} />
      <Box id="limit" label="Working-capital limit" value={l} set={setL} bad={ln === undefined} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!f ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[['Mudra level', f.level?.label ?? 'Above Mudra’s levels', true], ['Term loan and limit', rs(f.total)], ['Level runs up to', f.level ? rs(f.level.upTo) : `${rs(MUDRA_LEVELS[MUDRA_LEVELS.length - 1].upTo)} is the most`]]} />
        {f.needsTarun && <p class="mt-4 text-sm text-ink-muted">Tarun Plus is open only to a borrower who has repaid a Tarun loan.</p>}
      </>)}
    </div>
  </Shell>);
}

function EmiCalc({ c, who }: { c: Extract<Calc, { kind: 'emi' }>; who: string }) {
  const [a, setA] = useState(inr(c.amount)), [r, setR] = useState(String(c.ratePct)), [y, setY] = useState(String(c.years));
  const changed = a !== inr(c.amount) || r !== String(c.ratePct) || y !== String(c.years);
  const an = read(a), rn = num(r), yn = num(y), e = an === undefined || rn === undefined || yn === undefined ? undefined : loanEmi(an, rn, yn, c.start);
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-3">
      <Box id="amount" label="Loan" value={a} set={setA} bad={an === undefined} />
      <Box id="rate" label="Interest rate p.a." value={r} set={setR} bad={rn === undefined} unit="%" />
      <Box id="years" label="Tenure" value={y} set={setY} bad={yn === undefined} unit="years" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!e ? <p class="text-ink">Type the loan as 12 L or 12,00,000, the rate as 10.5 and the tenure in years.</p> : (
        <Out items={[['EMI', rs(e.emi), true], ['Interest over the loan', rs(e.interest)], ['Total paid', rs(e.paid)]]} />
      )}
    </div>
  </Shell>);
}

function BreakEvenCalc({ c, who }: { c: Extract<Calc, { kind: 'breakeven' }>; who: string }) {
  const seed = [inr(c.sales), String(c.variablePct), inr(c.fixed), String(c.price)];
  const [sa, setSa] = useState(seed[0]), [v, setV] = useState(seed[1]), [fx, setFx] = useState(seed[2]), [pr, setPr] = useState(seed[3]);
  const changed = sa !== seed[0] || v !== seed[1] || fx !== seed[2] || pr !== seed[3];
  const sn = read(sa), vn = num(v), fn = read(fx), pn = read(pr);
  const ok = sn !== undefined && vn !== undefined && fn !== undefined && pn !== undefined && vn < 100;
  const b = ok ? breakEven({ sales: sn, contribution: sn * (1 - vn / 100), fixed: fn, cashFixed: fn, price: pn }) : undefined;
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="sales" label="Annual sales" value={sa} set={setSa} bad={sn === undefined} />
      <Box id="variable" label="Variable costs, as % of sales" value={v} set={setV} bad={vn === undefined || vn >= 100} unit="%" />
      <Box id="fixed" label="Annual fixed costs, with interest and depreciation" value={fx} set={setFx} bad={fn === undefined} />
      <Box id="price" label={`Price of one ${c.unit}`} value={pr} set={setPr} bad={pn === undefined} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {vn !== undefined && vn >= 100 ? <p class="text-ink">Variable costs are 100% or more of sales: type a share below 100%.</p>
        : !b ? <p class="text-ink">{HELP} Type the variable costs as a share of sales, such as 70.</p> : (<>
        <Out items={[['Break-even sales', rs(b.bepSales), true], ['As % of sales', `${b.bepPct.toFixed(1)}%`], ['Monthly sales needed', `${inr(Math.round((b.units ?? 0) / 12))} ${c.many}`]]} />
        <p class="mt-4 text-sm text-ink-muted">{b.safety >= 0 ? `Margin of safety: ${rs(b.safety)}, the sales that can fall away before a loss.` : `The sales of ${rs(sn!)} are ${rs(-b.safety)} below the break-even sales of ${rs(b.bepSales)}, so the business makes a loss.`}</p>
      </>)}
    </div>
  </Shell>);
}

function WcCalc({ c, who }: { c: Extract<Calc, { kind: 'wc' }>; who: string }) {
  const seed = [c.sales, c.stock, c.debtors, c.creditors, c.own].map((n) => inr(n));
  const [sa, setSa] = useState(seed[0]), [st, setSt] = useState(seed[1]), [de, setDe] = useState(seed[2]), [cr, setCr] = useState(seed[3]), [ow, setOw] = useState(seed[4]);
  const vals = [sa, st, de, cr, ow], changed = vals.some((x, i) => x !== seed[i]);
  const ns = vals.map(read), w = ns.every((n) => n !== undefined) ? workingCapital(...(ns as [number, number, number, number, number])) : undefined;
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="sales" label="Sales in the year ahead" value={sa} set={setSa} bad={ns[0] === undefined} />
      <Box id="stock" label="Stock held" value={st} set={setSt} bad={ns[1] === undefined} />
      <Box id="debtors" label="Owed by customers" value={de} set={setDe} bad={ns[2] === undefined} />
      <Box id="creditors" label="Owed to suppliers" value={cr} set={setCr} bad={ns[3] === undefined} />
      <Box id="own" label="Net working capital" value={ow} set={setOw} bad={ns[4] === undefined} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!w ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[['Limit (the lower of the two)', rs(w.lower), true], ['By the turnover method', rs(w.turnover.limit)], ['Against stock and debtors', rs(Math.max(0, w.mpbf))]]} />
        {w.aboveLine && <p class="mt-4 text-sm text-ink-muted">The turnover method’s limit is above {rs(WC_RULES.turnover.maxLimit)}: at this size a bank works the limit on stock and debtors alone.</p>}
      </>)}
    </div>
  </Shell>);
}

type Kind = 'pmegp' | 'pmfme' | 'mudra' | 'emi' | 'breakeven' | 'wc';
const HEAD: Record<Kind, string> = { pmegp: 'Calculate the margin money', pmfme: 'Calculate the grant', mudra: 'Find the Mudra level', emi: 'Calculate the EMI', breakeven: 'Calculate the break-even', wc: 'Calculate the limit' };
const Shell = ({ kind, ...p }: { kind: Kind; who: string; changed: boolean; children: preact.ComponentChildren }) => <Card head={HEAD[kind]} {...p} />;


export default function SchemeCalc({ calc, who }: { calc: Extract<Calc, { kind: Kind }>; who: string }) {
  return calc.kind === 'pmegp' ? <Pmegp c={calc} who={who} /> : calc.kind === 'pmfme' ? <Pmfme c={calc} who={who} />
    : calc.kind === 'mudra' ? <Mudra c={calc} who={who} /> : calc.kind === 'breakeven' ? <BreakEvenCalc c={calc} who={who} />
    : calc.kind === 'wc' ? <WcCalc c={calc} who={who} /> : <EmiCalc c={calc} who={who} />;
}
