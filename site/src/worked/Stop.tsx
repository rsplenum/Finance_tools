/**
 * Where the figure would go when the engine stops (EDGE1, ledger UX-49.1; Rahul, 13-12-2026: "we need to build error
 * handling and tolerance for extreme cases"). Every engine says why it cannot work a case out: a need ("A larger built-up
 * area: the outer walls and stairs of 2 floors take more than half of it") or a block (a sentence). A page that shows a
 * wait, a bare count or nothing in its place leaves the reader at a dead end, so every tool shows the engine's own reason
 * here, in the answer's type, with a button that opens the answer to change. The words are the engine's; this part only
 * sets them out (CLAUDE.md 12).
 *
 * The walk (`scripts/edge.mjs`) reads `data-stop` as "a reason is shown" and `data-stop-fix` as "it points to an answer".
 */
import { Headline, type HeadState } from './answer/Headline';
import { QUIET } from './parts';
import { STOP } from './stop-words';
import { TELL_US } from '../words';

/** The one way to tell us when a figure is withheld because its two workings do not agree (COPY4, audit P1-02). */
export function TellUs(p: { class?: string }) {
  return <p data-testid="tell-us" class={p.class ?? 'mt-2 max-w-prose text-base text-ink text-pretty'}>{TELL_US.before}<a href={TELL_US.href} class="font-medium text-accent underline underline-offset-2">{TELL_US.link}</a>{TELL_US.after}</p>;
}

export interface StopFix { label: string; go: (e: Event) => void }

/** A need is a thing to give ("A larger built-up area"); in the sentence it reads "It needs a larger built-up area". */
const needed = (r: string) => r.charAt(0).toLowerCase() + r.slice(1);
const ended = (r: string) => (/[.!?]$/.test(r.trim()) ? r.trim() : `${r.trim()}.`);

export function Stop(p: {
  /** The question the tool's answer answers ("What will it cost?"). */
  q: string;
  /** The engine's needs (things to give) or its block (a sentence). */
  needs?: string[]; blocked?: string;
  /** The answer each reason is changed in: a button each, said once. */
  fixes: StopFix[];
  testid?: string; state?: HeadState; class?: string; id?: string;
  /** The block is the engine's two workings not agreeing, so the reader is given the way to tell us; off for a stuck case. */
  contact?: boolean;
}) {
  const needs = p.needs ?? [], [first, ...more] = needs;
  const said = p.blocked ? ended(p.blocked) : first ? ended(STOP.needs(needed(first))) : '';
  const seen = new Set<string>(), fixes = p.fixes.filter((f) => !seen.has(f.label) && seen.add(f.label));
  return <div data-testid={p.testid ?? 'stop'} data-stop class={p.class}>
    <Headline q={p.q} id={p.id} state={p.state ?? 'cannot'}><span role="status"><b>{STOP.head}</b> <span>{said}</span></span></Headline>
    {p.blocked && p.contact !== false && <TellUs />}
    {more.length > 0 && <ul class="mt-2 max-w-prose list-disc pl-5 text-base text-ink text-pretty">{more.map((r) => <li key={r}>{ended(r)}</li>)}</ul>}
    {fixes.length > 0 && <div class="mt-4 flex flex-wrap gap-2">{fixes.map((f) =>
      <button key={f.label} type="button" data-stop-fix class={QUIET} onClick={f.go}>{f.label}</button>)}</div>}
  </div>;
}

/** The line a step shows when what it draws waits on a figure the engine could not work out (UX-49.1: the rooms, a year). */
export function StopLine(p: { reason?: string; testid?: string; fix?: StopFix }) {
  return <div data-testid={p.testid} data-stop class="mt-4">
    <p class="max-w-prose text-base text-ink text-pretty">{STOP.later(p.reason ? ended(needed(p.reason)) : '')}</p>
    {p.fix && <button type="button" data-stop-fix class={`${QUIET} mt-3`} onClick={p.fix.go}>{p.fix.label}</button>}
  </div>;
}
