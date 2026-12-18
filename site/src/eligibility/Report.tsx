/**
 * The report as Rahul's canvas lays it out (ELIG23 points 20 and 21): its pages lie in a pile in the right pane, in the
 * report's order (the cover once one is chosen, the contents, At a glance, your details); opening one slides the pages
 * before it off to the left and leaves the rest beneath. Buttons under the pile open each page; the cover's appears once a
 * cover is chosen. In the middle, what goes on the cover and the three covers. Nothing here works out a figure (rule 12):
 * the glance is the engine's verdict and bars, the details the borrower's own answers, the cover the paper's own block.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Block, Doc } from '../doc/doc';
import { COVER_STYLES, type CoverStyle, type Trade } from '../doc/cover-art';
import { Paper, sheetOfPart } from '../Paper';

export type View = 'cover' | 'toc' | 'glance' | 'info';
export interface CoverDetails { name?: string; address?: string; bank?: string; by?: string }
export interface CoverState { style?: CoverStyle; details: CoverDetails }

const KEY = 'elig-cover';
const FIELDS: [keyof CoverDetails, string, string][] = [
  ['name', 'Name', 'name'], ['address', 'Address', 'street-address'], ['bank', 'Bank and branch', 'organization'], ['by', 'Prepared by', 'off'],
];

/** The cover's choice and its details, kept on this device between visits (never sent anywhere). */
export function useCover(): [CoverState, (f: (c: CoverState) => CoverState) => void] {
  const [c, setC] = useState<CoverState>({ details: {} });
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v && typeof v === 'object') setC({ style: v.style, details: v.details ?? {} }); } catch { /* nothing kept */ } }, []);
  const put = (f: (c: CoverState) => CoverState) => setC((was) => { const v = f(was); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } return v; });
  return [c, put];
}

/** A cover once one is chosen or a detail for it is typed. */
export const hasCover = (c: CoverState) => !!c.style || FIELDS.some(([k]) => !!c.details[k]?.trim());

/** The paper with its cover (ELIG23 point 20): a cover page and the contents ahead of the paper's own parts, the cover drawn
 * in the chosen style with the details written on it. Words only, never a figure. Without a cover the paper is as it was. */
export function withCover(doc: Doc, c: CoverState, trade: Trade, meta: { kicker: string; title: string; sub?: string; facts: [string, string][] }): Doc {
  if (!hasCover(c) || doc.parts.some((p) => p.blocks.some((b) => b.kind === 'cover'))) return doc;
  const lines = FIELDS.map(([k, label]) => (c.details[k]?.trim() ? `${label}: ${c.details[k]!.trim()}` : '')).filter(Boolean);
  const cover: Block = { kind: 'cover', kicker: meta.kicker, title: meta.title, ...(meta.sub ? { sub: meta.sub } : {}), lines, facts: meta.facts.filter(([, v]) => !!v), ...(c.style ? { art: { style: c.style, trade } } : {}) };
  return { ...doc, parts: [{ name: 'Cover', blocks: [cover, { kind: 'contents', title: 'Contents' }] }, ...doc.parts.map((p, i) => ({ ...p, section: p.section ?? `${i + 1}. ${p.name === 'Eligibility' ? 'At a glance' : p.name === 'Asked' ? 'Your details' : p.name}` }))] };
}

/** The cover sheet alone, as a doc of one page. */
export const coverOnly = (doc: Doc, style?: CoverStyle, trade?: Trade): Doc | undefined => {
  const b = doc.parts.flatMap((p) => p.blocks).find((x): x is Extract<Block, { kind: 'cover' }> => x.kind === 'cover');
  return b ? { ...doc, mark: undefined, parts: [{ name: `cover-${style ?? 'plain'}`, blocks: [{ ...b, ...(style && trade ? { art: { style, trade } } : {}) }] }] } : undefined;
};

/** What goes on the cover, and the three covers drawn from the loan (the middle column at the report). */
export function CoverChoice({ c, put, thumb }: { c: CoverState; put: (f: (c: CoverState) => CoverState) => void; thumb: (style: CoverStyle) => Doc | undefined }) {
  return <>
    <section data-testid="elig-cover-details" class="mt-10" aria-labelledby="elig-cover-details-h">
      <h3 id="elig-cover-details-h" class="text-lg font-semibold text-ink">What goes on the cover</h3>
      <div class="mt-3 grid max-w-[36rem] gap-3 sm:grid-cols-2">{FIELDS.map(([k, label, auto]) => <label key={k} class="grid min-w-0 gap-1 text-sm text-ink-muted">
        {label}
        <input type="text" data-testid={`elig-cover-${k}`} autocomplete={auto} value={c.details[k] ?? ''} class="min-h-11 w-full min-w-0 rounded-control border border-edge bg-field px-3 text-base text-ink"
          onInput={(ev) => { const v = (ev.target as HTMLInputElement).value; put((x) => ({ ...x, details: { ...x.details, [k]: v } })); }} />
      </label>)}</div>
    </section>
    <section data-testid="elig-cover-pick" class="mt-10" aria-labelledby="elig-cover-pick-h">
      <h3 id="elig-cover-pick-h" class="text-lg font-semibold text-ink">Choose a cover</h3>
      <div role="group" aria-labelledby="elig-cover-pick-h" class="mt-3 grid max-w-[36rem] grid-cols-3 gap-3">{COVER_STYLES.map((s) => {
        const on = c.style === s.id, d = thumb(s.id);
        return <button key={s.id} type="button" data-testid={`elig-cover-style-${s.id}`} aria-pressed={on} onClick={() => put((x) => ({ ...x, style: on ? undefined : s.id }))}
          class={`flex flex-col gap-2 rounded-control p-1.5 text-left outline-offset-2 ${on ? 'bg-ink/8 ring-2 ring-ink' : 'hover:bg-ink/6'}`}>
          <span class="cover-thumb" aria-hidden="true">{d && <Paper doc={d} label="" bare cut only={1} />}</span>
          <span class="px-0.5 text-sm font-medium text-ink">{s.label}</span>
        </button>;
      })}</div>
    </section>
  </>;
}

