/**
 * A document as paper on the page (BUILD1, D-UX-340): the blocks the PDF, the Word copy and the Excel copy are written
 * from (doc/doc.ts), drawn as sheets that scale with their own width, so the borrower watches the paper a lender will
 * read fill in beside the questions. It words and works out nothing: every line is the document's own. A part starts a
 * sheet as it starts a page in the PDF; a sheet here is as long as its part, so the page numbers are the PDF's (`pages`).
 */
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { bound, fenced, wordsOnArt, limitScale, limitsShort, rowsKey, shortOnTiles, signed, testsKey, type Block, type Doc, type Part, type Row, type Table } from './doc/doc';
import { Bars } from './worked/Bars';
import { Levels } from './worked/Levels';
import { TierBlocks } from './worked/TierBlocks';
import { Mark } from './dscr/Pictures';
import { keepYears } from './fields';
import { rupees } from './money';
import { glanceMarks, glanceRoom, glanceText, type Glance as GlanceData, type Tone } from './doc/glance';
import { inkOf, type PlanFloor } from './doc/plan-sheet';
import { coverArt, coverPlan, paintArt, type CoverStyle, type CoverWords, type Trade, type WordInk } from './doc/cover-art';
import { PAGE } from './doc/cover-pen';

/** A part's place on the paper, by its name: what a step scrolls to. */
export const sheetId = (part: string) => `sheet-${part.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

export { still } from './still';
import { still } from './still';

/** Words or a figure that light up once when they change, never when first drawn: the paper answering the hand. */
function Fresh({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null), was = useRef(text);
  useLayoutEffect(() => {
    if (was.current === text) return;
    was.current = text;
    if (!still()) ref.current?.animate?.([{ backgroundColor: 'var(--fresh)' }, { backgroundColor: 'transparent' }], { duration: 1600, easing: 'ease-out' });
  }, [text]);
  return <span ref={ref} class="sheet-fresh">{keepYears(text)}</span>;
}

/** The glance's tones on the page's paper (GLANCE1): its ink mixed into its paper for the greys, so the dark paper reads as the light. */
const mix = (p: number) => `color-mix(in oklab, var(--ink) ${p}%, var(--paper, var(--canvas)))`;
const TONE: Record<Tone, string> = { ink: 'var(--ink)', muted: 'var(--ink-muted)', navy: 'var(--ink)', marigold: 'var(--marigold)', g1: mix(18), g2: mix(34), g3: mix(50), g4: mix(66),
  paper: 'var(--paper, var(--canvas))', tint: 'var(--warn-tint)', warn: 'var(--warn)', bad: 'var(--bad)', rule: mix(40) };
/** The PDF's width of a line of the page (layout.ts WIDTH): the glance is drawn in its points, so the sheet shows the page itself. */
const GLANCE_W = 595.28 - 84;
/** `fit` (CHECK2): drawn for the width it has, never the A4's scaled down, so on a phone its 7 pt figures read at about
 * 10 px: the same marks (glance.ts lays them out for any width), the bars and the key closer, the figures no smaller. */
function Glance({ g, fit }: { g: GlanceData; fit?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [view, setView] = useState(GLANCE_W);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!fit || !el) return;
    const size = () => { const px = el.clientWidth; if (px) setView(Math.round(Math.max(250, Math.min(GLANCE_W, px / 1.35)))); };
    size();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [fit]);
  // Past seven years on a phone the drawing keeps its years' room and scrolls in its box, never a chart turned on its side (UX-99.4).
  // A chart an eighth too wide is drawn a little closer rather than cut at its last year.
  const need = fit ? glanceRoom(g) : 0, wide = need * 0.88 > view, w = wide ? need : view;
  const { h, marks } = glanceMarks(wide ? { ...g, beside: undefined } : g, w, undefined, view), name = g.spoken ?? glanceText(g).join('. ');
  return <div ref={ref} class="sheet-chart" {...(wide ? { tabIndex: 0, role: 'region', 'aria-label': [g.dscr?.title, g.pl?.title].filter(Boolean).join('; ') } : {})}>
  <svg class="sheet-glance" {...(wide ? { style: { width: `${((w / view) * 100).toFixed(2)}%`, maxWidth: 'none' } } : {})} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={name}>
    {marks.map((m, i) => (m.k === 'rect' ? <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={TONE[m.tone]} />
      : m.k === 'line' ? <line key={i} x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke={TONE[m.tone]} stroke-width={m.w} />
        : <text key={i} x={m.x} y={m.y} font-size={m.size} font-weight={m.bold ? 600 : 400} fill={TONE[m.tone]} text-anchor={m.anchor ?? 'start'}>{m.s}</text>))}
  </svg></div>;
}

/** The most columns of figures a sheet holds beside the names; more run on in a second table, the names repeated, as the PDF does. */
const MOST = 8;
/** A text's width in ems of the sheet's face, bold and a little over: a figure's digits are all one width. */
const ems = (s: string) => [...s].reduce((w, c) => w + (/\d/.test(c) ? 0.62 : /[,.:\s]/.test(c) ? 0.3 : 0.58), 0);
/** A sheet's width in its tables' ems (86 of its 100 parts, at 0.95 of 1.62), and the room either side of a figure. */
const ROOM = 86 / (1.62 * 0.95), PAD = 1;
/** Where the years run on in a second table (Rahul, 26-12-2026, UX-93): one width for the names and one for each year in
 * every run, so the later years stand beside the names, under the years above, and the room they leave is at the right.
 * `fits`: every figure and every word of a name is inside its width, so the widths are held; else they are shares only. */
export function splitWidths(t: Table, band = MOST): { name: number; year: number; fits: boolean } {
  const rows = t.rows.filter((r) => r.kind !== 'head'), most = (xs: string[]) => Math.max(0, ...xs.map(ems));
  const year = most(t.columns.slice(1).flatMap((c, i) => [c.label, c.sub ?? '', ...rows.map((r) => r.cells[i + 1]?.text ?? '')])) + PAD;
  const names = [t.columns[0].label, ...rows.map((r) => r.cells[0]?.text ?? '')], left = ROOM - band * year;
  const word = most(names.flatMap((x) => x.split(/\s+/))) + PAD / 2, name = Math.max(left, ROOM * 0.18);
  return { name, year, fits: left >= word };
}
/** A part live on the page (CHECK2): a table wider than a phone scrolls in its box, which the keyboard reaches too (WCAG 2.1.1). */
const Live = createContext(false);
/** A note of the screen's own under the second of two level tables (the means of finance), on a part shown live; never in a download. */
const Under = createContext<ComponentChildren>(undefined);
/** A table with its years short, "2026-27" as "26-27", and what a year is (audited, projection) on a line under it, where a
 * table has many years or little room (Rahul, 27-12-2026, UX-99.3a). */
export const slimYears = (t: Table): Table => ({ ...t, columns: t.columns.map((c, i) => {
  const m = i ? /^(?:20)(\d\d-\d\d)(?: \((.+)\))?$/.exec(c.label) : null, sub = [m?.[2], c.sub].filter(Boolean).join('; ');
  return m ? { ...c, label: m[1], ...(sub ? { sub: sub.replace(/\b20(\d\d-\d\d)\b/g, '$1') } : {}) } : c;
}) });
/** On the page: past this many years, or up to this width (px), the years are short; on a phone, at most five a band. */
const MANY = 6, SLIM = 640, PHONE = 480, BAND = 5;
/** The least width, in px, a live table's names keep beside its years. */
const NAMES = 112;
/** How many years one band holds in `w` px: as many as stand in their own widths beside the names, never past the sheet's own. */
export function bandOf(t: Table, w: number | undefined, px = 12): number {
  if (!w) return MOST;
  const year = Math.max(0, ...t.columns.slice(1).flatMap((c, i) => [c.label, ...(c.sub?.split(' ') ?? []), ...t.rows.map((r) => (r.kind === 'head' ? '' : r.cells[i + 1]?.text ?? ''))]).map(ems)) + PAD;
  return Math.max(2, Math.min(w <= PHONE ? BAND : MOST, Math.floor((w - NAMES) / (year * px))));
}
function TableOf({ t: whole }: { t: Table }) {
  const live = useContext(Live), ref = useRef<HTMLDivElement>(null), [box, setBox] = useState<number>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!live || !el) return;
    const size = () => setBox(el.clientWidth || undefined);
    size();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [live]);
  const n = whole.columns.length - 1, t = live && (n > MANY || (box !== undefined && box <= SLIM)) ? slimYears(whole) : whole;
  const words = t.columns.some((c) => c.wrap), room = live ? bandOf(t, box) : MOST, most = live && n > room ? Math.ceil(n / Math.ceil(n / room)) : room; // live bands are even: eleven years as 4, 4, 3
  const runs: number[][] = [];
  if (words || n <= most) runs.push(t.columns.map((_, i) => i).slice(1));
  else for (let i = 1; i <= n; i += most) runs.push(Array.from({ length: Math.min(most, n - i + 1) }, (_, k) => i + k));
  const cell = (r: Row, i: number) => r.cells[i]?.text ?? '';
  const w = runs.length > 1 ? splitWidths(t, most) : undefined, wide = (run: number[]) => (w ? w.name + run.length * w.year : 1), share = (x: number, of: number) => `${((x / of) * 100).toFixed(2)}%`;
  const all = runs.map((run, k) => <div key={k} class="sheet-table-box" {...(live ? { tabIndex: 0, role: 'region', 'aria-label': t.columns[0].label } : {})}>
    {t.unit && <p class="sheet-unit">{t.unit}</p>}
    <table class={`sheet-table${t.size === 'small' ? ' sheet-small' : ''}`} {...(w ? { style: { width: share(wide(run), wide(runs[0])),
      // On the page the browser sets each column no narrower than its figures; held widths are the A4 sheet's alone (UX-99.3c).
      ...(w.fits && !live ? { tableLayout: 'fixed' } : {}) } } : {})}>
      {w && <colgroup><col style={{ width: share(w.name, wide(run)) }} />{run.map((i) => <col key={i} style={{ width: share(w.year, wide(run)) }} />)}</colgroup>}
      <thead><tr>
        <th scope="col" class="sheet-name">{t.columns[0].label}</th>
        {run.map((i) => <th key={i} scope="col" class={t.columns[i].wrap ? 'sheet-name' : ''}>{keepYears(t.columns[i].label)}{t.columns[i].sub && <span class="sheet-sub">{keepYears(t.columns[i].sub)}</span>}</th>)}
      </tr></thead>
      <tbody>{t.rows.map((r, j) => r.kind === 'head'
        ? <tr key={j} class="sheet-row-head"><th scope="colgroup" colSpan={run.length + 1}>{cell(r, 0)}</th></tr>
        : <tr key={j} class={r.kind ? `sheet-row-${r.kind}` : r.note ? 'sheet-row-note' : r.cells.every((c) => c.text === '\u00a0') ? 'sheet-row-fill' : ''}>
          <th scope="row" class="sheet-name">{cell(r, 0)}</th>
          {run.map((i) => <td key={i} class={t.columns[i].wrap ? 'sheet-name' : ''}><Fresh text={cell(r, i)} /></td>)}
        </tr>)}</tbody>
    </table>
  </div>);
  return live ? <div ref={ref} class="sheet-bands">{all}</div> : <>{all}</>;
}

/** Two strips of key figures in a row stand as one where together they fill lines of four, or fit one line (PR-33): eight figures, four by two, with no gap. */
const joined = (blocks: Block[]): Block[] => blocks.reduce<Block[]>((all, b) => {
  const last = all[all.length - 1];
  return last?.kind === 'figures' && b.kind === 'figures' && ((last.items.length + b.items.length) % 4 === 0 || last.items.length + b.items.length < 4)
    ? [...all.slice(0, -1), { ...last, items: [...last.items, ...b.items] }] : [...all, b];
}, []);

/** What the screen says of the pages a download holds past the sheets shown (UX-93): its contents' lines with their pages, and the words on the blank sheet that stands for the rest (`all`: on as many as this paper has, for a pile's thickness). */
export interface Rest { contents?: [string, number][]; says: string; all?: boolean }

function BlockOf({ b, doc, pages, contents }: { b: Block; doc: Doc; pages?: [string, number][]; contents?: [string, number][] }) {
  switch (b.kind) {
    case 'cover': {
      // The drawing the owner picked is the whole page (PR-31), its words set where the PDF sets them.
      if (b.art) {
        const said = wordsOnArt(b), words = [...coverPlan(b.art.trade, b.art.style, said).words].sort((x, y) => x.y - y.y || x.x - y.x);
        return <div class="sheet-cover-full">
          <CoverArt art={b.art} words={said} />
          {words.map((w, i) => <span key={i} class="sheet-cover-word" style={{ left: `${num(w.x / PT)}cqw`, top: `${num(w.y / PT)}cqw`, fontSize: `${num(w.size / PT)}cqw`,
            fontWeight: w.font === 'B' ? 600 : 400, color: wordInk(w.ink), ...(w.spacing ? { letterSpacing: `${num(w.spacing / PT)}cqw` } : {}) }}>{w.t}</span>)}
        </div>;
      }
      // Rahul, 22-12-2026: one cover set in type, as the PDF's: the kicker, the title, three key figures, the particulars at its foot.
      return <div class={b.figures?.length || b.meta?.length ? 'sheet-cover sheet-cover-type' : 'sheet-cover'}>
        <p class="sheet-kicker">{b.kicker}</p>
        <p class="sheet-cover-title"><Fresh text={b.title} /></p>
        {b.sub && <p class="sheet-cover-sub"><Fresh text={b.sub} /></p>}
        <div class="sheet-cover-lines">{b.lines.map((l, i) => <p key={i}><Fresh text={l} /></p>)}</div>
        {!!b.figures?.length && <dl class="sheet-cover-figures">{b.figures.map((x) => <div key={x.label}><dt>{x.label}</dt><dd><Fresh text={x.value} />{x.note && <span><Fresh text={x.note} /></span>}</dd></div>)}</dl>}
        {b.mark && <div class="sheet-box"><p class="sheet-box-title"><Fresh text={b.mark.title} /></p><p>{b.mark.text}</p></div>}
        <dl class="sheet-cover-facts">{b.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Fresh text={v} /></dd></div>)}</dl>
        {!!b.meta?.length && <dl class="sheet-cover-meta">{b.meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Fresh text={v} /></dd></div>)}</dl>}
      </div>;
    }
    case 'contents': return <div>
      <p class="sheet-title">{b.title}</p>
      <ol class="sheet-contents">{(contents ?? doc.parts.filter((x) => x.section).map((x): [string, number | undefined] => [x.section!, pages?.find(([s]) => s === x.section)?.[1]])).map(([name, page]) =>
        <li key={name}><span>{keepYears(name)}</span><span class="sheet-leader" aria-hidden="true" />{page !== undefined && <span>{page}</span>}</li>)}</ol>
    </div>;
    case 'title': return <><p class={b.small ? 'sheet-title sheet-title-small' : 'sheet-title'}>{keepYears(b.text)}</p>{b.sub && <p class="sheet-muted">{keepYears(b.sub)}</p>}</>;
    case 'heading': return <p class="sheet-heading">{keepYears(b.text)}</p>;
    case 'text': return <p class={b.small ? 'sheet-muted' : 'sheet-text'}><Fresh text={b.text} /></p>;
    case 'list': return <ul class={b.small ? 'sheet-list sheet-muted' : 'sheet-list'}>{b.items.map((t, i) => <li key={i}>{keepYears(t)}</li>)}</ul>;
    case 'pairs': return <dl class="sheet-pairs">{b.pairs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Fresh text={v} /></dd></div>)}</dl>;
    case 'facts': return <div class="sheet-facts">{b.lines.map((line, i) => <dl key={i}>{line.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Fresh text={v} /></dd></div>)}</dl>)}</div>;
    case 'figures': return <dl class={b.items.length % 4 ? 'sheet-figures' : 'sheet-figures sheet-fours'}>{b.items.map((f) => <div key={f.label}><dt>{f.label}</dt><dd class="sheet-figure"><Fresh text={f.value} /></dd>{f.level && <dd class="sheet-text">{f.level}</dd>}{f.note && <dd class="sheet-muted">{f.note}</dd>}</div>)}</dl>;
    case 'box': return <div class="sheet-box"><p class="sheet-box-title"><Fresh text={b.title} /></p><ul class="sheet-list">{b.items.map((t, i) => <li key={i}>{t}</li>)}</ul></div>;
    case 'table': return <TableOf t={signed(b.table)} />;
    case 'tests': if (b.rows) return <div class="sheet-tests">
      <p class="sheet-heading">{keepYears(b.title)}<span class="sheet-unit">{keepYears(rowsKey(b) ?? '')}</span></p>
      {/* PR-33: four to a line, as the PDF sets them: the name, the figure with its benchmark, the year. */}
      <dl class="sheet-ratios">{b.items.map((t) => <div key={t.label} class={t.ok ? '' : 'sheet-short'}>
        <dt>{t.label}</dt>
        <dd><span class="sheet-figure"><Fresh text={t.value} /></span> <Mark ok={t.ok} small /> <span class="sheet-muted">{bound(t.target)}</span></dd>
        <dd class="sheet-muted">{!t.ok && <><strong class={shortOnTiles(b) ? '' : 'sr-only'}>{t.word}{t.sub && ', '}</strong></>}{t.sub && keepYears(t.sub)}</dd>
      </div>)}</dl>
      {b.said && <p class="sheet-muted sheet-ratios-said"><Fresh text={b.said} /></p>}
    </div>;
    return <div class="sheet-tests">
      <p class="sheet-heading">{keepYears(b.title)}</p>
      <p class="sheet-muted">{keepYears(testsKey(b) ?? '')}</p>
      <dl class="sheet-figures">{b.items.map((t) => <div key={t.label} class={t.ok ? '' : 'sheet-short'}>
        <dt>{t.label}{t.sub && <span class="sheet-sub">{keepYears(t.sub)}</span>}</dt>
        <dd class="sheet-figure"><Fresh text={t.value} /></dd>
        <dd class="sheet-answer">{!t.ok && <><Mark ok={false} small /><strong class={shortOnTiles(b) ? '' : 'sr-only'}>{t.word}</strong></>}<span class="sheet-muted">{bound(t.target)}</span></dd>
      </div>)}</dl>
      {b.said && <p class="sheet-text"><Fresh text={b.said} /></p>}
    </div>;
    case 'limits': {
      const l = b.limits, { share, broken } = limitScale(l), short = limitsShort(l), x = (n: number) => `${share(n) * 100}%`;
      return <div class="sheet-limits">
        <p class="sheet-heading">{keepYears(l.title)}<span class="sheet-unit">{short.unit}</span></p>
        <ul>{l.rows.map((r) => <li key={r.label} class={r.sets ? 'sheet-sets' : ''}>
          <span>{keepYears(r.label)}{r.sets && l.rows.length > 1 && <em>{l.setsName}</em>}</span>
          <span class="sheet-limit-bar" aria-hidden="true"><i style={{ width: x(r.value) }} />{broken(r.value) && <u />}{l.marker && <b style={{ left: x(l.marker.value) }} />}</span>
          <span class="sheet-limit-figure"><span aria-hidden="true"><Fresh text={short.text(r.value)} /></span><span class="sr-only">{keepYears(r.text)}</span></span>
        </li>)}</ul>
        {l.marker && <p class="sheet-muted sheet-marker">{keepYears(l.marker.text)}</p>}
      </div>;
    }
    case 'chart': {
      const c = b.chart, short = c.unit.startsWith('₹');
      // Amounts heard in full rupees: the bars write them short, the unit once in the head (UX-43.10).
      const said = (r: (typeof c.rows)[number], k: 0 | 1) => (short ? rupees(r.values[k]) : r.texts[k]);
      if (c.kind === 'level') return <Levels title={c.title} level={c.rows[0]?.values[1] ?? 1} lineName={c.rows[0]?.texts[1] ?? ''}
        rows={c.rows.map((r) => ({ key: r.group ? `${r.group} ${r.label}` : r.label, label: r.label, n: r.values[0], text: r.texts[0], below: r.values[0] < r.values[1], ...(r.note ? { note: r.note } : {}),
          ...(r.group ? { group: r.group } : {}), spoken: `${r.group ? `${r.group}, ` : ''}${r.label}: ${c.names[0]} ${r.texts[0]}, ${r.texts[1]}` }))} />;
      return <Bars title={c.title} aName={c.names[0]} bName={c.names[1]} unit={c.unit} tightName={c.tightName}
        {...(c.kind === 'cover' && c.level ? { level: c.level, levelName: c.levelName } : {})}
        rows={c.rows.map((r) => ({ key: r.group ? `${r.group} ${r.label}` : r.label, label: r.label, a: r.values[0], b: r.values[1], aText: r.texts[0], bText: r.texts[1], tight: r.tight, note: r.note,
          ...(r.group ? { group: r.group } : {}), spoken: `${r.group ? `${r.group}, ` : ''}${r.label}: ${c.names[0]} ${said(r, 0)}, ${c.names[1]} ${said(r, 1)}` }))} />;
    }
    case 'tiers': return <TierBlocks d={b.tiers} />;
    case 'side': {
      // Two tables beside each other, as the PDF sets them (PR-33): the shorter one is filled out, so both totals stand on one line.
      const sides = [b.plain.slice(0, b.split), b.plain.slice(b.split)], body = (x: Block) => (x.kind === 'table' ? x.table.rows.filter((r) => r.kind !== 'total').length : 0);
      const most = b.level ? Math.max(...b.plain.map(body)) : 0;
      const filled = (x: Block): Block => { if (x.kind !== 'table' || body(x) >= most) return x;
        const at = x.table.rows.findIndex((r) => r.kind === 'total'), rows = [...x.table.rows];
        rows.splice(at < 0 ? rows.length : at, 0, ...Array.from({ length: most - body(x) }, () => ({ cells: x.table.columns.map(() => ({ text: '\u00a0' })) })));
        return { ...x, table: { ...x.table, rows } }; };
      return <div class={b.level ? 'sheet-side sheet-level' : 'sheet-side'}>{sides.map((side, k) => <div key={k}>{side.map((x, i) => <BlockOf key={i} b={filled(x)} doc={doc} pages={pages} />)}{b.level && k === 1 && <Under.Consumer>{(note) => note}</Under.Consumer>}</div>)}</div>;
    }
    case 'drawing': return <>{b.plain.map((x, i) => <BlockOf key={i} b={x} doc={doc} pages={pages} />)}</>;
    case 'glance': return <Glance g={b.glance} />;
    case 'plan': return <>{b.plan.floors.map((f, i) => <PlanFloorSheet key={i} f={f} />)}</>;
    default: return <div class="sheet-sign">{b.lines.map((l, i) => <p key={i}>{l || ' '}</p>)}</div>;
  }
}

/** Points to the sheet's width: A4 is 595.28 pt across, 100cqw. */
const PT = PAGE.w / 100, num = (x: number) => Math.round(x * 1000) / 1000;
/** A cover word's colour: the drawing's own, the paper's grey, or the sheet's ink (the plain cover's navy is the sheet's ink, as its drawing's is). */
const wordInk = (i: WordInk) => (i === 'muted' ? 'var(--ink-muted)' : i === 'marigold' ? 'var(--marigold)' : i === 'paper' ? 'var(--paper, #fff)' : i.startsWith('#') ? i : 'currentColor');
/** What a drawing's own colours are on the sheet it stands on. */
export const sheetInks = (sheet: Element) => {
  const css = getComputedStyle(sheet), ink = css.color, paper = css.backgroundColor, marigold = css.getPropertyValue('--marigold').trim() || '#d99e33', muted = css.getPropertyValue('--ink-muted').trim() || ink;
  return (t: string) => (t === 'paper' ? paper : t === 'marigold' ? marigold : t === 'muted' ? muted : t.startsWith('#') ? t : ink);
};

/** The cover's drawing (COVER1, REV43b) on a canvas the size of the page, in the sheet's own ink and paper; redrawn as
 * the sheet resizes or the theme turns. A picture of what the business makes, so a screen reader skips it. */
function CoverArt({ art, words }: { art: { style: CoverStyle; trade: Trade }; words: CoverWords }) {
  const ref = useRef<HTMLCanvasElement>(null), said = JSON.stringify(words);
  useLayoutEffect(() => {
    const el = ref.current, sheet = el?.closest('.sheet');
    if (!el || !sheet) return;
    const items = coverArt(art.trade, art.style, words);
    const draw = () => {
      const w = el.clientWidth, dpr = Math.min(3, window.devicePixelRatio || 1), ctx = el.getContext('2d');
      if (!w || !ctx) return;
      el.width = Math.round(w * dpr);
      el.height = Math.round((w * PAGE.h / PAGE.w) * dpr);
      paintArt(ctx, items, el.width / PAGE.w, 0, 0, sheetInks(sheet));
    };
    draw();
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(draw);
    ro?.observe(el);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => { ro?.disconnect(); mo.disconnect(); };
  }, [art.trade, art.style, said]);
  return <canvas ref={ref} class="sheet-cover-art" aria-hidden="true" data-art={`${art.trade} ${art.style}`} />;
}

/** A floor of the plan as the PDF prints it (PLAN1): at the paper's scale, in its greys, its name over it. */
function PlanFloorSheet({ f }: { f: PlanFloor }) {
  const W = f.w * f.px, H = f.h * f.px, n = (x: number) => +x.toFixed(3);
  return <figure class="sheet-plan" style={{ maxWidth: `${n(W)}pt` }}>
    {f.name && <p class="sheet-heading">{f.name}</p>}
    <svg viewBox={`0 0 ${n(f.w)} ${n(f.h)}`} role="img" aria-label={f.label} class="block h-auto w-full">
      {f.marks.map((m, i) => {
        const ink = inkOf(m.c), fill = ink.fill ? `#${ink.fill}` : 'none', stroke = ink.stroke ? `#${ink.stroke}` : undefined;
        const line = stroke ? { stroke, 'stroke-width': (ink.width ?? 0.5) / f.px, ...(ink.dash ? { 'stroke-dasharray': ink.dash.map((d) => d / f.px).join(' ') } : {}), ...(ink.square ? { 'stroke-linecap': 'square' } : {}) } : {};
        if (m.t === 'rect') return <rect key={i} x={m.x} y={m.y} width={m.w} height={m.h} fill={fill} {...line} />;
        if (m.t === 'path') return <path key={i} d={m.d} fill={fill} {...line} />;
        if (m.t === 'circle') return <circle key={i} cx={m.x} cy={m.y} r={m.r} fill={fill} {...line} />;
        return <text key={i} x={m.x} y={m.y} font-size={Math.max(m.s, 10 / f.px)} text-anchor={m.a ?? 'start'} font-weight={m.b ? 600 : 400} fill={fill}
          stroke="#fff" stroke-width={2.4 / f.px} stroke-linejoin="round" paint-order="stroke">{m.text}</text>;
      })}
    </svg>
  </figure>;
}

