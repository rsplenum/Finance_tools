/**
 * The answer card's figures (REV43c, Rahul's image 1), one part the project report and the DSCR share (docs/TWINS.md):
 * three figures in a row (the largest loan it can repay, the loan asked, the headroom or the shortfall), then "How it
 * compares", one bar of the ask against the largest, then, where the tool has it, the year with least to spare as one
 * sum: cash for the loan ÷ the cover a bank keeps = what it can pay.
 *
 * It decides nothing: every amount is the engine's, handed in as numbers and as the tool's own text; only each bar's
 * place on the scale is worked here.
 */
import type { ComponentChildren } from 'preact';
import { rupees } from '../../money';

export interface CardFigure { label: string; value: string; note?: string; tone?: 'good' | 'bad' }

export interface AnswerFiguresView {
  /** The largest loan it can repay, the loan asked, the headroom or the shortfall: in that order. */
  figures: [CardFigure, CardFigure, CardFigure];
  /** The bar: the largest and the asked as amounts, on one scale. */
  most: number; asked: number;
  /** The words on the bar's two marks. */
  mostLabel: string; askedLabel: string;
}

/** The figures from the engine's largest loan and the loan asked; the headroom is the engine's (`roomOf`). */
export function answerFigures(most: number, asked: number, room: { room: number; roomPct: number }, opts: { mostLabel?: string } = {}): AnswerFiguresView {
  const short = most < asked, mostLabel = opts.mostLabel ?? 'Largest loan it can repay';
  return {
    figures: [
      { label: mostLabel, value: rupees(most) },
      { label: 'Loan asked', value: rupees(asked) },
      short ? { label: 'Short by', value: rupees(asked - most), note: 'more than it can repay', tone: 'bad' }
        : { label: 'Headroom', value: rupees(room.room), note: `${room.roomPct.toFixed(1)}% above the ask`, tone: 'good' },
    ],
    most, asked, mostLabel: short ? 'It can repay' : 'Largest', askedLabel: 'Asked',
  };
}

/** The three figures and the bar. `testid` goes on the figures' row, so a check reads the three together. `from` drops
 * the figures a sentence above already says (the DSCR's answer names the largest and the ask): said once. */
export function AnswerFigures({ v, testid, from = 0, children }: { v: AnswerFiguresView; testid?: string; from?: number; children?: ComponentChildren }) {
  const shown = v.figures.slice(from);
  const top = Math.max(v.most, v.asked, 1), at = (n: number) => `${Math.min(100, (Math.max(0, n) / top) * 100)}%`;
  const short = v.most < v.asked;
  return <div class="card-figs" data-testid="answer-figures">
    <dl data-testid={testid} class="card-figs-row" style={{ '--n': shown.length }}>
      {shown.map((f, i) => <div key={f.label} class="card-fig" data-i={i}>
        <dt class="card-fig-label">{f.label}</dt>
        <dd class={`card-fig-value num ${f.tone === 'bad' ? 'text-bad' : f.tone === 'good' ? 'text-good' : 'text-ink'}`}>{f.value}</dd>
        {f.note && <dd class="card-fig-note">{f.note}</dd>}
      </div>)}
    </dl>
    <div class="card-compare">
      <p class="card-compare-head">How it compares</p>
      {/* The largest in ink, the ask a marigold line; a shortfall is the dashed stretch from the largest to the ask. */}
      <div aria-hidden="true" class="card-bar">
        <span class="card-bar-most" style={{ width: at(v.most) }} />
        {short && <span class="card-bar-gap" style={{ left: at(v.most), width: `calc(${at(v.asked)} - ${at(v.most)})` }} />}
        <span class="card-bar-ask" style={{ left: `calc(${at(v.asked)} - 1px)` }} />
      </div>
      <p aria-hidden="true" class="card-bar-keys"><span><i class="card-key-most" />{v.mostLabel}</span><span><i class="card-key-ask" />{v.askedLabel}</span></p>
    </div>
    {children}
  </div>;
}

/** The year with least to spare as one sum (UX-43.7): the year named, then cash ÷ cover = what it can pay, each part
 * with its label under it. */
export function LeastSum({ head, parts, testid }: { head: string; parts: [CardFigure, CardFigure, CardFigure]; testid?: string }) {
  return <div data-testid={testid} class="card-sum">
    <p class="card-sum-head">{head}</p>
    <p class="card-sum-row">
      {parts.map((x, i) => <span key={x.label} class="card-sum-part">
        {i > 0 && <span aria-hidden="true" class="card-sum-op">{i === 1 ? '÷' : '='}</span>}
        <span class="card-sum-cell"><span class={`card-sum-value num ${i === 2 ? 'font-semibold text-ink' : 'text-ink'}`}>{x.value}</span>
          <span class="card-sum-label">{i === 1 ? <><span class="sr-only">divided by </span>{x.label}</> : i === 2 ? <><span class="sr-only">equals </span>{x.label}</> : x.label}</span></span>
      </span>)}
    </p>
  </div>;
}
