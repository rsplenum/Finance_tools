/**
 * One equation, drawn the way a banker writes it, for the guides' cards (EqCard.astro, rendered on the server) and the
 * workbenches' live sums (`Sum` in workbench.tsx) alike, so the two never drift.
 *
 * - A sum or a difference (`+`, `−`) is a mini ledger: a row a part, its label on the left and the figure on the right
 *   with its sign before it, a rule, then the total in bold. One `=` is never written; the rule says it.
 * - The lower of two (`lower`) is the same ledger with no signs: the total row names which one it took.
 * - A product or a quotient (`×`, `÷`) is one strip under the name: each term a figure with its few words under it,
 *   then `=` and the result in bold, the sign kept with the term after it so no line ends on a sign.
 *
 * Every figure comes in as text from the engine (CLAUDE.md 12); nothing is worked out here.
 */
import type { Equation, EqOp, Term } from './report-guides';
import { inr } from '../../../engine/util';

const rs = (n: number) => `₹${inr(n)}`, pct = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
const whole = (n: number) => Math.abs(n - Math.round(n)) < 0.005;
/**
 * PMEGP's margin money as its sum, in whole rupees like every other rupee on the page (Rahul, 24-12-2026, UX-83.7): the
 * rate on the eligible project cost. Where either figure carries paise the engine's exact figures are each rounded, so
 * the sum says "≈" and that it is rounded, never "=" over a product that reads a rupee off.
 */
export function marginSum(sc: { ratePct: number; base: number; subsidy: number }): Equation {
  const rounded = !whole(sc.base) || !whole(sc.subsidy);
  return { name: 'Margin money', op: '×', terms: [pct(sc.ratePct), rs(sc.base)], result: rs(sc.subsidy), ...(rounded ? { about: true as const, as: '(rounded from exact figures)' } : {}) };
}

const SAY: Record<EqOp, string> = { '+': 'plus', '×': 'times', '−': 'minus', '÷': 'divided by' };

/** A term given as one string, "stock ₹31,56,164", split into its words and its figure. The words run up to the first
 * rupee sign; without one, words alone up to the first figure (a formula such as "P × r" stays whole). A term with no words before its figure keeps no label. */
export function termOf(t: string | Term): Term {
  if (typeof t !== 'string') return t;
  let i = t.indexOf('₹');
  if (i > 0 && /[−-]/.test(t[i - 1])) i -= 1;
  if (i > 0 && /[A-Za-z]/.test(t.slice(0, i))) return { label: t.slice(0, i).trim(), value: t.slice(i) };
  const m = /^([A-Za-z][A-Za-z’' ,-]*?)\s+([\d(].*)$/.exec(t);
  return m ? { label: m[1], value: m[2] } : { label: '', value: t };
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** The limit the bank lends is marked in ink, a shortfall in the warning pair (global.css `.expl-row`). */
export function roleOf(name: string): 'limit' | 'short' | undefined {
  return /^(Limit|Bank lends)/.test(name) ? 'limit' : name === 'Margin short' ? 'short' : undefined;
}

/** Which sign stands before term `i`: its own, else the equation's (none before the first, none in a `lower`). */
function signOf(e: Equation, t: Term, i: number): EqOp | undefined {
  if (t.op) return t.op;
  return i === 0 || e.op === 'lower' ? undefined : e.op;
}

/** The whole equation in words, for a screen reader. */
export function spoken(e: Equation): string {
  const ts = e.terms.map(termOf);
  if (e.op === 'lower') return `${e.name} is the lower of ${ts.map((t) => `${t.label} ${t.value}`.trim()).join(' and ')}, which is ${e.result}`;
  const said = ts.map((t, i) => { const s = signOf(e, t, i); return `${s ? `${SAY[s]} ` : ''}${t.label ? `${t.label} ` : ''}${t.value}`; }).join(' ');
  return e.about ? `${e.name} is ${said}, which is about ${e.result} ${e.as ?? ''}`.trim() : `${e.name} equals ${said}, which is ${e.result}`;
}

export function Eq({ e, class: cls = '' }: { e: Equation; class?: string }) {
  const ts = e.terms.map(termOf), role = roleOf(e.name);
  const card = `expl-row rounded-card border border-line px-4 py-3 text-ink tabular-nums ${cls}`;
  if (e.op === '×' || e.op === '÷') return (
    <div class={`${card} eq-strip`} data-role={role} role="math" aria-label={spoken(e)}>
      <p class="eq-name text-ink-muted">{e.name}</p>
      <p class="eq-terms">
        {ts.map((t, i) => { const s = signOf(e, t, i); return (
          <span class="eq-group" key={i}>
            {s && <span class="op text-ink-muted" aria-hidden="true">{s}</span>}
            <span class="eq-term"><span class="eq-val">{t.value}</span>{t.label && <span class="eq-sub text-ink-muted">{cap(t.label)}</span>}</span>
          </span>); })}
        <span class="eq-group">
          <span class="op text-ink-muted" aria-hidden="true">{e.about ? '≈' : '='}</span>
          <span class="eq-term"><strong class="eq-val" data-fig>{e.result}</strong>{e.as && <span class="eq-sub text-ink-muted">{e.as}</span>}</span>
        </span>
      </p>
    </div>
  );
  return (
    <div class={`${card} eq-ledger`} data-role={role} role="math" aria-label={spoken(e)}>
      {ts.map((t, i) => { const s = signOf(e, t, i); return (
        <div class="eq-line" key={i}>
          <span class="eq-label text-ink-muted">{cap(t.label)}</span>
          <span class="op text-ink-muted" aria-hidden="true">{s ?? ''}</span>
          <span class="eq-fig">{t.value}</span>
        </div>); })}
      <span class="eq-rule" aria-hidden="true" />
      <div class="eq-line eq-total">
        <strong class="eq-label">{e.name}{e.op === 'lower' && <span class="font-normal text-ink-muted">, the lower</span>}</strong>
        <span class="op" aria-hidden="true" />
        <strong class="eq-fig" data-fig>{e.result}</strong>
      </div>
    </div>
  );
}
