/** The DSCR demo: Tell (five steps), Findings (two strips on one rupee scale), Adjust (levers that re-run the engine),
 * Report (the real page 1, then the PDF). Every figure is the engine's: see FIGURES in case.ts. */
import { useMemo, useState } from 'preact/hooks';
import { Shell } from '../kit/Shell';
import { Walk, Said } from '../kit/Walk';
import { Strip } from '../kit/Strip';
import { Report } from '../kit/Report';
import { amountOf, numberOf, periodText, ratioText, rs } from '../kit/format';
import type { Field, StepView } from '../kit/types';
import {
  BORROWER_CHOICES, DSCR_AS_TYPED, LONGEST_MONTHS, buildCase, emiAsk, makeItWork, moreRoom, notches, profitNeeded, resultOf, statedFor, withDscrLevers,
  type BorrowerId, type DscrAnswers, type DscrCase, type DscrLevers, type DscrResult,
} from './case';
import { DSCR_SAYS, specOf, stripHead, stripSub, verdictText, wordOf } from './view';

type Typed = Record<string, string>;
type Moment = 'tell' | 'findings' | 'adjust' | 'report';
const NONE = '0';
let revealed = false;

/** The typed text as the engine's answers; a None tap is 0. */
function answersOf(t: Typed): DscrAnswers {
  const A = (k: string) => (t[k] ? amountOf(t[k]) : undefined), N = (k: string) => (t[k] ? numberOf(t[k]) : undefined);
  return { borrower: (t.borrower || undefined) as BorrowerId | undefined, profit: A('profit'), depreciation: A('depreciation'), cc: A('cc'), growth: N('growth'), emi: A('emi'), drawings: A('drawings'), amount: A('amount'), rate: N('rate'), years: N('years') };
}

function stepsOf(t: Typed, nones: Set<string>): StepView[] {
  const a = answersOf(t), stated = statedFor(a);
  const f = (id: string, x: Omit<Field, 'id' | 'value'>): Field => ({ id, ...x, value: t[id] ?? '', isNone: nones.has(id) });
  const at = (k: string) => stated.filter((s) => s.at === k).map(({ id, shown, why, what }) => ({ id, shown, why, what }));
  const steps: Omit<StepView, 'done'>[] = [
    { id: 'borrower', title: 'Who borrows', stated: at('borrower'), fields: [f('borrower', { label: 'Who is borrowing?', kind: 'choice', choices: BORROWER_CHOICES })] },
    { id: 'pl', title: "This year's profit and loss", stated: at('pl'), fields: [
      f('profit', { label: 'What is the profit before interest, depreciation and tax this year?', kind: 'amount', hint: 'This financial year, as the accounts will show it' }),
      f('depreciation', { label: 'How much depreciation is in it?', kind: 'amount', none: 'None' }),
      f('cc', { label: 'How much interest goes on a cash credit or overdraft this year?', kind: 'amount', none: 'None' }),
    ] },
    { id: 'growth', title: 'Sales growth', stated: at('growth'), fields: [f('growth', { label: 'By how much will sales grow each year?', kind: 'pct', unit: '% a year', none: 'No growth', hint: 'Profit grows at the same rate as sales.' })] },
    { id: 'monthly', title: 'Paid out each month', stated: at('monthly'), fields: [
      f('emi', { label: 'How much goes in EMIs each month?', kind: 'amount', none: 'None', hint: emiAsk(a.borrower) }),
      ...(a.borrower === 'proprietor' ? [f('drawings', { label: 'How much do you take home each month to live on?', kind: 'amount', none: 'None' })] : []),
    ] },
    { id: 'loan', title: 'The new loan', stated: at('loan'), fields: [
      f('amount', { label: 'How much do you want to borrow?', kind: 'amount' }),
      f('rate', { label: 'At what interest rate?', kind: 'pct', unit: '% a year' }),
      f('years', { label: 'Over how many years?', kind: 'years', unit: 'years', hint: 'Repayment period' }),
    ] },
  ];
  return steps.map((s) => ({ ...s, done: s.fields.every((x) => x.value !== '' || x.isNone) }));
}

const EXAMPLE: Typed = { borrower: 'proprietor', profit: '12,00,000', depreciation: '1,00,000', cc: NONE, growth: '10', emi: '25,000', drawings: '40,000', amount: '25,00,000', rate: '11', years: '5' };

