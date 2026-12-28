/**
 * One copy of the composed report (LIB1), rendered at build time with no script: the clean copy as the lender reads it,
 * or the marked copy with the rule and the piece beside each block, figures from the engine highlighted and the
 * borrower's own words underlined. Pictures show as their title, note and figures in a small table (drawing them is
 * PAPER2a), said as no more than that (RC-9). Prose keeps to about 70 characters a line (30em: 65ch gave 86 to 97 in this face); tables take the width. Every word comes from `composeReport`; nothing is written here but the marks' labels.
 */
import type { ComponentChildren } from 'preact';
import type { Block, Cell, Composed, Span } from '../../../engine/report-compose';
import { keepYears } from '../fields';

/** Something to read: a lone pair of quotes or a ditto mark is none, since on a screen it reads as an empty answer. */
const hasText = (s?: Span[]) => !!s?.some((p) => p.t !== 'br' && /[^\s"“”″]/.test(p.s));

function Spans({ s, marked }: { s?: Span[]; marked: boolean }) {
  return <>{(s ?? []).map((p) => {
    if (p.t === 'br') return <br />;
    if (!marked || p.t === 'text') return keepYears(p.s);
    return p.t === 'fig'
      ? <mark class="rounded-sm bg-marigold/45 px-0.5 text-on-paper dark:bg-marigold/25">{keepYears(p.s)}</mark>
      : <span class="underline decoration-paper-muted decoration-dashed decoration-1 underline-offset-4">{keepYears(p.s)}</span>;
  })}</>;
}

function Heading({ top, children }: { top: boolean; children: ComponentChildren }) {
  return top
    ? <h3 class="text-xl font-medium text-balance text-on-paper">{children}</h3>
    : <h4 class="text-base font-semibold text-balance text-on-paper">{children}</h4>;
}

/** A statement's "Less:" and "Add:" as a sign before the line's name, as the papers draw them (`signed` in doc.ts; REP1). */
const sign = (c: Cell): Cell => (c[0]?.t === 'text' && /^(Less|Add): /.test(c[0].s) ? [{ ...c[0], s: c[0].s.replace(/^Less: /, '− ').replace(/^Add: /, '+ ') }, ...c.slice(1)] : c);

/**
 * Say it once (REP1): a column whose every price ends in the same unit ("₹48 to ₹54 a kg" down the buyers' bands) says the
 * unit once, in its head; the cells keep their figures and words.
 */
const UNIT_AFTER = /(?<=\d) (a|per) (sq [a-z]+|[a-z]+)\b/;
function unitOnce(b: Extract<Block, { kind: 'table' | 'picture' }>): Extract<Block, { kind: 'table' | 'picture' }> {
  if (b.rows.length <= 3 || !b.head.length) return b;
  const text = (c: Cell) => c.map((p) => (p.t === 'br' ? ' ' : p.s)).join('');
  let { head, rows } = b;
  head.forEach((_, i) => {
    // A dash ("—", none) has no unit to say, so it neither counts nor stops the unit moving to the head.
    const cells = rows.map((w) => w.cells[i] ?? []).filter((c) => /[^\s—–-]/.test(text(c)));
    const units = cells.map((c) => UNIT_AFTER.exec(text(c))?.[0]);
    if (cells.length <= 3 || !units[0] || units.some((u) => u !== units[0])) return;
    // The unit may run over spans (a figure, then " a ", then the typed "kg"): each match is cut by its place in the
    // cell's whole text, from whichever spans hold it.
    const unit = units[0], cut = new RegExp(`(?<=\\d)${unit}\\b`, 'g');
    const strip = (c: Cell): Cell => {
      const gone = [...text(c).matchAll(cut)].map((m) => [m.index, m.index + m[0].length]);
      let at = 0;
      return c.map((p) => {
        if (p.t === 'br') { at += 1; return p; }
        const from = at; at += p.s.length;
        return { ...p, s: [...p.s].filter((_, k) => !gone.some(([a, b]) => from + k >= a && from + k < b)).join('') };
      });
    };
    rows = rows.map((w) => ({ ...w, cells: w.cells.map((c, j) => (j === i ? strip(c) : c)) }));
    head = head.map((c, j) => (j === i ? [...c, { t: 'text', s: `, ₹${unit}` } as Span] : c));
  });
  return { ...b, head, rows };
}

/** A ratio's first cell in two parts (UX-103): its name and how it reads stay beside the years; what it measures goes under the table. */
const lines = (c: Cell): Cell[] => c.reduce<Cell[]>((out, p) => { if (p.t === 'br') out.push([]); else out[out.length - 1].push(p); return out; }, [[]]);
/** "≥ 1.10" and "≤ 4.00" stay on one line in a narrow cell. */
const held = (c: Cell): Cell => c.map((p) => (p.t === 'br' ? p : { ...p, s: p.s.replace(/^ $/, '\u00a0') }));
function ratioWords(b: Extract<Block, { kind: 'table' | 'picture' }>): { b: typeof b; says: [Cell, Cell][] } {
  if (b.name !== 'ratios') return { b, says: [] };
  const says: [Cell, Cell][] = [], br: Span = { t: 'br' };
  const rows = b.rows.map((w) => {
    if (w.kind) return w;
    const [name, reads, what, ...why] = lines(w.cells[0]);
    if (what) says.push([name, what]);
    return { ...w, cells: [[name, held(reads), ...why].filter(Boolean).flatMap((l, i) => (i ? [br, ...l] : l)), ...w.cells.slice(1)] };
  });
  return { b: { ...b, rows }, says };
}

/** Rows enough that the heads leave the screen before the last of them: these keep their heads in view (pin-head.ts). */
const LONG = 8;

function Table({ b: given, marked }: { b: Extract<Block, { kind: 'table' | 'picture' }>; marked: boolean }) {
  const { b, says } = ratioWords(unitOnce(given)), signs = b.rows.filter((w) => sign(w.cells[0] ?? []) !== w.cells[0]).length > 3;
  const label = [b.no, ...(b.title ?? []).map((p) => (p.t === 'br' ? ' ' : p.s))].filter(Boolean).join(' ');
  // A column of figures (every cell a figure, a dash, a ratio's ↓ or ↑ before its figure, or empty) is set right and kept on one line; a column of words wraps.
  const figs = (b.rows[0]?.cells ?? b.head).map((_, i) => i > 0 && b.rows.every((w) => (w.cells[i] ?? []).every((p) => p.t === 'fig' || p.t === 'br' || !/[^\s—–↓↑-]/.test(p.s))));
  // Two columns of words or more beside the label: on a phone each row stands as a block, its column's name before each entry.
  const words = b.head.length > 2 && figs.filter((f) => !f).length > 2;
  const long = (c: Cell) => c.map((p) => (p.t === 'br' ? ' ' : p.s)).join('').length > 14;
  const cell = (given: Cell, i: number, head: boolean, kind?: string) => {
    const c = hasText(given) ? given : [];
    const cls = `px-2 py-1 align-top ${i ? '' : 'bg-paper '}${figs[i] ? 'text-right figure whitespace-nowrap' : 'text-left'} ${kind === 'total' ? 'border-t border-on-paper/40 font-semibold' : ''} ${kind === 'mark' ? 'italic' : ''}`;
    return head || kind === 'head' ? <th scope="col" class={`${cls} font-semibold max-sm:whitespace-normal`}>{<Spans s={c} marked={marked} />}</th> : <td class={cls}>{words && i > 0 && hasText(c) && <span class="text-paper-muted sm:hidden">{b.head[i]?.map((p) => (p.t === 'br' ? ' ' : p.s)).join('')}: </span>}{i === 0 && !words && long(c) ? <span class="whole-label">{says.length ? lines(c).map((l, n) => <span class={n ? 'block text-paper-muted' : 'block font-semibold'}><Spans s={l} marked={marked} /></span>) : <Spans s={signs ? sign(c) : c} marked={marked} />}</span> : <Spans s={i === 0 && signs ? sign(c) : c} marked={marked} />}</td>;
  };
  return (
    <div class="space-y-2">
      {hasText(b.title) && <p class="font-semibold text-on-paper">{b.no && <><span class="mr-2 text-paper-muted">{b.no}</span>{' '}</>}<Spans s={b.title} marked={marked} /></p>}
      {!words && <p data-swipe class={`swipe-line${figs.length > 4 ? ' swipe-likely' : ''}`} aria-hidden="true"><span class="swipe-touch">Swipe</span><span class="swipe-mouse">Scroll</span> for {/^20\d\d/.test(b.head[1]?.[0]?.t === 'br' ? '' : b.head[1]?.[0]?.s ?? '') ? 'more years' : 'more columns'} →</p>}
      <div data-pin-head={!words && b.head.length > 0 && b.rows.length >= LONG ? '' : undefined}><div data-whole-cols={words ? undefined : ''} class="overflow-x-auto" tabindex={0} role="region" aria-label={label || 'Table'}>
        <table class={`min-w-full text-sm ${words ? 'words-table' : 'pin-table'}`}>
          {b.head.length > 0 && <thead class="border-b border-on-paper/40"><tr>{b.head.map((c, i) => cell(c, i, true))}</tr></thead>}
          <tbody>{b.rows.map((w) => <tr>{w.cells.map((c, i) => cell(c, i, false, w.kind))}</tr>)}</tbody>
        </table>
      </div></div>
      {b.axis && <p class="text-sm text-paper-muted"><Spans s={b.axis[0]} marked={marked} /> · <Spans s={b.axis[1]} marked={marked} /></p>}
      {hasText(b.note) && <p class="max-w-[30em] text-sm text-paper-muted"><Spans s={b.note} marked={marked} /></p>}
      {says.length > 0 && <details class="text-sm">
        <summary class="cursor-pointer py-3 font-semibold text-on-paper">Meaning of each ratio</summary>
        <dl class="grid gap-x-8 gap-y-3 pt-1 pb-2 sm:grid-cols-2">{says.map(([a, v]) => <div><dt class="font-semibold text-on-paper"><Spans s={a} marked={marked} /></dt><dd class="text-pretty text-paper-muted"><Spans s={v} marked={marked} /></dd></div>)}</dl>
      </details>}
    </div>
  );
}

function BlockView({ b, marked, top }: { b: Block; marked: boolean; top: boolean }) {
  switch (b.kind) {
    case 'para': return (
      <div class="space-y-2">
        {hasText(b.kick) && <p class="text-sm font-semibold tracking-wide text-paper-muted uppercase"><Spans s={b.kick} marked={marked} /></p>}
        {hasText(b.title) && <Heading top={top}><Spans s={b.title} marked={marked} /></Heading>}
        <p class="max-w-[30em] text-pretty">{hasText(b.head) && <strong class="font-semibold"><Spans s={b.head} marked={marked} /> </strong>}<Spans s={b.spans} marked={marked} /></p>
      </div>
    );
    case 'list': return (
      <div class="space-y-2">
        {hasText(b.title) && <Heading top={top}><Spans s={b.title} marked={marked} /></Heading>}
        <ul class="max-w-[30em] list-disc space-y-1 pl-5">{b.items.map((i) => <li class="text-pretty"><Spans s={i.spans} marked={marked} />{marked && i.see && <span class="ml-2 font-mono text-xs text-paper-muted">see {i.see}</span>}</li>)}</ul>
      </div>
    );
    case 'facts': return (
      <div class="space-y-2">
        {hasText(b.title) && <Heading top={top}><Spans s={b.title} marked={marked} /></Heading>}
        <dl class="grid max-w-3xl gap-x-6 gap-y-1 sm:grid-cols-[minmax(8rem,14rem)_1fr]">
          {b.rows.map(([a, v]) => <><dt class="text-paper-muted"><Spans s={a} marked={marked} /></dt><dd class="mb-2 sm:mb-0"><Spans s={v} marked={marked} /></dd></>)}
        </dl>
      </div>
    );
    default: return <Table b={b} marked={marked} />;
  }
}

export function Blocks({ blocks, marked, topFirst }: { blocks: Block[]; marked: boolean; topFirst: boolean }) {
  const first = topFirst ? blocks.findIndex((b) => 'title' in b && hasText(b.title)) : -1;
  return <>{blocks.map((b, i) => (
    marked
      ? <div class="grid gap-x-6 gap-y-1 border-t border-dashed border-paper-muted/40 pt-3 sm:grid-cols-[9rem_1fr]">
          <p class="font-mono text-xs leading-5 break-words text-paper-muted"><span class="block">{b.rule}</span><span class="block">{b.piece}</span></p>
          <div class="min-w-0"><BlockView b={b} marked top={i === first} /></div>
        </div>
      : <BlockView b={b} marked={false} top={i === first} />
  ))}</>;
}

/** `id`: the copy's anchor, which names each chapter's (`${id}-ch-${no}`) for the page's linked contents (RC-9). */
export function SpecimenCopy({ c, marked, id }: { c: Composed; marked: boolean; id: string }) {
  return (
    <div class="paper shadow-paper space-y-10 rounded-sm p-4 sm:p-10">
      <section class="space-y-5"><Blocks blocks={c.cover} marked={marked} topFirst /></section>
      <section class="space-y-5 border-t border-on-paper/30 pt-8"><Blocks blocks={c.summary} marked={marked} topFirst /></section>
      {c.chapters.map((h) => (
        <section id={`${id}-ch-${h.no}`} class="scroll-mt-20 space-y-5 border-t border-on-paper/30 pt-8">
          <h3 class="text-xl font-medium text-balance text-on-paper"><span class="mr-2 text-paper-muted">{h.no}</span>{' '}<Spans s={h.title} marked={marked} /></h3>
          <Blocks blocks={h.blocks} marked={marked} topFirst={false} />
        </section>
      ))}
    </div>
  );
}
