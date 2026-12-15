/** The eligibility demo: Tell (five steps, the engine's own questions), Findings (the largest loan and a month drawn on one
 * rupee scale), Adjust (the engine's plans, with locks), Report. Every figure is the engine's: FIGURES in case.ts. */
import { useMemo, useState } from 'preact/hooks';
import { Shell } from '../kit/Shell';
import { Walk, Said } from '../kit/Walk';
import { Strip } from '../kit/Strip';
import { Report } from '../kit/Report';
import { periodText, rs } from '../kit/format';
import { applyPlan, MISSING_WORDS, plansLeft, resultOf, stepsOf, todayOf, type Answers, type EligLockId, type EligResult } from './case';
import { limitText, monthSpec, planText, wantedText } from './view';

type Moment = 'tell' | 'findings' | 'adjust' | 'report';
let revealed = false;

const EXAMPLE: Answers = {
  dob: '1990-03-01', kind: 'salary', verifiable: 'yes', continuous: 'yes', retireAge: '60', gross: '1,50,000', deductions: '30,000',
  hasVariable: 'no', hasBonus: 'no', emi: '20,000', loanPays: 'all', value: '90,00,000', margin: '20', letting: 'no', rate: '8.75', years: '20', wanted: '70,00,000',
};

function Months({ r }: { r: EligResult }) {
  const specs = r.strips.map(monthSpec), reveal = !revealed;
  revealed = true;
  return (
    <div class="strips">
      {r.strips.map((m, i) => (
        <section class="strip" key={m.key} aria-label={m.title}>
          <div class="strip-head">
            <h3 class="t20">{m.title}</h3>
            {m.key === 'wanted' && <span class={`word ${m.fits ? 'meets' : 'short'}`}>{m.fits ? 'Fits' : 'Short'}</span>}
          </div>
          <Strip spec={specs[i]} all={specs} reveal={reveal}
            label={`${m.title}: income ${rs(m.income)}; ${m.parts.map((p) => `${p.label.toLowerCase()} ${rs(p.amount)}`).join('; ')}${m.short ? `; over by ${rs(m.short)} a month` : ''}`} />
        </section>
      ))}
    </div>
  );
}

function Adjust({ r, a, setA }: { r: EligResult; a: Answers; setA: (a: Answers) => void }) {
  const [locks, setLocks] = useState<EligLockId[]>([]), [undo, setUndo] = useState<{ was: Answers; say: string } | null>(null);
  const plans = plansLeft(r.mend, locks);
  const flip = (l: EligLockId) => setLocks(locks.includes(l) ? locks.filter((x) => x !== l) : [...locks, l]);
  return (
    <div>
      <h2 class="t28">Make the loan fit</h2>
      <p class="lead">Each way below is worked from your answers. Use one and the answer is worked again.</p>
      <fieldset class="locks">
        <legend class="print">Keep as it is</legend>
        <label class="lock"><input type="checkbox" checked={locks.includes('money')} onChange={() => flip('money')} /> The loan amount</label>
        <label class="lock"><input type="checkbox" checked={locks.includes('terms')} onChange={() => flip('terms')} /> The period and the way of repaying</label>
      </fieldset>
      {plans.length === 0 && <p class="note">No way is left with both kept. Untick one to see the ways.</p>}
      {plans.map((p) => {
        const t = planText(p);
        return (
          <div class="plan-card" key={`${p.id}-${p.way ?? ''}`}>
            <p class="t20">{t.head}</p>
            <p class="note">{t.line}</p>
            <button type="button" class="ghost" style={{ minHeight: '44px', padding: '8px 18px', fontSize: '17px', marginTop: '8px' }}
              onClick={() => { setUndo({ was: a, say: `${t.head}.` }); setA(applyPlan(a, p)); }}>Use this</button>
          </div>
        );
      })}
      {undo && (
        <div class="undo" role="status">
          <span>Used: {undo.say}</span>
          <button type="button" class="link" onClick={() => { setA(undo.was); setUndo(null); }}>Undo</button>
        </div>
      )}
    </div>
  );
}

