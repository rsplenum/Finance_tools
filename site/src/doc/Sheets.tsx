/**
 * The report on the screen (UX-100, Rahul 26-12-2026): one renderer for every tool, in plain HTML and inline SVG. It
 * draws the pages `sheets.ts` hands over from the PDF's own layout, block by block, in the site's light and dark
 * colours; it holds no tool's name, no page break and no figure of its own. A new tool that builds a `Doc` has this
 * report with no code here. On a phone the same page flows down one column, its charts drawn again at that width.
 */
import { Component, Fragment, createContext, type ComponentChildren, type JSX } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { bound, shortOnTiles, wordsOnArt, type Doc, type Row, type Test } from './doc';
import { drawnOf, type Paint } from './art-svg';
import { markOn } from './cover-art';
import type { Art, Frag, TableSlice } from './frag';
import { laidAt, testsSaid } from './layout';
import { runsOf, slimYears } from './narrow';
import { artText, partOf, reportOf, type Entry, type Report, type Sheet } from './sheets';
import { keepYears } from '../fields';
import { still } from '../still';
import './sheets.css';

/** Points on the paper to the screen: every size and width is the PDF's, times `--pt`. */
const pt = (n: number) => `calc(${Math.round(n * 100) / 100} * var(--pt))`;
/** Under this many px a page flows down one column. */
const NARROW = 400, NARROW_PT = 1.2;
/** Turns to a page of the report, at a part of it. */
export type Go = (page: number, part?: string) => void;
interface Ctx { narrow: boolean; /** A small picture of the page, hidden from a reader: nothing in it takes the keyboard. */ still?: boolean; px?: number; compact: boolean; entries: Entry[]; free: number; onGo?: Go; under?: ComponentChildren }
const Page = createContext<Ctx>({ narrow: false, compact: false, entries: [], free: Infinity });

/** The paper's own faces, asked for once, when a report is first on the screen; the site's stand in until they come. */
let faces: Promise<void> | undefined;
const loadFaces = () => (faces ??= Promise.all([import('./face-bytes'), import('./serif-bytes')]).then(async ([f, s]) => {
  const bytes = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  for (const [name, file, weight] of [['AG Sheet', f.FACE_FILES.R, '400'], ['AG Sheet', f.FACE_FILES.B, '700'], ['AG Sheet Serif', s.SERIF_FILE, '400']]) document.fonts.add(await new FontFace(name, bytes(file), { weight }).load());
}).catch(() => { /* the site's own faces stand in */ }));

/** Words or a figure that light up once when they change, never when first drawn: the paper answering the hand. */
function Fresh({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null), was = useRef(text);
  useLayoutEffect(() => {
    if (was.current === text) return;
    was.current = text;
    if (!still()) ref.current?.animate?.([{ backgroundColor: 'var(--fresh)' }, { backgroundColor: 'transparent' }], { duration: 1600, easing: 'ease-out' });
  }, [text]);
  return <span ref={ref} class="sh-fresh">{keepYears(text)}</span>;
}

