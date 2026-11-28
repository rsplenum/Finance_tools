/**
 * How far Forms I to VI are filled (CMA4, step 4), under the status while anything is open: Form I's limit, then a bar
 * a year for Forms II and III, each the year's boxes typed, pencilled, not understood and empty, a tap on it opening its
 * first box left to answer (smooth-flow 7: never re-asked, the box itself). Forms IV to VI are the engine's own. The
 * counts are meter.ts's; no figure here.
 */
import { goTo } from '../fields';
import type { Meter as M, MeterForm, MeterYear } from './meter';

const FILL = { typed: 'bg-ink', pencil: 'bg-ink/35', bad: 'bg-bad' } as const;
const KIND = { audited: 'audited', estimate: 'estimate', projection: 'projection' } as const;
const pct = (n: number, of: number) => `${(n / of) * 100}%`;

function said(y: MeterYear) {
  if (!y.given) return `${y.fy}, ${KIND[y.kind]}: left out, nothing typed`;
  const parts = [`${y.typed + y.pencil} of ${y.total} in`, y.pencil && `${y.pencil} pencilled`, y.bad && `${y.bad} not understood`, y.check];
  return `${y.fy}, ${KIND[y.kind]}: ${parts.filter(Boolean).join(', ')}`;
}

function Year({ y, form }: { y: MeterYear; form: string }) {
  const short = y.fy.slice(2), off = !!y.check || y.bad > 0;
  const bar = <span aria-hidden="true" class={`flex h-2 w-full overflow-hidden rounded-full ${y.given ? 'bg-ink/6' : 'border border-dashed border-ink/35'} ${y.check ? 'ring-2 ring-bad' : ''}`}>
    {y.given && (['typed', 'pencil', 'bad'] as const).map((k) => y[k] > 0 && <span key={k} class={FILL[k]} style={{ width: pct(y[k], y.total) }} />)}
  </span>;
  const label = <span aria-hidden="true" class={`text-xs tabular-nums ${off ? 'font-medium text-bad' : 'text-ink-muted'}`}>{short}</span>;
  const cell = 'flex min-h-11 min-w-0 flex-col items-stretch justify-center gap-1 rounded-control px-1 text-center';
  return y.to
    ? <a href={`#${y.to}`} onClick={goTo(y.to)} data-testid={`cma-meter-${form}-${y.id}`} aria-label={`${said(y)}. Go to it`} class={`${cell} hover:bg-ink/6 focus-visible:bg-ink/6`}>{bar}{label}</a>
    : <span data-testid={`cma-meter-${form}-${y.id}`} role="img" aria-label={said(y)} class={cell}>{bar}{label}</span>;
}

function Form({ f }: { f: MeterForm }) {
  const notes = [f.pencil && `${f.pencil} pencilled`, f.bad && `${f.bad} not understood`,
    ...f.years.filter((y) => y.check).map((y) => `${y.fy} ${y.check}`)].filter(Boolean) as string[];
  return <li data-testid={`cma-meter-form-${f.id}`} class="mt-3">
    <p class="flex items-baseline justify-between gap-3 text-sm"><span class="font-medium text-ink">Form {f.id}, {f.title}</span>
      <span data-testid={`cma-meter-count-${f.id}`} class="tabular-nums text-ink-muted">{f.filled} of {f.total}</span></p>
    <div class="mt-1 grid grid-cols-5 gap-1">{f.years.map((y) => <Year key={y.id} y={y} form={f.id} />)}</div>
    {notes.length > 0 && <p class={`text-sm ${f.bad || f.checks ? 'text-bad' : 'text-ink-muted'}`}>{notes.join(' · ')}</p>}
  </li>;
}

export function Meter({ m }: { m: M }) {
  return <div data-testid="cma-meter" class="mt-3 border-t border-line pt-3">
    <p class="text-sm text-ink-muted">Forms I to VI, as filled</p>
    <ul aria-label="Forms I to VI, as filled">
      <li data-testid="cma-meter-form-I" class="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm">
        <span class="font-medium text-ink">Form I, the limit you have today</span>
        {m.limit.done ? <span class="text-ink-muted">In</span>
          : <a href={`#${m.limit.to}`} onClick={goTo(m.limit.to)} class="inline-flex min-h-11 items-center whitespace-nowrap text-link underline underline-offset-4">{m.limit.bad ? 'Not understood: go to it' : 'Go to it'}</a>}
      </li>
      {m.forms.map((f) => <Form key={f.id} f={f} />)}
      <li data-testid="cma-meter-form-IV" class="mt-3 text-sm text-ink-muted">Forms IV to VI are worked out from these once they are whole.</li>
    </ul>
  </div>;
}