/** The sheets: a part starts one unless it runs on (`flow`), and a cover stands alone on its own. */
function sheetsOf(doc: Doc): { parts: Part[]; cover: boolean }[] {
  const out: { parts: Part[]; cover: boolean }[] = [];
  for (const part of doc.parts) {
    const at = part.blocks.findIndex((b) => b.kind === 'cover');
    if (at >= 0) {
      out.push({ parts: [{ ...part, blocks: part.blocks.slice(0, at + 1) }], cover: true });
      if (part.blocks.length > at + 1) out.push({ parts: [{ ...part, name: `${part.name} 2`, blocks: part.blocks.slice(at + 1) }], cover: false });
    } else if (part.flow && out.length && !out[out.length - 1].cover) out[out.length - 1].parts.push(part);
    else out.push({ parts: [part], cover: false });
  }
  return out;
}

/** Points to the sheet's width: A4 is 595.28 pt across, 100cqw. */
/** One part of the paper as its own sheet, live on the page (CHECK2): the check step shows At a glance itself, the page the
 * lender reads first, set at the screen's width rather than as a small A4 (its words at a reading size, its drawing fitted).
 * Nothing is worded or worked out here: the blocks are the paper's own. */
export function PaperPart({ doc, part, testid, under }: { doc: Doc; part: string; testid?: string; /** Under the means of finance, on the screen alone. */ under?: ComponentChildren }) {
  const at = doc.parts.find((x) => x.name === part);
  if (!at) return null;
  return <div data-testid={testid} data-part={at.name} class="sheet sheet-live paper">
    <div class="sheet-in">
      <p class="sheet-run"><span>{doc.header}</span>{doc.mark && <strong>{doc.mark}</strong>}</p>
      <div class="sheet-body sheet-part"><Under.Provider value={under}><Live.Provider value>{joined(at.blocks).map((b, i) => (b.kind === 'glance' ? <Glance key={i} g={b.glance} fit /> : <BlockOf key={i} b={b} doc={doc} />))}</Live.Provider></Under.Provider></div>
    </div>
  </div>;
}