const paint = (p: Paint) => (p.startsWith('#') ? p : /^g\d/.test(p) ? `color-mix(in oklab, var(--sh-ink) ${p.slice(1)}%, var(--sh-paper))` : `var(--sh-${p})`);
let clipNo = 0;
/** A picture as the PDF draws it. */
function Picture({ f, label }: { f: Art; label: string }) {
  const { d, id } = useMemo(() => ({ d: drawnOf(f), id: `sh-clip-${(clipNo += 1)}` }), [f]);
  const n = (x: number) => Math.round(x * 100) / 100;
  return <svg class={`sh-art${f.leaf ? ' sh-leaf' : ''}`} role="img" aria-label={label} data-art={f.block.kind} viewBox={`0 0 ${n(d.w)} ${n(d.h)}`} style={f.leaf ? {} : { width: pt(d.w), height: pt(d.h) }}>
    {d.clips.length > 0 && <defs>{d.clips.map((c, i) => <clipPath key={i} id={`${id}-${i}`} {...(c.clip !== undefined ? { 'clip-path': `url(#${id}-${c.clip})` } : {})}>{c.words ? c.words.map((w, k) => <text key={k} x={n(w.x)} y={n(w.y)} style={{ fontSize: `${w.size}px`, ...(w.bold ? { fontWeight: 700 } : {}) }}>{w.t}</text>) : <path d={c.d} />}</clipPath>)}</defs>}
    {d.items.map((x, i) => (x.k === 'path'
      ? <path key={i} d={x.d} style={{ fill: x.fill ? paint(x.fill) : 'none', ...(x.stroke ? { stroke: paint(x.stroke), strokeWidth: x.w } : {}) }}
        {...(x.dash ? { 'stroke-dasharray': x.dash } : {})} {...(x.cap ? { 'stroke-linecap': x.cap } : {})} {...(x.join ? { 'stroke-linejoin': x.join } : {})} {...(x.clip !== undefined ? { 'clip-path': `url(#${id}-${x.clip})` } : {})} />
      : <text key={i} x={n(x.x)} y={n(x.y)} class={x.serif ? 'sh-serif' : undefined} {...(x.end ? { 'text-anchor': 'end' } : {})}
        style={{ fill: paint(x.fill), fontSize: `${x.size}px`, ...(x.bold ? { fontWeight: 700 } : {}), ...(x.spacing ? { letterSpacing: `${n(x.spacing)}px` } : {}), ...(x.halo ? { stroke: 'var(--sh-paper)', strokeWidth: 2.4, paintOrder: 'stroke', strokeLinejoin: 'round' } : {}), ...(x.edge ? { stroke: paint(x.edge.ink), strokeWidth: x.edge.w, paintOrder: 'stroke', strokeLinejoin: 'round' } : {}) }}>{x.t}</text>))}
  </svg>;
}
/** A picture wider than its column, scrolled in its box; the edge fades while more of it lies past there. */
function Wide({ children }: { children: ComponentChildren }) {
  const [end, setEnd] = useState(false);
  return <div class="sh-scroll" data-more={!end || undefined} tabIndex={0} role="region" aria-label="Chart" onScroll={(e) => { const x = e.currentTarget; setEnd(x.scrollLeft + x.clientWidth >= x.scrollWidth - 4); }}>{children}</div>;
}
function ArtOf({ f }: { f: Art }) {
  const { narrow, still, px, compact } = useContext(Page), again = useMemo(() => (narrow && px && f.whole && !f.leaf ? laidAt(f.block, px / NARROW_PT, compact) : undefined), [f, narrow, px, compact]);
  if (f.block.kind === 'cover') { const w = wordsOnArt(f.block); return <Picture f={f} label={[w.kicker, w.title, w.sub, ...w.lines, ...w.facts.map(([k, v]) => `${k}: ${v}`)].filter(Boolean).join('. ')} />; }
  // A chart of many years keeps its years' room and scrolls in its box, which the keyboard reaches too.
  if (again) return <>{again.map((g, i) => (g.k !== 'art' ? <FragOf key={i} f={g} /> : g.w > px! / NARROW_PT + 1 && !still ? <Wide key={i}><Picture f={g} label={artText(g)} /></Wide> : <Picture key={i} f={g} label={artText(g)} />))}</>;
  return <div class={narrow ? 'sh-scroll' : undefined} {...(narrow && !still ? { tabIndex: 0, role: 'region', 'aria-label': 'Chart' } : {})}><Picture f={f} label={artText(f)} /></div>;
}