/** The DSCR's own check on a field: the longest repayment the engine allows. */
const check = (f: Field) => {
  if (f.id === 'years' && f.value) { const n = numberOf(f.value); if (n !== undefined && n * 12 > LONGEST_MONTHS) return `The longest repayment is ${LONGEST_MONTHS / 12} years.`; }
  if (f.id === 'rate' && f.value) { const n = numberOf(f.value); if (n !== undefined && (n <= 0 || n >= 100)) return 'Write a rate above 0 and below 100.'; }
  if (f.id === 'amount' && f.value) { const n = amountOf(f.value); if (n !== undefined && n <= 0) return 'Write the amount of the loan.'; }
  return undefined;
};

function Strips({ r }: { r: DscrResult }) {
  const specs = r.strips.map(specOf), reveal = !revealed;
  revealed = true;
  return (
    <div class="strips">
      {r.strips.map((s, i) => (
        <section class="strip" key={s.key} aria-label={stripHead(s)}>
          <div class="strip-head">
            <h3 class="t20">{stripHead(s)}</h3>
            <span class={`word ${s.meets ? 'meets' : 'short'}`}>{wordOf(s)}</span>
          </div>
          <p class="note">{stripSub(s)}</p>
          <Strip spec={specs[i]} all={[specs[i]]} reveal={reveal}
            label={`Cash for the loans ${rs(s.available)} against loan payments ${rs(s.service)}${s.short ? `, short ${rs(s.short)}` : ''}`} />
        </section>
      ))}
    </div>
  );
}

