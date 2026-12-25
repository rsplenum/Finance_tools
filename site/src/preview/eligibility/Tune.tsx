/**
 * The tuning of a loan (the design's "Make it fit" and "Set it yourself"): the ready ways the engine found, then one slider
 * for each answer that moves the loan. Nothing is worked out here: a way and a slider each write an answer of the case, and
 * the figures beside them are the engine's (`EligibilityPreview.tsx` builds them). Every move of a slider
 * writes its answer, and the engine's checked run answers it.
 */
import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';

/** A ready way: one tap sets the case to it. */
export interface Choice { id: string; title: string; sub?: string; on: boolean; go: () => void }
/** One slider: `fill` marks how far the track is good (the most that fits), where that is not the thumb itself. */
export interface Slide { id: string; label: string; text: string; value: number; min: number; max: number; step: number; fill?: number; move: (v: number) => void }
export interface Tuning {
  /** The tuning is open. */
  on: boolean;
  /** The loan misses and the reader has not yet chosen to tune it or to carry on. */
  short: boolean;
  start: () => void; done: () => void; undo: () => void;
  /** The loan as it stands now fits. */
  fits: boolean;
  /** The case differs from the one the tuning opened on. */
  changed: boolean;
  title: string; ways: Choice[]; slides: Slide[];
  /** The verdict in a few words, the engine's. */
  word?: string;
  /** The engine's two workings of this case disagree: the answer is held back, and the tool's own card says so here. */
  held?: boolean;
}

function Slider({ s }: { s: Slide }) {
  const part = (v: number) => (s.max > s.min ? Math.max(0, Math.min(1, (v - s.min) / (s.max - s.min))) : 0);
  const marked = s.fill !== undefined, f = part(marked ? s.fill! : s.value);
  return <label class="slide" data-testid={`elig-slide-${s.id}`}>
    <span class="row"><span class="k">{s.label}</span><span class="v" data-testid={`elig-slide-${s.id}-value`}>{s.text}</span></span>
    <input class="rg" type="range" min={s.min} max={s.max} step={s.step} value={s.value} aria-valuetext={s.text}
      style={{ '--f': `calc(13px + (100% - 26px) * ${f})`, '--c1': marked ? 'var(--good)' : 'var(--hot)', '--c2': marked ? 'var(--bad)' : 'var(--line)' }}
      onInput={(ev) => s.move(Number(ev.currentTarget.value))} />
  </label>;
}

export function Tune({ t, answer }: { t: Tuning; answer: ComponentChildren }) {
  const [full, setFull] = useState(false);
  return <div class="in" data-testid="elig-tune" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
    {t.ways.length > 0 && <section aria-labelledby="elig-ways-h" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <h2 id="elig-ways-h" class="h2">{t.title}</h2>
      {t.ways.map((w) => <button key={w.id} type="button" class="way" data-testid={`elig-fit-${w.id}`} aria-pressed={w.on} onClick={w.go}>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}><span class="t">{w.title}</span>{w.sub && <span class="s">{w.sub}</span>}</span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M3.5 9.5 7.5 13.5 14.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>)}
    </section>}
    <section aria-labelledby="elig-slides-h" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <h2 id="elig-slides-h" class="h2">Set it yourself</h2>
      {t.slides.map((s) => <Slider key={s.id} s={s} />)}
    </section>
    {t.held && <div class="in" data-testid="elig-tune-held">{answer}</div>}
    <div class="mf-foot" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <button type="button" data-testid="elig-tune-done" class={t.fits ? 'pill' : 'pill line'} onClick={t.done}>{t.fits ? 'See the report' : 'Carry on anyway'}</button>
      {t.changed && <button type="button" data-testid="elig-tune-undo" class="pill bare" onClick={t.undo}>Undo</button>}
      <span role="status" data-testid="elig-tune-word" style={{ flex: 1, minWidth: 0, textAlign: 'right', fontSize: '15px', fontWeight: 600, color: t.fits ? 'var(--good)' : 'var(--bad)' }}>{t.word}</span>
    </div>
    {!t.held && <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <button type="button" data-testid="elig-full" class="fine" aria-expanded={full} onClick={() => setFull((f) => !f)}>
        <span style={{ flex: 1, fontWeight: 600 }}>The answer in full</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" style={{ transform: full ? 'rotate(180deg)' : undefined, transition: 'transform .3s' }}><path d="M2 4.5 7 9.5 12 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      {full && <div class="in">{answer}</div>}
    </div>}
  </div>;
}