const cell = (r: Row, k: number) => r.cells[k]?.text ?? '';
/** A wide table on a phone's sheet: each row its name, then its figures three to a line under their heads, words on a line of their own. */
function RowsOf({ t, rows, g }: { t: TableSlice['table']; rows: TableSlice['rows']; g: number[] }) {
  return <ul class="sh-stack">{rows.map(({ r }, j) => (r.kind === 'head' && r.cells.length <= 1 ? <li key={j} class="sh-stack-head">{cell(r, 0)}</li>
    : <li key={j}><strong>{cell(r, 0)}</strong><dl>{g.filter((k) => cell(r, k)).map((k) => <div key={k} data-words={(k === g[g.length - 1] && cell(r, k).length > 14) || undefined}><dt>{t.columns[k].label}</dt><dd><Fresh text={cell(r, k)} /></dd></div>)}</dl></li>))}</ul>;
}
function TableOf({ f }: { f: TableSlice }) {
  const { narrow, still, px } = useContext(Page), t = useMemo(() => (narrow ? slimYears(f.table) : f.table), [f.table, narrow]);
  // A month or a year keeps its line; a level table gives its names what the rupees leave.
  const name = f.rows.every(({ r }) => cell(r, 0).length <= 12) ? 'sh-name sh-short' : 'sh-name', wraps = f.g.some((k) => t.columns[k + 1].wrap), level = !wraps && f.g.length < 2;
  if (narrow && t.stack) return <RowsOf t={t} rows={f.rows} g={f.g.map((k) => k + 1)} />;
  const runs = narrow ? runsOf(t, f.g.map((k) => k + 1), px) : [f.g.map((k) => k + 1)];
  // Months and years a phone cannot hold slide sideways: their first column stays, and a shade says there is more (UX-128).
  const slides = narrow && runs.length === 1 && !wraps && !!t.columns[0].wrap && f.g.length > 3;
  return <>{runs.map((run, n) => <div key={n} class="sh-table-box" data-slides={slides || undefined} {...(still ? {} : { tabIndex: 0, role: 'region', 'aria-label': t.columns[0].label || 'Table' })}>
    <table class="sh-table" data-level={level || undefined} data-words={wraps || undefined} data-dense={(!narrow && run.length > 6) || undefined} style={{ '--size': f.size }}>
      {!narrow && !level && <colgroup><col style={{ width: pt(f.keyW) }} />{run.map((k) => <col key={k} style={wraps ? { width: pt(f.colW[k - 1]) } : undefined} />)}</colgroup>}
      <thead><tr>
        <th scope="col" class={name}>{t.columns[0].label}</th>
        {run.map((k) => <th key={k} scope="col" class={t.columns[k].wrap ? 'sh-name' : undefined}>{keepYears(t.columns[k].label)}{t.columns[k].sub && <span class="sh-sub">{keepYears(t.columns[k].sub)}</span>}</th>)}
      </tr></thead>
      <tbody>{f.rows.map(({ r, wash, sink }, j) => (r.kind === 'head' && r.cells.length <= 1
        ? <tr key={j} class="sh-group"><th scope="colgroup" colSpan={run.length + 1}>{slides ? <span>{cell(r, 0)}</span> : cell(r, 0)}</th></tr>
        : <tr key={j} class={r.kind === 'total' ? 'sh-total' : r.kind === 'head' ? 'sh-ratio' : r.note ? 'sh-note' : r.kind ? `sh-${r.kind}` : undefined} data-wash={wash || undefined}>
          <th scope="row" class={name} style={sink && !narrow ? { paddingTop: pt(sink) } : undefined}>{cell(r, 0)}</th>
          {run.map((k) => <td key={k} class={t.columns[k].wrap ? 'sh-name' : undefined} style={sink && !narrow ? { paddingTop: pt(sink) } : undefined}><Fresh text={cell(r, k)} /></td>)}
        </tr>))}</tbody>
    </table>
  </div>)}</>;
}

const Tick = ({ ok }: { ok: boolean }) => <svg class="sh-tick" data-ok={ok} viewBox="0 0 8 8" aria-hidden="true"><path d={ok ? 'M.6 4.6 3 7.2 7.4 1' : 'M1 1 7 7M7 1 1 7'} /></svg>;
function RatioCell({ t, word }: { t: Test; word: string }) {
  return <li data-ok={t.ok}><p class="sh-ratio-name">{keepYears(t.label)}</p>
    <p class="sh-ratio-line" data-long={t.value.length + bound(t.target).length > 15 || undefined}><strong><Fresh text={t.value} /></strong><Tick ok={t.ok} />{!word && !t.ok && <span class="sr-only">{t.word}</span>}<span>{bound(t.target)}</span></p>
    <p class="sh-ratio-sub">{word && <b>{word}{t.sub ? ', ' : ''}</b>}{t.sub && keepYears(t.sub)}</p></li>;
}
const FigureOf = ({ i }: { i: Extract<Frag, { k: 'figures' }>['items'][number] }) => {
  const about = /^about\s+/i.exec(i.value)?.[0].trim(), value = about ? i.value.slice(about.length).trim() : i.value;
  return <li><span class="sh-label">{keepYears(i.label)}</span><strong class="sh-value">{about && <small>{about}</small>}<Fresh text={value} /></strong>{i.level && <b class="sh-level">{i.level}</b>}{i.note && <span class="sh-label">{keepYears(i.note)}</span>}</li>;
};
const Lines = ({ lines, muted, size }: { lines: string[]; muted?: boolean; size?: number }) => <p class={`sh-words${muted ? ' sh-muted' : ''}`} style={size ? { '--size': size } : undefined}>{keepYears(lines.join(' '))}</p>;
const Pairs = ({ pairs }: { pairs: [string, string][] }) => <dl class="sh-pairs">{pairs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{keepYears(v)}</dd></div>)}</dl>;

