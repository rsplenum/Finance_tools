/**
 * One copy of the composed report (LIB1), rendered at build time with no script: the clean copy as the lender reads it,
 * or the marked copy with the rule and the piece beside each block, figures from the engine highlighted and the
 * borrower's own words underlined. Pictures show as their title, note and figures in a small table (drawing them is
 * PAPER2a), said as no more than that (RC-9). Prose keeps to about 70 characters a line (30em: 65ch gave 86 to 97 in this face); tables take the width. Every word comes from `composeReport`; nothing is written here but the marks' labels.
 */
import type { ComponentChildren } from 'preact';
import type { Block, Cell, Composed, Span } from '../../../engine/report-compose';
import { keepYears } from '../fields';

const hasText = (s?: Span[]) => !!s?.some((p) => p.t !== 'br' && p.s.trim());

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

function Table({ b, marked }: { b: Extract<Block, { kind: 'table' | 'picture' }>; marked: boolean }) {
  const label = [b.no, ...(b.title ?? []).map((p) => (p.t === 'br' ? ' ' : p.s))].filter(Boolean).join(' ');
  // A column of figures (every cell a figure, a dash or empty) is set right and kept on one line; a column of words wraps.
  const figs = (b.rows[0]?.cells ?? b.head).map((_, i) => i > 0 && b.rows.every((w) => (w.cells[i] ?? []).every((p) => p.t === 'fig' || p.t === 'br' || !/[^\s—–-]/.test(p.s))));
  const cell = (c: Cell, i: number, head: boolean, kind?: string) => {
    const cls = `px-2 py-1 align-top ${figs[i] ? 'text-right figure whitespace-nowrap' : 'text-left'} ${kind === 'total' ? 'border-t border-on-paper/40 font-semibold' : ''} ${kind === 'mark' ? 'italic' : ''}`;
    return head || kind === 'head' ? <th scope="col" class={`${cls} font-semibold`}>{<Spans s={c} marked={marked} />}</th> : <td class={cls}><Spans s={c} marked={marked} /></td>;
  };
  return (
    <div class="space-y-2">
      {hasText(b.title) && <p class="font-semibold text-on-paper">{b.no && <><span class="mr-2 text-paper-muted">{b.no}</span>{' '}</>}<Spans s={b.title} marked={marked} /></p>}
      <div class="overflow-x-auto" tabindex={0} role="region" aria-label={label || 'Table'}>
        <table class="min-w-full border-collapse text-sm">
          {b.head.length > 0 && <thead class="border-b border-on-paper/40"><tr>{b.head.map((c, i) => cell(c, i, true))}</tr></thead>}
          <tbody>{b.rows.map((w) => <tr>{w.cells.map((c, i) => cell(c, i, false, w.kind))}</tr>)}</tbody>
        </table>
      </div>
      {b.axis && <p class="text-sm text-paper-muted"><Spans s={b.axis[0]} marked={marked} /> · <Spans s={b.axis[1]} marked={marked} /></p>}
      {hasText(b.note) && <p class="max-w-[30em] text-sm text-paper-muted"><Spans s={b.note} marked={marked} /></p>}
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
    <div class="paper shadow-paper space-y-10 rounded-sm p-5 sm:p-10">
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
