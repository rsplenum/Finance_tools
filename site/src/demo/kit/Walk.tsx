/**
 * The conversation: steps answered so far read back (each changes with one tap), then the one step being asked, its
 * boxes together with one Continue. Typed text shows in ballpoint; a stand-in shows under its step with its reason.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { statedText, type Field, type StepView } from './types';
import { amountOf, dateText, groupTyped, monthText, numberOf, rs } from './format';

/** What is wrong with a typed answer, in a line, or nothing. */
export function problemOf(f: Field): string | undefined {
  const v = f.value.trim();
  if (!v) return undefined;
  if (f.kind === 'amount') { const n = amountOf(v); return n === undefined || n < 0 ? 'Write an amount, like 15,00,000 or 15 lakh.' : undefined; }
  if (f.kind === 'pct') { const n = numberOf(v); return n === undefined || n < 0 || n >= 100 ? 'Write a percentage from 0 to 99.' : undefined; }
  if (f.kind === 'years' || f.kind === 'age') { const n = numberOf(v); return n === undefined || n <= 0 ? 'Write a number of years, like 7.' : undefined; }
  return undefined;
}
/** What belongs in a blank box, said when Continue finds it. */
const blankSay = (f: Field) => (f.kind === 'choice' ? 'Pick one to go on.' : f.none ? `Write it, or tap ${f.none}.` : 'This is needed for the answer.');

/** A field read back as typed. */
export function readOf(f: Field): string {
  if (f.isNone) return f.none ?? 'None';
  if (!f.value) return f.optional ?? '';
  if (f.kind === 'choice') return f.choices?.find((c) => c.id === f.value)?.label ?? f.value;
  if (f.kind === 'amount') { const n = amountOf(f.value); return n === undefined ? f.value : rs(n); }
  if (f.kind === 'date') return dateText(f.value);
  if (f.kind === 'month') return monthText(f.value);
  if (f.kind === 'pct') return `${f.value}${f.unit ?? '%'}`;
  return `${f.value}${f.unit ? ` ${f.unit}` : ''}`;
}

export interface WalkProps {
  steps: StepView[];
  /** The step being asked, or -1 when every step is answered. */
  at: number;
  onField: (id: string, value: string) => void;
  onNone: (id: string) => void;
  onContinue: () => void;
  onChange: (step: number) => void;
  /** A module's own check on a field (the DSCR's longest repayment), over the kit's. */
  check?: (f: Field) => string | undefined;
  /** Under step 1 only: fill the steps with a fictional case. */
  example?: () => void;
  compact?: boolean;
}

export function SaidStep({ s, onChange, i }: { s: StepView; i: number; onChange: (i: number) => void }) {
  return (
    <section class="said-step" aria-label={s.title}>
      <h3>{s.title}</h3>
      <button type="button" class="change" onClick={() => onChange(i)} aria-label={`Change ${s.title.toLowerCase()}`}>Change</button>
      <dl>
        {s.fields.map((f) => (
          <>
            <dt>{f.label.replace(/\?$/, '')}</dt>
            <dd><span class={f.value || f.isNone ? 'pen' : 'muted'}>{readOf(f)}</span></dd>
          </>
        ))}
      </dl>
      {s.stated.map((x) => <p class="stated" key={x.id}><b>We take: {statedText(x)}.</b> {x.why}</p>)}
    </section>
  );
}
/** Every answered step, read back. */
export function Said({ steps, onChange }: { steps: StepView[]; onChange: (i: number) => void }) {
  return <div class="said">{steps.map((s, i) => (s.done ? <SaidStep key={s.id} s={s} i={i} onChange={onChange} /> : null))}</div>;
}