function Years({ r }: { r: DscrResult }) {
  const low = r.statement.minimum?.fy, t = r.strips.find((s) => s.key === 'lowest')?.target ?? 0;
  return (
    <section class="years" aria-labelledby="yy">
      <h2 class="t20" id="yy">Year by year</h2>
      <table>
        <thead><tr><th scope="col">Year</th><th scope="col">Cash for the loans</th><th scope="col">Loan payments</th><th scope="col">DSCR</th></tr></thead>
        <tbody>
          {r.statement.rows.filter((x) => x.counted).map((x) => {
            const short = x.fy === low && (x.dscr ?? 0) < t;
            return (
              <tr key={x.fy}>
                <td>FY {x.fy}</td>
                <td class="c" data-k="Cash">{rs(x.available)}</td>
                <td class="c" data-k="Payments">{rs(x.service)}</td>
                <td class={`r${short ? ' low' : ''}`}>{x.dscr === undefined ? '' : ratioText(x.dscr, t)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function LoanLine({ r, t, typed }: { r: DscrResult; t: Typed; typed: boolean }) {
  // Typed figures in ballpoint; once a lever or a plan has moved the loan, the engine's figures in print (rule 2).
  const k = typed ? "pen" : "print";
  return (
    <p class="loanline">
      Loan <span class={k}>{rs(r.loan.amount)}</span> at <span class="pen">{t.rate}%</span> over <span class={k}>{periodText(r.loan.instalments)}</span>, EMI <span class="print">{rs(r.emi)}</span> a month
    </p>
  );
}

function Adjust({ c, r, levers, setLevers, t }: { c: DscrCase; r: DscrResult; levers: DscrLevers; setLevers: (l: DscrLevers) => void; t: Typed }) {
  const [own, setOwn] = useState(''), [ownNone, setOwnNone] = useState(false), [keep, setKeep] = useState(false);
  const [undo, setUndo] = useState<{ was: DscrLevers; say: string } | null>(null);
  const n = useMemo(() => notches(c, levers), [c, levers]), now = withDscrLevers(c, levers).loan;
  const typedAmount = c.loan.amount, room = moreRoom(c.loan), min = Math.min(100000, typedAmount);
  const pos = (v: number, lo: number, hi: number) => `${Math.max(0, Math.min(100, ((v - lo) / Math.max(1, hi - lo)) * 100))}%`;
  const need = r.verdict === 'meets' ? undefined : profitNeeded(c, levers);
  const most = ownNone ? 0 : amountOf(own);
  const work = () => {
    const p = makeItWork(c, most ?? 0, keep, levers);
    if (!p) return;
    const next = { cut: p.levers.cut, more: p.levers.more, profit: 0 }, y = withDscrLevers(c, next);
    const left = p.works && p.levers.profit === 0 ? 'It meets both benchmarks.' : `A profit of ${rs(withDscrLevers(c, p.levers).proj[0].pbdit)} this year would still be needed.`;
    setUndo({ was: levers, say: `Loan ${rs(y.loan.amount)} over ${periodText(y.loan.instalments)}. ${left}` });
    setLevers(next);
  };
  return (
    <div>
      <h2 class="t28" id="adjust-h">Adjust</h2>
      <p class="lead">Move a lever and the answer is worked again.</p>
      <div class="lever">
        <div class="lever-head"><label for="lv-amount" class="print">Loan amount</label><span class="print t20">{rs(now.amount)}</span></div>
        <div class="range-wrap">
          <input id="lv-amount" type="range" min={min} max={typedAmount} step={10000} value={typedAmount - levers.cut}
            aria-valuetext={rs(now.amount)} onInput={(e) => setLevers({ ...levers, cut: typedAmount - Number((e.currentTarget as HTMLInputElement).value) })} />
          {n.amount !== undefined && n.amount >= min && n.amount <= typedAmount && <span class="tick" style={{ left: pos(n.amount, min, typedAmount) }} aria-hidden="true" />}
        </div>
        {n.amount !== undefined && <p class="notch">Works at {rs(n.amount)} or less</p>}
      </div>
      <div class="lever">
        <div class="lever-head"><label for="lv-term" class="print">Repayment period</label><span class="print t20">{periodText(now.instalments)}</span></div>
        <div class="range-wrap">
          <input id="lv-term" type="range" min={c.loan.instalments} max={c.loan.instalments + room} step={1} value={c.loan.instalments + levers.more} disabled={room === 0}
            aria-valuetext={periodText(now.instalments)} onInput={(e) => setLevers({ ...levers, more: Number((e.currentTarget as HTMLInputElement).value) - c.loan.instalments })} />
          {n.instalments !== undefined && n.instalments >= c.loan.instalments && <span class="tick" style={{ left: pos(n.instalments, c.loan.instalments, c.loan.instalments + room) }} aria-hidden="true" />}
        </div>
        {n.instalments !== undefined && <p class="notch">Works at {periodText(n.instalments)} or longer</p>}
        {room === 0 && <p class="note">The loan already runs the longest the lender allows.</p>}
      </div>
      {need !== undefined && <p class="profitline">With no other change, a profit of <span class="print">{rs(need)}</span> this year meets both benchmarks.</p>}
      <div class="lever">
        <h3 class="t20">Make it work</h3>
        <div class="field">
          <label for="f-own">How much of your own money can you add?</label>
          <p class="hint">It brings the loan down by as much</p>
          <div class="entry">
            <div class="box"><span class="pre" aria-hidden="true">₹</span><input id="f-own" inputMode="numeric" value={ownNone ? '' : own} placeholder={ownNone ? 'None' : undefined}
              onInput={(e) => { setOwnNone(false); setOwn((e.currentTarget as HTMLInputElement).value); }} /></div>
            <button type="button" class="tap" aria-pressed={ownNone} onClick={() => { setOwnNone(true); setOwn(''); }}>None</button>
          </div>
        </div>
        <label class="lock"><input type="checkbox" checked={keep} onChange={(e) => setKeep((e.currentTarget as HTMLInputElement).checked)} /> Keep the repayment period</label>
        <div class="actions"><button type="button" class="ghost" style={{ minHeight: '44px', padding: '8px 18px', fontSize: '17px' }} onClick={work} disabled={most === undefined}>Make it work</button></div>
        {most === undefined && <p class="note">Write your own money, or tap None, to make it work.</p>}
      </div>
      {undo && (
        <div class="undo" role="status">
          <span>{undo.say}</span>
          <button type="button" class="link" onClick={() => { setLevers(undo.was); setUndo(null); }}>Undo</button>
        </div>
      )}
      <p class="note" style={{ marginTop: '12px' }}>Your typed loan was <span class="pen">{rs(typedAmount)}</span> over <span class="pen">{t.years} years</span>.</p>
    </div>
  );
}

export default function DscrApp() {
  const [t, setT] = useState<Typed>({}), [nones, setNones] = useState<Set<string>>(new Set());
  const [at, setAt] = useState(0), [moment, setMoment] = useState<Moment>('tell'), [levers, setLevers] = useState<DscrLevers>(DSCR_AS_TYPED);
  const steps = stepsOf(t, nones);
  const built = useMemo(() => (steps.every((s) => s.done) ? buildCase(answersOf(t)) : undefined), [t, nones]);
  const c = built && 'case' in built ? built.case : undefined;
  const r = useMemo(() => (c ? resultOf(c, levers) : undefined), [c, levers]);
  const res = r && 'strips' in r ? r : undefined;

  const onField = (id: string, v: string) => { setT({ ...t, [id]: v }); if (nones.has(id)) { const n = new Set(nones); n.delete(id); setNones(n); } setLevers(DSCR_AS_TYPED); };
  const onNone = (id: string) => { setT({ ...t, [id]: NONE }); setNones(new Set(nones).add(id)); setLevers(DSCR_AS_TYPED); };
  const next = () => {
    const i = steps.findIndex((s, k) => k > at && !s.done), j = i >= 0 ? i : steps.findIndex((s) => !s.done);
    if (j >= 0) setAt(j); else { setAt(-1); setMoment('findings'); window.scrollTo(0, 0); }
  };
  const change = (i: number) => { setAt(i); setMoment('tell'); };
  const example = () => { setT(EXAMPLE); setNones(new Set(['cc'])); setAt(-1); setMoment('findings'); };

  if (moment === 'tell' || !res || !c) return (
    <Shell>
      <div class="column">
        <h1 class="t36">Can the business repay this loan?</h1>
        <p class="lead">Five steps about the business and the loan, then the answer and a report to take to your lender.</p>
        <Walk steps={steps} at={at < 0 ? steps.findIndex((s) => !s.done) : at} onField={onField} onNone={onNone} onContinue={next} onChange={change} check={check} example={example} />
        {built && 'needs' in built && at < 0 && <p class="err">Still needed: {built.needs.join(', ')}.</p>}
      </div>
    </Shell>
  );

  const typed = { amount: rs(c.loan.amount), rate: `${t.rate}% a year`, years: periodText(c.loan.instalments) };
  return (
    <Shell>
      {moment === 'report' ? (
        <Report file="Repayment capacity.pdf" pages="4 pages: repayment capacity, year by year, repayment schedule, facts and basis" onBack={() => setMoment('findings')}
          make={async (name) => { const m = await import('./report'); return m.dscrReport(res, steps, name, { ...typed, amount: rs(res.loan.amount), years: periodText(res.loan.instalments), moved: levers.cut !== 0 || levers.more !== 0 }); }} />
      ) : (
        <div class="findings">
          <div class="picture">
            {moment === 'adjust' && <button type="button" class="link" onClick={() => setMoment('findings')}>Back to the answer</button>}
            <div class="verdict">
              <h1 class={moment === 'adjust' ? 't28' : 't36'} style={{ color: res.verdict === 'meets' ? 'var(--ink)' : 'var(--red)' }}>{verdictText(res)}</h1>
              <LoanLine r={res} t={t} typed={levers.cut === 0 && levers.more === 0} />
              <p class="note">{DSCR_SAYS}</p>
            </div>
            <Strips r={res} />
            {moment === 'findings' && res.verdict !== 'meets' && (() => { const need = profitNeeded(c, levers); return need !== undefined ? <p class="profitline">With no other change, a profit of <span class="print">{rs(need)}</span> this year meets both benchmarks.</p> : null; })()}
            {moment === 'adjust' && <Adjust c={c} r={res} levers={levers} setLevers={setLevers} t={t} />}
            <div class="actions">
              {moment === 'findings' && res.verdict !== 'meets'
                ? <><button type="button" class="primary" onClick={() => setMoment('adjust')}>Adjust</button><button type="button" class="link" onClick={() => setMoment('report')}>Get the report as it stands</button></>
                : <button type="button" class="primary" onClick={() => setMoment('report')}>Get the report</button>}
            </div>
            {moment === 'findings' && <Years r={res} />}
          </div>
          <aside class="answers" aria-labelledby="ans-h">
            <h2 id="ans-h">Your answers</h2>
            <Said steps={steps} onChange={change} />
          </aside>
        </div>
      )}
    </Shell>
  );
}