/** The sheet each part lands on (STACK1): a part that flows on (`flow`) shares the sheet before it, as in the PDF. */
export function sheetOfPart(doc: Doc): Map<string, number> {
  const at = new Map<string, number>();
  sheetsOf(doc).forEach((sh, i) => sh.parts.forEach((p) => at.set(p.name, i)));
  return at;
}

/** The sheets a free preview shows (UX-83.1): those of the parts `freeParts` counts, the first part behind payment on a
 *  sheet of its own (`fenced`), as the preview PDF has it on a page of its own. */
export function freeSheets(doc: Doc): number {
  const { doc: d, free } = fenced(doc), next = d.parts[free], all = sheetsOf(d).length;
  return next ? sheetOfPart(d).get(next.name) ?? all : all;
}

/** `pages`: each section's page in the PDF, for the contents; `label` names the region for a screen reader; `only`: the
 * first so many sheets, while the pages are locked, the rest blank sheets that say they open with the download
 * (Rahul's review of NEW2: no page past the first is there to copy); `bare`: no ids, for a second copy on the page (the
 * small pictures beside the paper itself). */
export function Paper({ doc: whole, pages, label, only: asked, bare, cut, preview, rest }: { doc: Doc; pages?: [string, number][]; label: string; only?: number; bare?: boolean;
  /** Where the download is another paper than the one shown, longer or shorter by its type (the project report): its own contents, and one blank sheet for its pages, never this paper's count. */
  rest?: Rest;
  /** The free preview of a paper behind payment (UX-83.1): the sheets of its free parts, as the preview PDF holds
   *  them, and no line of the first part behind payment under them. Counts the sheets itself; `only` is not read. */
  preview?: boolean;
  /** Only the sheets shown, no blank ones after them: the sample's small pictures on the check page. */
  cut?: boolean }) {
  const doc = preview ? fenced(whole).doc : whole, only = preview ? freeSheets(doc) : asked;
  const all = sheetsOf(doc), locked = only === undefined || cut ? 0 : Math.max(0, all.length - only);
  return <div role="group" aria-label={label} class="sheets">
    {all.slice(0, only).map((sh, n) => <div key={n} class="sheet paper shadow-paper">
      <div class="sheet-in">
        {!sh.cover && <p class="sheet-run"><span>{doc.header}</span>{doc.mark && <strong>{doc.mark}</strong>}</p>}
        <div class="sheet-body">
          {sh.parts.map((part) => <div key={part.name} id={bare ? undefined : sheetId(part.name)} data-part={part.name} class="sheet-part">
            {joined(part.blocks).map((b, i) => <BlockOf key={i} b={b} doc={doc} pages={pages} contents={rest?.contents} />)}
            {part.ghost ? <div class="sheet-ghost" aria-hidden="true">{Array.from({ length: part.ghost }, (_, i) => <span key={i} />)}</div> : null}
          </div>)}
        </div>
        {!sh.cover && <p class="sheet-run sheet-foot"><span>{doc.footer}</span></p>}
      </div>
    </div>)}
    {Array.from({ length: rest && !rest.all ? Math.min(1, locked) : locked }, (_, n) => <div key={`locked-${n}`} data-locked-sheet class="sheet paper shadow-paper sheet-locked">
      <div class="sheet-in">
        <p class="sheet-lock">{rest ? rest.says : `Page ${n + (only ?? 0) + 1} opens with the download`}</p>
        <div class="sheet-ghost" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <span key={k} />)}</div>
      </div>
    </div>)}
  </div>;
}