/** The pile of the report's pages, with a button for each under it. `glance` and `info` are drawn by the caller. */
export function ReportPile({ doc, c, glance, info, view, onView, children }: {
  doc: Doc; c: CoverState; glance: ComponentChildren; info: ComponentChildren; view: View; onView: (v: View) => void; children?: ComponentChildren;
}) {
  const cover = hasCover(c) ? coverOnly(doc) : undefined;
  const order: View[] = [...(cover ? ['cover' as const] : []), 'toc', 'glance', 'info'];
  const open = Math.max(0, order.indexOf(view === 'cover' && !cover ? 'glance' : view));
  const at = sheetOfPart(doc);
  const goes: Record<string, View> = { Cover: 'cover', Eligibility: 'glance', Asked: 'info', Income: 'info' };
  const rows = doc.parts.map((p) => ({ name: p.name === 'Cover' ? 'Cover' : p.name === 'Eligibility' ? 'At a glance' : p.name === 'Asked' ? 'Your details' : p.name, page: (at.get(p.name) ?? 0) + 1, go: goes[p.name] }));
  const label: Record<View, string> = { cover: 'Cover', toc: 'Contents', glance: 'At a glance', info: 'Your details' };
  const sheet = 'paper absolute inset-0 overflow-y-auto rounded-[2px] border border-line bg-paper text-on-paper [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-[transform,visibility] duration-[620ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none';
  // Only the open sheet is read and reached; the rest are inert (axe: aria-hidden-focus). The open one scrolls by keyboard too.
  const shown = (v: View, name: string) => (order[open] === v ? { tabIndex: 0, role: 'region' as const, 'aria-label': name } : { inert: true });
  const place = (v: View) => { const i = order.indexOf(v); return i < open ? { transform: 'translate3d(-104%,0,0)', visibility: 'hidden' as const } : { transform: 'translate3d(0,0,0)', zIndex: 10 - i }; };
  return <div data-testid="elig-report" class="min-w-0">
    <div data-testid="elig-pile" class="relative aspect-[1/1.414] w-full">
      {[3, 2, 1].map((n) => <span key={n} aria-hidden="true" class="absolute inset-0 rounded-[2px] border border-line bg-paper" style={{ transform: `translate3d(${n * 4}px,${n * 4}px,0)` }} />)}
      <div data-testid="elig-page-info" data-open={view === 'info' || undefined} {...shown('info', 'Your details')} class={`${sheet} px-5 py-5`} style={place('info')}>{info}</div>
      <div data-testid="elig-page-glance" {...shown('glance', 'At a glance')} class={`${sheet} px-5 py-5`} style={place('glance')}>{glance}</div>
      <div data-testid="elig-page-toc" {...shown('toc', 'Contents')} class={`${sheet} flex flex-col px-6 py-6 font-paper`} style={place('toc')}>
        <p class="pb-5 text-[1.75rem] font-medium leading-tight">Contents</p>
        <ol>{rows.map((r, k) => <li key={r.name}><button type="button" tabIndex={order[open] === 'toc' ? 0 : -1} disabled={!r.go} onClick={() => r.go && onView(r.go)}
          class="grid min-h-11 w-full grid-cols-[1.5rem_minmax(0,1fr)_auto] items-baseline gap-2 border-t border-on-paper/20 py-2.5 text-left text-base enabled:hover:bg-ink/5">
          <span class="text-paper-muted tabular-nums">{k + 1}</span><span>{r.name}</span><span class="tabular-nums text-paper-muted">{r.page}</span></button></li>)}</ol>
      </div>
      {cover && <div data-testid="elig-page-cover" {...shown('cover', 'The cover')} class={`${sheet} overflow-hidden`} style={place('cover')}><Paper doc={cover} label="The cover" bare cut only={1} /></div>}
    </div>
    <div role="group" aria-label="Show a page" class="mt-6 flex flex-wrap gap-2">{order.map((v) => <button key={v} type="button" data-testid={`elig-view-${v}`} aria-pressed={order[open] === v} onClick={() => onView(v)}
      class={`min-h-11 rounded-full px-4 text-sm ${order[open] === v ? 'bg-ink font-medium text-canvas' : 'bg-ink/6 text-ink hover:bg-ink/10'}`}>{label[v]}</button>)}</div>
    {children && <div class="mt-6">{children}</div>}
  </div>;
}