/** The contents' lines, each to its page: a button where the page can be turned to. */
function Contents({ title, two, small, caps }: { title: string; two?: boolean; small?: boolean; caps?: boolean }) {
  const { entries, onGo } = useContext(Page), at = entries.findIndex((e) => /^Annex/.test(e.words) || /^[A-Z]$/.test(e.no)), split = two ? (caps && at > 0 ? at : Math.ceil(entries.length / 2)) : entries.length;
  const cols = [entries.slice(0, split), entries.slice(split)].filter((c) => c.length);
  const line = (e: Entry) => <><span class="sh-no">{e.no}</span><span>{e.words}</span><span class="sh-page">{e.page}</span></>;
  return <nav class={`sh-contents${caps ? ' sh-caps' : ''}`} aria-label={title} data-two={cols.length > 1 || undefined} data-small={small || undefined}>
    {!caps && <p class="sh-contents-title">{title}</p>}
    {cols.map((c, i) => <div key={i} class="sh-contents-col">
      {caps && (i === 0 || at === split) && <p class="sh-cap">{i ? 'Annexures' : title}</p>}
      <ol>{c.map((e) => <li key={e.words}>{onGo ? <button type="button" onClick={() => onGo(e.page, e.part)}>{line(e)}</button> : <div>{line(e)}</div>}</li>)}</ol>
    </div>)}
  </nav>;
}

/** The two columns' note under the second of the first level pair (the means of finance), on the screen alone. */
function RowOf({ f, under }: { f: Extract<Frag, { k: 'row' }>; under?: ComponentChildren }) {
  return <div class="sh-row">{f.cols.map((c, i) => <div key={i} class="sh-col"><Frags frags={c.frags} />{i === f.cols.length - 1 && under}</div>)}</div>;
}