export default function EligApp() {
  const today = todayOf();
  const [a, setA] = useState<Answers>({}), [at, setAt] = useState(0), [moment, setMoment] = useState<Moment>('tell');
  const steps = useMemo(() => stepsOf(a, today), [a]);
  const allDone = steps.every((s) => s.done);
  const r = useMemo(() => (allDone ? resultOf(a, today) : undefined), [a, allDone]);

  const onField = (id: string, v: string) => setA({ ...a, [id]: v });
  const onNone = (id: string) => setA({ ...a, [id]: '0' });
  const next = () => {
    // The engine's list may open new questions on this step (a salary asks its retirement age): stay until it is whole.
    const fresh = stepsOf(a, today);
    if (at >= 0 && fresh[at] && !fresh[at].done) return;
    const i = fresh.findIndex((s, k) => k > at && !s.done), j = i >= 0 ? i : fresh.findIndex((s) => !s.done);
    if (j >= 0) setAt(j); else { setAt(-1); setMoment('findings'); window.scrollTo(0, 0); }
  };
  const change = (i: number) => { setAt(i); setMoment('tell'); };
  const example = () => { setA(EXAMPLE); setAt(-1); setMoment('findings'); };

  if (moment === 'tell' || !r || r.provisional || r.largest === undefined) return (
    <Shell>
      <div class="column">
        <h1 class="t36">How much can you borrow?</h1>
        <p class="lead">Five steps about you, your income, your loans and the home, then the largest loan your income carries and a report to take to your lender.</p>
        <Walk steps={steps} at={at < 0 ? steps.findIndex((s) => !s.done) : at} onField={onField} onNone={onNone} onContinue={next} onChange={change} example={example} />
        {allDone && r && (r.provisional || r.largest === undefined) && (
          <p class="err">Still needed: {(r.missing.length ? r.missing.map((m) => MISSING_WORDS[m] ?? m) : ['a loan this income can carry']).join(', ')}.</p>
        )}
      </div>
    </Shell>
  );

  const wt = wantedText(r), short = r.wanted && !r.wanted.fits;
  return (
    <Shell>
      {moment === 'report' ? (
        <Report file="Loan eligibility.pdf" pages="3 pages: eligibility, repayment schedule, facts and basis" onBack={() => setMoment('findings')}
          make={async (name) => { const m = await import('./report'); return m.eligReport(r, steps, name); }} />
      ) : (
        <div class="findings">
          <div class="picture">
            {moment === 'adjust' && <button type="button" class="link" onClick={() => setMoment('findings')}>Back to the answer</button>}
            <div class="verdict">
              <p class="note">The largest loan</p>
              <h1 class={moment === 'adjust' ? 't28' : 't36'}>{rs(r.largest)}</h1>
              <p class="loanline">EMI <span class="print">{rs(r.firstEmi ?? 0)}</span> a month over <span class="print">{periodText(r.months ?? 0)}</span>{r.main !== 'emi' && r.mainLabel ? ` (${r.mainLabel})` : ''}. Interest over the loan <span class="print">{rs(r.interest ?? 0)}</span>.</p>
              <p class="note">{limitText(r)}</p>
              {wt && <p class={short ? 'verdict-line short' : 'verdict-line'}>{wt}</p>}
            </div>
            <Months r={r} />
            {moment === 'adjust' && <Adjust r={r} a={a} setA={setA} />}
            <div class="actions">
              {moment === 'findings' && short && r.mend?.plans.length
                ? <><button type="button" class="primary" onClick={() => setMoment('adjust')}>Make it fit</button><button type="button" class="link" onClick={() => setMoment('report')}>Get the report as it stands</button></>
                : <button type="button" class="primary" onClick={() => setMoment('report')}>Get the report</button>}
            </div>
            {moment === 'findings' && r.others.length > 0 && (
              <details class="others">
                <summary>Other ways of repaying</summary>
                <table class="years">
                  <thead><tr><th scope="col">Way</th><th scope="col">Largest loan</th><th scope="col">First EMI</th></tr></thead>
                  <tbody>{r.others.map((o) => <tr key={o.id}><td>{o.label}</td><td class="c" data-k="Largest">{rs(o.largest)}</td><td class="r">{rs(o.first)}</td></tr>)}</tbody>
                </table>
              </details>
            )}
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
