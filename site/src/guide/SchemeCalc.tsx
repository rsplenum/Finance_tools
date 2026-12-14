/**
 * The project report guides' calculator and the term loan EMI guide's (SEO2b+; the plan's test 2: a working tool, not a
 * funnel): the page's own case filled in and marked as the example, every figure open to change. Each figure is the
 * engine's (engine/guide-schemes.ts: PMEGP's margin money, PMFME's grant, Mudra's level, the EMI and its schedule); this
 * island only reads the boxes and prints what comes back.
 */
import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { pmegpSplit, pmfmeSplit, mudraFit, loanEmi, MUDRA_LEVELS, type Category, type Area, type Activity } from '../../../engine/guide-schemes';
import { parseAmount } from '../../../engine/parse';
import { inr } from '../../../engine/util';
import type { Calc } from './report-guides';
import { keypad } from '../fields';

const rs = (n: number) => `₹${inr(n)}`;
const read = (t: string) => (t.trim() === '' ? undefined : parseAmount(t) ?? (Number(t) === 0 ? 0 : undefined));
const num = (t: string) => { const n = Number(t.replace(/[%\s]/g, '')); return t.trim() !== '' && Number.isFinite(n) ? n : undefined; };

function Box({ id, label, value, set, bad, unit = '₹' }: { id: string; label: string; value: string; set: (v: string) => void; bad: boolean; unit?: string }) {
  return (
    <label class="block">
      <span class="text-sm text-ink-muted">{label}</span>
      <span class="mt-1 flex items-center rounded-control border border-line bg-canvas focus-within:border-ink">
        {unit === '₹' && <span class="pl-3 text-ink-muted" aria-hidden="true">₹</span>}
        <input data-calc-in={id} inputMode={keypad(unit, 'decimal')} class="w-full bg-transparent px-2 py-2.5 text-ink tabular-nums outline-none" value={value}
          aria-invalid={bad || undefined} onInput={(e) => set((e.target as HTMLInputElement).value)} />
        {unit !== '₹' && <span class="pr-3 text-ink-muted" aria-hidden="true">{unit}</span>}
      </span>
    </label>
  );
}
function Pick<T extends string>({ id, label, value, set, options }: { id: string; label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <label class="block">
      <span class="text-sm text-ink-muted">{label}</span>
      <select data-calc-in={id} class="mt-1 block w-full rounded-control border border-line bg-canvas px-3 py-2.5 text-ink" value={value}
        onChange={(e) => set((e.target as HTMLSelectElement).value as T)}>
        {options.map(([v, l]) => <option value={v} key={v}>{l}</option>)}
      </select>
    </label>
  );
}
function Out({ items }: { items: [string, string, boolean?][] }) {
  return (
    <dl class="grid gap-4 sm:grid-cols-3">
      {items.map(([l, v, big]) => (
        <div key={l}><dt class="text-sm text-ink-muted">{l}</dt><dd class={`mt-1 tabular-nums text-ink ${big ? 'text-2xl font-semibold' : 'text-lg'}`}>{v}</dd></div>
      ))}
    </dl>
  );
}
const HELP = 'Type an amount: 12 L, 1.2 Cr or 12,00,000.';

function Pmegp({ c, who }: { c: Extract<Calc, { kind: 'pmegp' }>; who: string }) {
  const seed = inr(c.cost, Number.isInteger(c.cost) ? 0 : 2);
  const [cost, setCost] = useState(seed), [category, setCategory] = useState<Category>(c.category);
  const [area, setArea] = useState<Area>(c.area), [activity, setActivity] = useState<Activity>(c.activity);
  const changed = cost !== seed || category !== c.category || area !== c.area || activity !== c.activity;
  const n = read(cost), p = n === undefined ? undefined : pmegpSplit(n, category, area, activity);
  return (<Shell kind={c.kind} who={who} changed={changed}>
    <div class="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <Box id="cost" label="Project cost PMEGP counts" value={cost} set={setCost} bad={n === undefined} />
      <Pick id="activity" label="Sector" value={activity} set={setActivity} options={[['manufacturing', 'Manufacturing'], ['service', 'Service or trading']]} />
      <Pick id="category" label="Who applies" value={category} set={setCategory} options={[['general', 'General category'], ['special', 'Special category']]} />
      <Pick id="area" label="Where" value={area} set={setArea} options={[['urban', 'Town'], ['rural', 'Village']]} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!p ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[[`Margin money, ${p.ratePct}%`, rs(p.margin), true], [`Owner brings, at least ${p.ownPct}%`, rs(p.own)], ['Bank lends, at most', rs(p.loan)], ['Loan repaid after the set-off, at most', rs(p.repaid)]]} />
        {p.capped && <p class="mt-4 text-sm text-ink-muted">The margin money is worked on {rs(p.ceiling)}, PMEGP’s most for this sector.</p>}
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
      <Box id="building" label="Building for it" value={b} set={setB} bad={bn === undefined} />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!p ? <p class="text-ink">{HELP}</p> : (<>
        <Out items={[['PMFME grant', rs(p.grant), true], ['Building counted', rs(p.civil)], ['Cost PMFME counts', rs(p.base)]]} />
        {p.capped && <p class="mt-4 text-sm text-ink-muted">{p.ratePct}% would be {rs(p.worked)}; the grant stops at {rs(p.ceiling)}.</p>}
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
        {f.needsTarun && <p class="mt-4 text-sm text-ink-muted">Tarun Plus opens only to a borrower who has repaid a Tarun loan.</p>}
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
      <Box id="rate" label="Rate a year" value={r} set={setR} bad={rn === undefined} unit="%" />
      <Box id="years" label="Tenure" value={y} set={setY} bad={yn === undefined} unit="years" />
    </div>
    <div aria-live="polite" class="mt-6 border-t border-line pt-5">
      {!e ? <p class="text-ink">Type the loan as 12 L or 12,00,000, the rate as 10.5 and the tenure in years.</p> : (
        <Out items={[['EMI', rs(e.emi), true], ['Interest over the loan', rs(e.interest)], ['Paid in all', rs(e.paid)]]} />
      )}
    </div>
  </Shell>);
}

const HEAD: Record<Calc['kind'], string> = { pmegp: 'Work the margin money', pmfme: 'Work the grant', mudra: 'Find the Mudra level', emi: 'Work the EMI' };

function Shell({ kind, who, changed, children }: { kind: Calc['kind']; who: string; changed: boolean; children: ComponentChildren }) {
  return (
    <div class="rounded-card border border-line p-5 sm:p-6" data-calc>
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="try" class="text-title font-semibold text-ink">{HEAD[kind]}</h2>
        <p class="text-sm text-ink-muted">{changed ? 'Your figures' : `The example: ${who}. Change any figure.`}</p>
      </div>
      {children}
    </div>
  );
}

export default function SchemeCalc({ calc, who }: { calc: Calc; who: string }) {
  return calc.kind === 'pmegp' ? <Pmegp c={calc} who={who} /> : calc.kind === 'pmfme' ? <Pmfme c={calc} who={who} />
    : calc.kind === 'mudra' ? <Mudra c={calc} who={who} /> : <EmiCalc c={calc} who={who} />;
}