function FragOf({ f, under }: { f: Frag; under?: ComponentChildren }): JSX.Element | null {
  switch (f.k) {
    case 'chapter': return <header class="sh-chapter" data-ruled={f.ruled || undefined}><h3>{f.n && <span class="sh-no">{f.n}</span>}<span>{f.words}</span></h3>{f.sub && <p>{keepYears(f.sub)}</p>}</header>;
    case 'title': return <header class="sh-title" data-lead={f.lead || undefined}><h3>{keepYears(f.text)}</h3>{f.sub && <p>{keepYears(f.sub)}</p>}</header>;
    case 'heading': return <h4 class="sh-heading">{keepYears(f.text)}</h4>;
    case 'words': return <Lines lines={f.lines} muted={f.muted} size={f.size} />;
    case 'list': return <ul class="sh-list" data-small={f.small || undefined}>{f.items.map((x, i) => <li key={i} data-cont={x.cont || undefined}>{keepYears(x.lines.join(' '))}</li>)}</ul>;
    case 'pairs': return <Pairs pairs={f.pairs} />;
    case 'facts': return <dl class="sh-facts" style={{ '--key': f.key, '--half': f.half }}>{f.lines.flatMap((l) => l.map(([k, v]) => ({ k, v, wide: l.length === 1 }))).map(({ k, v, wide }, i) => <div key={i} data-wide={wide || undefined}><dt>{k}</dt><dd><Fresh text={v} /></dd></div>)}</dl>;
    case 'figures': return <ul class="sh-figures" style={{ '--per': f.per, '--cell': f.cell }}>{f.items.map((x, i) => <FigureOf key={i} i={x} />)}</ul>;
    case 'box': return <aside class="sh-box"><p>{f.title}</p>{f.bullets ? <ul>{f.items.map((x, i) => <li key={i}>{keepYears(x)}</li>)}</ul> : f.items.map((x, i) => <p key={i}>{keepYears(x)}</p>)}</aside>;
    case 'over': return <p class="sh-over">{f.again && <span>{f.again}</span>}{f.unit && <span class="sh-unit">{f.unit}</span>}</p>;
    case 'table': return <TableOf f={f} />;
    case 'ratios': return <section class="sh-ratios"><h4 class="sh-heading">{f.b.title} <small>{f.key}</small></h4><ul>{f.b.items.map((t, i) => <RatioCell key={i} t={t} word={!t.ok && shortOnTiles(f.b) ? t.word : ''} />)}</ul></section>;
    case 'tests': return <section class="sh-tests">{f.head && <p class="sh-tests-head"><b>{f.b.title}</b> <span class="sh-muted">{testsSaid(f.b)}</span></p>}
      <ul data-many={f.b.items.length > 3 || undefined}>{f.items.map((t, i) => <li key={i} data-ok={t.ok}><p class="sh-ratio-name">{keepYears(t.label)}</p>{t.sub && <p class="sh-label">{keepYears(t.sub)}</p>}<strong class="sh-value"><Fresh text={t.value} /></strong>
        <p class="sh-target"><Tick ok={t.ok} /><span>{bound(t.target)}{!t.ok && (shortOnTiles(f.b) ? <b> {t.word}</b> : <span class="sr-only"> {t.word}</span>)}</span></p></li>)}</ul></section>;
    case 'limits': {
      const { l } = f, two = l.rows.length === 1 && l.marker, [k, ...v] = l.marker?.text.split(':') ?? [''];
      return <section class="sh-limits"><p class="sh-tests-head"><b>{l.title}</b></p>
        {two ? <ul class="sh-figures" style={{ '--per': 2, '--cell': 125 }}><FigureOf i={{ label: l.rows[0].label, value: l.rows[0].text }} /><FigureOf i={{ label: k, value: v.join(':').trim() || l.marker!.text }} /></ul>
          : <><table class="sh-limit"><tbody>{l.rows.map((r, i) => <tr key={i} data-sets={r.sets || undefined}><th scope="row">{keepYears(r.label)}</th><td><Fresh text={r.text} /></td>{l.rows.length > 1 && <td class="sh-sets">{r.sets ? l.setsName : ''}</td>}</tr>)}</tbody></table>
            {l.marker && <p class="sh-words sh-muted">{l.marker.text}</p>}</>}</section>;
    }
    case 'sign': return <div class="sh-sign"><div>{f.extra.map((x, i) => <p key={i}>{x}</p>)}{['Date:', 'Place:'].map((k) => <p key={k} class="sh-sign-blank"><span>{k}</span><i /></p>)}</div><div><p>{f.said}</p><p class="sh-sign-line">{f.forLine}</p><p>{f.role}</p></div></div>;
    case 'cover': return <CoverOf c={f.c} />;
    case 'head': return <header class="sh-head">{f.kicker && <p class="sh-cap">{f.c.kicker}</p>}<h3>{f.c.title}</h3>{f.c.sub && <p class="sh-muted">{keepYears(f.c.sub)}</p>}<hr />{f.c.lines.map((x, i) => <p key={i} class="sh-words">{keepYears(x)}</p>)}</header>;
    case 'contents': return <Contents title={f.title} two={f.two} small={f.compact} />;
    case 'art': return <ArtOf f={f} />;
    case 'row': return <RowOf f={f} under={under} />;
    case 'ghost': return <div class="sh-ghost" aria-hidden="true">{Array.from({ length: f.n }, (_, i) => <span key={i} />)}</div>;
  }
}
function Frags({ frags, starts }: { frags: Frag[]; starts?: Sheet['parts'] }) {
  const { under } = useContext(Page), first = under ? frags.findIndex((f) => f.k === 'row') : -1;
  // A part that opens part-way down a page is marked there, for the way to it.
  return <>{frags.map((f, i) => { const at = i ? starts?.find((p) => p.at === i) : undefined; return <Fragment key={i}>{at && <span data-part-at={at.name} />}<FragOf f={f} under={i === first ? under : undefined} /></Fragment>; })}</>;
}

