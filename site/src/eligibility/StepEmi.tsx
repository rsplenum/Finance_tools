/**
 * An EMI that rises or falls each year (ELIG-BOOST point 6; Rahul, 30-12-2026: "so the borrower sees the repayment shape
 * instantly"): which way, by how much, and the EMI of every year drawn as a bar, Year 1 against the last. Every figure is
 * the engine's way (`wayRows`); a percentage tapped is an answer like any other, kept and changed in place.
 */
import { useState } from 'preact/hooks';
import type { Way, WayRow } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';
import { BUTTON } from '../fields';
import { stepSays, type PlanStep } from './words';

type Dir = 'step' | 'down';
const PILLS = [3, 5, 8, 10], MOST = 50;
const SAYS: Record<Dir, [string, string]> = { step: ['Step-up', 'EMI rises yearly'], down: ['Step-down', 'EMI falls yearly'] };

/** The EMI of each repayment year, off the schedule itself; a lump sum on top of a month never counts as the EMI. */
export function yearEmis(w: Way): number[] {
  const rows = w.schedule.rows.slice(-w.instalments), out: number[] = [];
  for (let k = 0; k < rows.length; k += 12) {
    const year = rows.slice(k, k + 12), whole = year.slice(0, Math.max(1, k + 12 >= rows.length ? year.length - 1 : 12));
    out.push(Math.min(...whole.map((r) => r.paid)));
  }
  return out;
}

function Years({ w, one }: { w: Way; one?: number }) {
  const ys = yearEmis(w), top = Math.max(...ys, one ?? 0), n = ys.length, gap = n > 15 ? 1.2 : 2, wide = (100 - gap * (n - 1)) / n, y = (v: number) => 40 - (v / top) * 38;
  return <figure class="se-fig" data-testid="elig-step-picture">
    <div class="se-ends"><span>Year 1<b class="num">{rs(ys[0])}/mo</b></span><span>Final year<b class="num">{rs(ys[n - 1])}/mo</b></span></div>
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`EMI in each of ${n} years, from ${rs(ys[0])} per month to ${rs(ys[n - 1])} per month`}>
      {ys.map((v, k) => <rect key={k} x={k * (wide + gap)} y={y(v)} width={wide} height={40 - y(v)} class={k === 0 || k === n - 1 ? 'is-end' : undefined} />)}
      {one !== undefined && <line x1="0" x2="100" y1={y(one)} y2={y(one)} vector-effect="non-scaling-stroke" />}
    </svg>
    {one !== undefined && <figcaption><i aria-hidden="true" />One EMI throughout: <span class="num">{rs(one)}/mo</span></figcaption>}
  </figure>;
}

export interface StepEmiProps { rows: WayRow[]; allowed: Dir[]; pct: Record<Dir, number | undefined>; plan: PlanStep[]; onPct: (d: Dir, pct?: number) => void; onUse: (r: { pick: 1 | WayRow['pick'] }) => void }
export function StepEmi({ rows, allowed, pct, plan, onPct, onUse }: StepEmiProps) {
  const used = rows.find((r) => r.main && (r.id === 'step' || r.id === 'down'))?.id as Dir | undefined;
  const [turn, setTurn] = useState<Dir>(), [own, setOwn] = useState(false), [raw, setRaw] = useState<string>();
  const dir = turn && allowed.includes(turn) ? turn : used ?? allowed.find((d) => pct[d] !== undefined) ?? allowed[0], p = pct[dir], r = rows.find((x) => x.id === dir), one = rows.find((x) => x.id === 'emi')?.way.first;
  const custom = own || (p !== undefined && !PILLS.includes(p)), typed = raw ?? (p !== undefined && custom ? String(p) : ''), n = Number(typed), bad = typed.trim() !== '' && !(n > 0 && n <= MOST);
  const type = (v: string) => { setRaw(v); const x = Number(v); if (v.trim() !== '' && x > 0 && x <= MOST) onPct(dir, x); };
  return <div class="se" data-testid="elig-step" role="group" aria-labelledby="elig-step-h">
    <h4 id="elig-step-h">EMI that changes every year</h4>
    {allowed.length > 1 && <div class="se-turn" role="group" aria-label="Rises or falls">{allowed.map((d) => <button key={d} type="button" data-testid={`elig-step-${d}`} aria-pressed={d === dir}
      onClick={() => { setTurn(d); setOwn(false); setRaw(undefined); }}><b>{SAYS[d][0]}</b><span>{SAYS[d][1]}</span></button>)}</div>}
    <p class="se-ask" id="elig-step-q">{dir === 'step' ? 'Rise in the EMI every year' : 'Fall in the EMI every year'}</p>
    <div class="se-pills" role="group" aria-labelledby="elig-step-q">
      {PILLS.map((x) => <button key={x} type="button" data-testid={`elig-step-pct-${x}`} aria-pressed={!own && p === x} onClick={() => { setOwn(false); setRaw(undefined); onPct(dir, x); }}>{x}%</button>)}
      <button type="button" data-testid="elig-step-custom" aria-pressed={custom} onClick={() => { setOwn(true); setRaw(p !== undefined ? String(p) : ''); }}>Custom</button>
      {custom && <label class="se-own"><span class="sr-only">Percentage every year</span><input data-testid="elig-step-own" type="text" inputMode="decimal" value={typed} aria-invalid={bad || undefined} onInput={(ev) => type(ev.currentTarget.value)} /><span aria-hidden="true">%</span></label>}
    </div>
    {bad && <p role="alert" class="se-bad">Type a percentage above 0 and up to {MOST}.</p>}
    {r && p !== undefined ? <>
      <Years w={r.way} one={one} />
      <p data-testid="elig-step-say" aria-live="polite" class="se-say">{stepSays(r, p)}</p>
      {r.main && plan.length > 1 && plan[0].kind === 'hold' && <p class="se-say">Months {plan[0].from} to {plan[0].to}: {plan[0].brief}.</p>}
      <div class="se-foot">{r.main ? <><span data-testid="elig-step-used" class="se-on">In use for your answer</span><button type="button" class={BUTTON} onClick={() => onUse({ pick: 1 })}>Back to one EMI</button></>
        : <button type="button" data-testid="elig-step-use" class={BUTTON} onClick={() => onUse(r)}>Use this {SAYS[dir][0].toLowerCase()} EMI</button>}</div>
    </> : p !== undefined ? <p class="se-say">No loan amount fits this repayment plan. Try a smaller percentage.</p>
      : <p class="se-say">Pick a percentage to see the EMI year by year.</p>}
  </div>;
}