function FieldBox({ f, err, onField, onNone, first }: { f: Field; err?: string; onField: WalkProps['onField']; onNone: WalkProps['onNone']; first: boolean }) {
  const id = `f-${f.id}`, hintId = `${id}-hint`, errId = `${id}-err`;
  const described = [f.hint ? hintId : '', err ? errId : ''].filter(Boolean).join(' ') || undefined;
  if (f.kind === 'choice') return (
    <div class="field" role="radiogroup" aria-labelledby={`${id}-q`} aria-describedby={described}>
      <span class="q" id={`${id}-q`}>{f.label}</span>
      {f.hint && <p class="hint" id={hintId}>{f.hint}</p>}
      <div class="choices">
        {f.choices?.map((c, i) => (
          <button type="button" role="radio" class="tap" aria-checked={f.value === c.id} data-first={first && i === 0 ? '' : undefined} id={i === 0 ? id : undefined}
            onClick={() => onField(f.id, c.id)}>{c.label}</button>
        ))}
      </div>
      {err && <p class="err" id={errId}>{err}</p>}
    </div>
  );
  const type = f.kind === 'date' ? 'date' : f.kind === 'month' ? 'month' : 'text';
  const mode = f.kind === 'amount' ? 'numeric' : f.kind === 'pct' || f.kind === 'years' || f.kind === 'age' ? 'decimal' : undefined;
  const typed = f.kind === 'amount' && f.value && !f.isNone ? amountOf(f.value) : undefined;
  const shows = typed !== undefined && rs(typed).replace('₹', '') !== f.value.trim();
  return (
    <div class="field">
      <label for={id}>{f.label}</label>
      {f.hint && <p class="hint" id={hintId}>{f.hint}</p>}
      <div class="entry">
        <div class="box">
          {f.kind === 'amount' && <span class="pre" aria-hidden="true">₹</span>}
          <input id={id} data-first={first ? '' : undefined} type={type} inputMode={mode} autocomplete="off" spellcheck={false}
            value={f.isNone ? '' : f.value} aria-invalid={err ? true : undefined} aria-describedby={described}
            placeholder={f.isNone ? f.none : undefined}
            onInput={(e) => onField(f.id, (e.currentTarget as HTMLInputElement).value)}
            onBlur={(e) => { const v = (e.currentTarget as HTMLInputElement).value; if (f.kind === 'amount' && v) onField(f.id, groupTyped(v)); }} />
          {f.unit && <span class="unit">{f.unit}</span>}
        </div>
        {f.none && <button type="button" class="tap" aria-pressed={Boolean(f.isNone)} onClick={() => onNone(f.id)}>{f.none}</button>}
        {f.optional && <button type="button" class="tap" aria-pressed={!f.value} onClick={() => onField(f.id, '')}>{f.optional}</button>}
      </div>
      {shows && <p class="read">Reads as <span class="pen">{rs(typed)}</span></p>}
      {err && <p class="err" id={errId}>{err}</p>}
    </div>
  );
}

export function Walk(p: WalkProps) {
  const s = p.at >= 0 ? p.steps[p.at] : undefined;
  const [tried, setTried] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => { setTried(false); }, [p.at]);
  // P6: the next step's first box takes focus (not on first open, so the page reads from its top).
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    host.current?.querySelector<HTMLElement>('[data-first]')?.focus();
  }, [p.at]);
  const errs = new Map<string, string>();
  if (s) for (const f of s.fields) {
    const e = p.check?.(f) ?? problemOf(f);
    if (e) errs.set(f.id, e);
    else if (tried && !f.value && !f.isNone && f.optional === undefined) errs.set(f.id, blankSay(f));
  }
  const go = () => {
    if (!s) return;
    const bad = s.fields.find((f) => (p.check?.(f) ?? problemOf(f)) || (!f.value && !f.isNone && f.optional === undefined));
    if (bad) { setTried(true); requestAnimationFrame(() => document.getElementById(`f-${bad.id}`)?.focus()); return; }
    p.onContinue();
  };
  return (
    <div ref={host} class="said">
      {p.steps.map((x, i) => (i === p.at && s ? (
        <form key={x.id} class="ask" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate aria-labelledby="ask-title">
          <p class="progress">Step {p.at + 1} of {p.steps.length}</p>
          <h2 class="t20" id="ask-title">{s.title}</h2>
          {s.fields.map((f, k) => <FieldBox key={f.id} f={f} err={errs.get(f.id)} onField={p.onField} onNone={p.onNone} first={k === 0} />)}
          {s.stated.map((y) => <p class="stated" key={y.id}><b>We take: {statedText(y)}.</b> {y.why}</p>)}
          <div class="actions">
            <button type="submit" class="primary">Continue</button>
            {p.at === 0 && p.example && <button type="button" class="link quiet" onClick={p.example}>Fill with an example</button>}
          </div>
        </form>
      ) : x.done ? <SaidStep key={x.id} s={x} i={i} onChange={p.onChange} /> : null))}
    </div>
  );
}