function CoverOf({ c }: { c: Extract<Frag, { k: 'cover' }>['c'] }) {
  return <div class="sh-cover">
    <p class="sh-cap">{c.kicker}</p>
    <h3>{c.title}</h3>
    {c.sub && <p class="sh-cover-sub">{keepYears(c.sub)}</p>}
    <hr />
    {c.lines.map((x, i) => <p key={i} class="sh-cover-line">{keepYears(x)}</p>)}
    {!!c.figures?.length && <ul class="sh-cover-figures">{c.figures.slice(0, 3).map((x, i) => <li key={i}><span class="sh-cap">{keepYears(x.label)}</span><strong>{x.value}</strong>{x.note && <span class="sh-muted">{keepYears(x.note)}</span>}</li>)}</ul>}
    {c.mark && <aside class="sh-box"><p>{c.mark.title}</p><p>{c.mark.text}</p></aside>}
    {c.facts.length > 0 && <Pairs pairs={c.facts} />}
    {c.notes?.map((x, i) => <p key={i} class="sh-words sh-muted sh-small">{keepYears(x)}</p>)}
    <div class="sh-cover-foot">
      <CoverContents title={c.contents} />
      {!!c.meta?.length && <dl class="sh-meta">{c.meta.map(([k, v], i) => <div key={i}><dt class="sh-cap">{k}</dt><dd>{keepYears(v)}</dd></div>)}</dl>}
    </div>
  </div>;
}
function CoverContents({ title }: { title?: string }) {
  const { entries } = useContext(Page);
  return title && entries.length ? <Contents title={title} two caps /> : null;
}

const colour = (c: string) => (/^#?[0-9a-f]{6}$/i.test(c.trim()) ? `#${c.trim().replace('#', '')}` : undefined);
/** What stands over a page's body: the firm's band, or the running header with the paper's mark. */
function Top({ r, s }: { r: Report; s: Sheet }) {
  if (r.firm) return <div class="sh-band" style={{ '--firm': colour(r.firm.colour) }}>
    {r.firm.logo && <img src={`data:image/jpeg;base64,${r.firm.logo.jpeg}`} alt="" />}
    <p><b>{r.firm.name.trim()}</b>{r.firm.address.trim() && <span>{r.firm.address.trim()}</span>}</p>
    <p>{r.mark && <b>{r.mark}</b>}{!s.bare && <span>{s.head}</span>}</p>
  </div>;
  if (s.bare && !r.mark) return null;
  return <div class="sh-run">{s.bare ? <span /> : s.kicker ? <span class="sh-cap">{s.kicker}</span> : <span>{s.head}</span>}{r.mark && <strong>{r.mark}</strong>}</div>;
}

/** The width a page has on the screen, and whether it flows down one column there. A small picture of a page never does. */
function useRoom(small?: boolean, wide?: boolean) {
  const ref = useRef<HTMLDivElement>(null), [px, setPx] = useState<number>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || small) return;
    const size = () => { const css = getComputedStyle(el), w = el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight); if (w > 0) setPx(Math.floor(w)); };
    size();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [small]);
  useEffect(() => { void loadFaces(); }, []);
  return { ref, px, narrow: !small && !wide && px !== undefined && px < NARROW };
}

/** What a page behind payment says in its place: its number, and what it holds. */
export const lockedSaid = (n: number) => `Page ${n} opens with the download`;

/** One page of the paper, as the PDF prints it. `small`: a picture of the page at any size, its proportions kept. */
export function SheetPage({ r, n, small, wide, onGo, testid, id, total }: { r: Report; n: number; small?: boolean; /** Never one column: the page is fitted whole to its room. */ wide?: boolean; onGo?: Go; testid?: string; id?: string;
  /** The pages the download has, where it is a longer paper than this one. */ total?: number }) {
  const s = r.sheets[n - 1], room = useRoom(small, wide);
  if (!s) return null;
  const first = s.frags[0], leaf = first?.k === 'art' && !!first.leaf, badge = first?.k === 'art' && first.block.kind === 'cover' ? markOn(first.block.art) : undefined;
  return <div id={id} data-testid={testid} data-page={n} data-part={s.parts[0]?.name} data-narrow={room.narrow || undefined} data-small={small || undefined} data-leaf={leaf || undefined} data-locked-sheet={s.locked ? '' : undefined}
    class="sheet paper" style={{ ...(r.accent ? { '--sh-accent': colour(r.accent) } : {}), ...(badge ? { '--sh-badge': badge.ground, '--sh-badge-ink': badge.words } : {}) }}>
    <div class="sh-in" ref={room.ref}>
      {s.locked ? <div class="sh-lock"><p>{lockedSaid(n)}</p>{s.chapters.length > 0 && <p class="sh-lock-in">{s.chapters.join(', ')}</p>}{s.holds.length > 0 && <ul>{s.holds.map((x) => <li key={x}>{x}</li>)}</ul>}</div> : <>
        <Page.Provider value={{ narrow: room.narrow, still: small, px: room.px, compact: r.compact, entries: r.entries, free: r.free, onGo }}>
          <Top r={r} s={s} />
          <div class="sh-body"><Frags frags={s.frags} starts={s.parts} /></div>
        </Page.Provider>
        {s.half && <p class="sh-half">The rest of page {n} opens with the download.</p>}
        {r.watermark && !leaf && <span class="sh-watermark" aria-hidden="true">{r.watermark}</span>}
        {!s.bare && <div class="sh-foot"><span>{r.foot.join(' ')}</span><span>Page {n} of {total ?? r.total}</span></div>}
      </>}
    </div>
  </div>;
}

