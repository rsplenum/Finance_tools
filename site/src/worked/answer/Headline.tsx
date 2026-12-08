/**
 * Every tool's answer in the DSCR's headline type (UX-19.4, Rahul, 06-12-2026: "replicate that only the font styling to all
 * the modules"): the question small and muted on its line, the one word (a <b> in the answer) very large in the heading
 * face, then the answer sentence. The type is the DSCR's own rules (`.ans[data-ask='first']` in global.css, as `Asked`
 * draws them), one style in one place; `.ans-fit` only sizes it to the column it stands in, so a side panel and a phone
 * hold it as the DSCR's column does, and a wide column is filled rather than left with a phone's line.
 *
 * It decides nothing: the words and figures are the tool's, handed in; the heading keeps the tool's own test ids.
 */
import type { ComponentChildren } from 'preact';
import { keepYears } from '../../fields';

export type HeadState = 'carries' | 'short' | 'cannot' | 'wait';

/** The auditor's tick (fields.tsx `Tick`) at the large word's own size, beside "Works". */
export const WordTick = () => <svg aria-hidden="true" viewBox="0 0 20 16" class="mr-[0.18em] inline-block h-[0.5em] w-[0.62em] align-[0.08em] text-ink" fill="none"
  stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.6c1.5.9 2.9 2.3 4.1 3.9C8.8 8.7 12.9 4.1 18.4 1.6" /></svg>;

/** On a large word that is a figure: its length, so a long one (₹1,40,52,000) steps down to stay inside its column. */
export const chars = (word: string) => ({ '--chars': word.length });

/** The first rupee figure in an answer's sentence: what the engine said, as it said it ("₹13.97 lakh", "₹1,04,00,000"). */
const FIGURE = /₹\s?[\d,]+(?:\.\d+)?(?:\s(?:lakh|crore|Cr|L)\b)?/;

/**
 * The answer's figure, marked in its own sentence (POL2, UX-32 §1): the sentence reads the same, word for word, to a
 * screen reader and a test; on screen the figure stands on its own line at the ladder's top (`b[data-fig]`, global.css),
 * a comma after it riding with it. Marks only: nothing is worked out here. A sentence with no rupee figure is left as is.
 */
export function Fig({ text, testid }: { text: string; testid?: string }) {
  const m = FIGURE.exec(text);
  if (!m) return <>{keepYears(text)}</>;
  const after = text.slice(m.index + m[0].length), punct = /^[,;.]/.exec(after)?.[0] ?? '';
  return <>{keepYears(text.slice(0, m.index))}<b data-fig data-testid={testid} style={chars(m[0])}>{m[0]}{punct && <span class="ans-punct">{punct}</span>}</b>{keepYears(after.slice(punct.length))}</>;
}

/** A verdict's head and what it counts ("Does not work yet" | " 2 ratios short"): the head large, the count at the
 * sentence's size after a colon only a screen reader hears, so a long verdict never fills the screen (POL2). */
export const head = (work: string) => { const i = work.indexOf(': '); return i < 0 ? work : work.slice(0, i); };
export const rest = (work: string) => { const i = work.indexOf(': '); return i < 0 ? '' : work.slice(i + 1); };

export function Headline(p: {
  /** The question the answer answers, in the user's words. */
  q: ComponentChildren;
  /** The answer: a <b> in it is the one large word; the rest is the sentence. */
  children: ComponentChildren;
  /** 'short' and 'cannot' set a longer word a step smaller (the DSCR's rule); 'wait' a provisional answer, quieter. */
  state?: HeadState; level?: 2 | 3; id?: string; testid?: string; class?: string;
  /** The heading's own attributes the tool's checks read (data-answer, data-verdict-head). */
  attrs?: Record<string, string | boolean | undefined>;
  /** The page's answer is in (POL2): the tool's intro folds away (`data-answered`, global.css). Never for a waiting answer. */
  answered?: boolean;
  /** A verdict under the page's own answer (`Verdict`): its word stays at the section's size, under the page title. */
  second?: boolean;
}) {
  const H = p.level === 3 ? 'h3' : 'h2';
  return <div data-ask="first" data-state={p.state} data-answered={p.answered ? '' : undefined} class={`ans ans-fit ${p.second ? 'ans-second ' : ''}${p.class ?? ''}`}>
    <H id={p.id} data-testid={p.testid} class="ans-qa" {...p.attrs}>
      <span class="ans-q">{p.q}</span>{' '}
      <span class="ans-a">{p.children}</span>
    </H>
  </div>;
}