/** Everything a page takes from its paper besides its own sheet. */
const AROUND = ['total', 'free', 'mark', 'firm', 'watermark', 'accent', 'compact', 'entries', 'foot'] as const;
type PageProps = Parameters<typeof SheetPage>[0];
/** A page drawn again only when it changed: a cover picked leaves every page after it as it stands. */
class KeptPage extends Component<PageProps> {
  shouldComponentUpdate(n: PageProps) { const p = this.props; return n.r.sheets[n.n - 1] !== p.r.sheets[p.n - 1] || AROUND.some((k) => n.r[k] !== p.r[k]) || n.n !== p.n || n.small !== p.small || n.onGo !== p.onGo || n.total !== p.total; }
  render() { return <SheetPage {...this.props} />; }
}

/** Where the download is another paper than the one shown: its contents and its page count, and what its pages say here. */
export interface Rest { contents?: [string, number][]; says: string; all?: boolean; total?: number }
/** A paper's pages one under another. `only`: so many of them; `cut`: and nothing after; `preview`: the free pages, the rest locked. */
export function Sheets({ doc, label, only, cut, preview, rest, small, onGo }: { doc: Doc; label: string; only?: number; cut?: boolean; preview?: boolean; rest?: Rest; small?: boolean; onGo?: Go }) {
  const own = useMemo(() => reportOf(doc, !(preview || doc.preview)), [doc, preview]);
  const r = useMemo<Report>(() => (rest?.contents ? { ...own, entries: rest.contents.map(([said, page]) => { const m = /^(\d+)\.\s+(.*)$/.exec(said); return m ? { no: m[1], words: m[2], page } : { no: '', words: said, page }; }) } : own), [own, rest?.contents]);
  const open = Math.min(only ?? r.free, r.free), locked = cut || (only === undefined && !preview && !doc.preview) ? [] : r.sheets.slice(open);
  return <div role="group" aria-label={label} class="sheets">
    {r.sheets.slice(0, open).map((s) => <KeptPage key={s.n} r={r} n={s.n} small={small} onGo={onGo} total={rest?.total} />)}
    {rest && !rest.all ? locked.length > 0 && <div data-locked-sheet class="sheet paper" data-small={small || undefined}><div class="sh-in"><div class="sh-lock"><p>{rest.says}</p></div></div></div>
      : locked.map((s) => <SheetPage key={s.n} r={{ ...r, sheets: r.sheets.map((x) => (x.n === s.n ? { ...x, frags: [], locked: true } : x)) }} n={s.n} small={small} />)}
  </div>;
}

/** One part of a paper alone, live beside the questions (At a glance): its blocks with no page break, header or footer. */
export function PartSheet({ doc, part, testid, under }: { doc: Doc; part: string; testid?: string; under?: ComponentChildren }) {
  const got = useMemo(() => partOf(doc, part), [doc, part]), room = useRoom();
  if (!got) return null;
  return <div data-testid={testid} data-part={part} data-narrow={room.narrow || undefined} class="sheet paper sheet-live"><div class="sh-in" ref={room.ref}>
    {doc.mark && <div class="sh-run"><span /><strong>{doc.mark}</strong></div>}
    <Page.Provider value={{ narrow: room.narrow, px: room.px, compact: got.report.compact, entries: got.report.entries, free: Infinity, under }}><div class="sh-body"><Frags frags={got.frags} /></div></Page.Provider>
  </div></div>;
}
