/**
 * The business sheet drawn live (SHEET1, `docs/briefs/sheet/`): Rahul's one calm A4 sheet, from its one model
 * (`sheet.ts`), beside the steps from 1024 px and in the phone's sheet below. The paper prints the same model
 * (`sheetBlocks`), so the two never part.
 *
 * Calm, as the brief asks: bold only on totals; a dark hairline under the heading and under each table's head, a light one
 * above a total, none elsewhere; no bands, boxes or cards; figures right-aligned in tabular digits. A part not yet written
 * shows its shape as two faint rules; the part the step in hand writes says so; a part newly written comes in once (none on
 * opening, none under reduced motion).
 *
 * Every line typed in a box is a way back to it (`data-case-entry`, a tap changes it in place); a hard limit broken
 * (D-UX-438) is said on its line with its fix, a band past (RANGE1) with its source, a figure a way at the check changed
 * (MEND1) marked so. Nothing here works out a figure (rule 12): the model hands in the engine's words.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { PRO_TAG } from '../fields';
import { CHANGED } from '../worked/Rail';
import { PARTS_IN_ORDER, SHEET, type PartId, type SheetLine, type SheetModel } from './sheet';

/** What the page knows about a box beyond its words: the limit it breaks, a band it is past, its figure before a plan. */
export interface SheetFlags {
  limits?: Map<string, string>;
  bands?: Map<string, { text: string; confirmed?: boolean }>;
  changed?: Map<string, string>;
  /** In Professional, the boxes typed over an assumption: their lines read Yours. */
  yours?: Set<string>;
}

export function BusinessSheet(p: {
  m: SheetModel; go?: (box: string) => void;
  /** The part the step in hand writes; its head says so. */
  writing?: PartId;
  flags?: SheetFlags;
  /** A note's own way to change it, by the assumption's id. */
  notesGo?: Map<string, (e: Event) => void>;
  testid?: string;
}) {
  const { m } = p, fresh = useFresh(m.written);
  const has = (id: PartId) => m.written.includes(id);
  const part = (id: PartId, title: string | undefined, body: ComponentChildren) => {
    const name = PARTS_IN_ORDER.find(([x]) => x === id)?.[1] ?? '', now = p.writing === id;
    return <section key={id} data-part={id} data-written={has(id) || undefined} aria-current={now ? 'step' : undefined}
      class={`bsheet-part${fresh.has(id) ? ' bsheet-in' : ''}`}>
      {title && <h3 class="bsheet-label">{title}{now && <span class="bsheet-now"> · {SHEET.writing(name).replace(/^Writing /, 'writing ')}</span>}</h3>}
      {!title && now && <p class="bsheet-now">{SHEET.writing(name)}</p>}
      {has(id) ? body : <div aria-hidden="true" class="bsheet-ruled"><span /><span /></div>}
    </section>;
  };
  return <article class="bsheet" data-testid={p.testid} aria-label={SHEET.kicker}>
    {part('head', undefined, <header class="bsheet-head">
      <p class="bsheet-kicker">{SHEET.kicker} · <span class="num">{SHEET.prepared(m.date)}</span>{m.provisional && <> · <span class="bsheet-prov">{SHEET.provisional}</span></>}</p>
      <h2 class="bsheet-name">{m.name ?? <span class="bsheet-noname">{SHEET.noName}</span>}</h2>
      {m.about.length > 0 && <p class="bsheet-about">{m.about.map((a, i) => <>{i > 0 && ' · '}<Entry key={a.label} l={a} go={p.go} flags={p.flags} bare /></>)}</p>}
      {m.who.length > 0 && <p class="bsheet-who">{m.who.map((a, i) => <>{i > 0 && ' · '}<Entry key={a.label} l={a} go={p.go} flags={p.flags} bare /></>)}</p>}
    </header>)}
    {!has('head') && <p class="bsheet-kicker">{SHEET.kicker} · <span class="num">{SHEET.prepared(m.date)}</span> · <span class="bsheet-prov">{SHEET.provisional}</span></p>}
    {part('key', undefined, <dl class="bsheet-key">{m.key.map((k) => <div key={k.label}>
      <dt>{k.label}</dt>
      <dd class="bsheet-fig num">{k.box && p.go ? <button type="button" data-case-entry data-k={k.box} title={`${k.label}: ${k.value}`} onClick={() => p.go!(k.box!)}>{k.value}</button> : k.value}</dd>
      {k.note && <dd class="bsheet-note">{k.note}</dd>}
    </div>)}</dl>)}
    {part('money', undefined, <>
      <Table title={SHEET.cost} rows={m.cost.rows} total={m.cost.total} go={p.go} flags={p.flags} />
      {m.cost.leaves && <p class="bsheet-small">{m.cost.leaves}</p>}
      <Table title={SHEET.means} rows={m.means.rows} total={m.means.total} after={m.means.after} go={p.go} flags={p.flags} />
    </>)}
    {part('ops', SHEET.ops, <dl class="bsheet-ops">{m.ops.map((g) => <div key={g.label}>
      <dt>{g.label}</dt>
      <dd>{g.lines.map((l) => <Entry key={l.label} l={l} go={p.go} flags={p.flags} said />)}</dd>
    </div>)}</dl>)}
    {part('ratios', SHEET.ratios, <><ul class="bsheet-ratios">{m.ratios.map((r) => <li key={r.label} class={r.short ? 'is-short' : undefined}>
      <span class="bsheet-what">{r.label}</span><span class="bsheet-val num">{r.value}{r.note && <span class="bsheet-norm"> {r.note}</span>}{r.short && <span class="sr-only">{SHEET.shortSr}</span>}</span>
    </li>)}</ul>{m.ratios.some((r) => r.short) && <p class="bsheet-small bsheet-red">{SHEET.inRed}</p>}</>)}
    {part('notes', SHEET.notes, <ol class="bsheet-notes">{m.notes.map((x) => { const go = p.notesGo?.get(x.id);
      return <li key={x.id} value={x.n}>{go ? <button type="button" onClick={(e) => go(e)}>{x.brief}</button> : x.brief}</li>; })}</ol>)}
  </article>;
}

const sup = (n?: number) => (n ? <sup class="bsheet-mark">{n}</sup> : null);

/** A cost or means table: its small-caps head with the amount's column, a dark hairline under it, a light one over the total. */
function Table({ title, rows, total, after = [], go, flags }: { title: string; rows: SheetLine[]; total?: SheetLine; after?: SheetLine[]; go?: (box: string) => void; flags?: SheetFlags }) {
  if (!rows.length) return null;
  return <table class="bsheet-table">
    <thead><tr><th scope="col">{title}</th><th scope="col" class="bsheet-amt">{SHEET.amount}</th></tr></thead>
    <tbody>
      {rows.map((r) => <Row key={r.label} r={r} go={go} flags={flags} />)}
      {total && <tr class="is-total"><th scope="row">{total.label}</th><td class="bsheet-amt num">{total.value.replace(/^₹/, '')}</td></tr>}
      {after.map((r) => <tr key={r.label} class="is-after"><th scope="row">{r.label}</th><td class="bsheet-amt num">{r.value.replace(/^₹/, '')}</td></tr>)}
    </tbody>
  </table>;
}

function Row({ r, go, flags }: { r: SheetLine; go?: (box: string) => void; flags?: SheetFlags }) {
  const f = flagsOf(r.box, flags), amount = r.value.replace(/^₹/, '');
  const label = <>{r.label}{sup(r.mark)}{f.yours && <span class="bsheet-tag">{PRO_TAG.mine}</span>}{f.was !== undefined && <Changed was={f.was} />}</>;
  return <>
    <tr class={f.limit ? 'is-off' : undefined}>
      <th scope="row">{r.box && go ? <button type="button" data-case-entry data-k={r.box} title={`${r.label}: ${r.value}`} aria-invalid={f.limit ? true : undefined} onClick={() => go(r.box!)}>{label}</button> : label}</th>
      <td class="bsheet-amt num">{amount}</td>
    </tr>
    {(f.limit || f.band) && <tr class="bsheet-fixrow"><td colSpan={2}><Fix f={f} /></td></tr>}
  </>;
}

/** A line said in a sentence's place (the heading's facts, operations): its label and value, a tap on it its box. */
function Entry({ l, go, flags, bare, said }: { l: SheetLine; go?: (box: string) => void; flags?: SheetFlags; bare?: boolean; said?: boolean }) {
  const f = flagsOf(l.box, flags);
  const words = bare ? <>{l.value}</> : <><span class="bsheet-what">{l.label}</span> <span class="bsheet-val num">{l.value}</span></>;
  const body = <>{words}{f.yours && <span class="bsheet-tag">{PRO_TAG.mine}</span>}{f.was !== undefined && <Changed was={f.was} />}</>;
  const el = l.box && go
    ? <button type="button" data-case-entry data-k={l.box} title={`${l.label}: ${l.value}`} aria-invalid={f.limit ? true : undefined} class={f.limit ? 'is-off' : undefined} onClick={() => go(l.box!)}>{body}</button>
    : <span>{body}</span>;
  return said ? <span class="bsheet-line">{el}{(f.limit || f.band) && <Fix f={f} />}</span> : el;
}

const Changed = ({ was }: { was: string }) => <span data-testid="case-changed" class="bsheet-changed" title={CHANGED.was(was)}> {CHANGED.mark}<span class="sr-only">. {CHANGED.was(was)}</span></span>;
const Fix = ({ f }: { f: ReturnType<typeof flagsOf> }) => f.limit ? <span class="bsheet-fix">{f.limit}</span>
  : f.band ? <span data-testid="review-band" class={`bsheet-fix${f.band.confirmed ? ' is-note' : ''}`}>{f.band.text}</span> : null;

function flagsOf(box: string | undefined, flags?: SheetFlags) {
  if (!box || !flags) return {} as { limit?: string; band?: { text: string; confirmed?: boolean }; was?: string; yours?: boolean };
  const product = /^fld-product-(\d+)-/.exec(box);
  const limit = flags.limits?.get(box) ?? (product ? flags.limits?.get(`fld-product-${product[1]}-units`) ?? flags.limits?.get(`fld-product-${product[1]}-price`) : undefined);
  const band = limit ? undefined : flags.bands?.get(box);
  return { limit, band, was: flags.changed?.get(box), yours: flags.yours?.has(box) };
}

/** The parts written since the last answer: they come in once. Never on opening, nor where several land at once (an
 * example loaded, a clear), where no one part is the reader's. */
function useFresh(written: PartId[]): Set<PartId> {
  const seen = useRef<string[]>(), [fresh, setFresh] = useState<Set<PartId>>(new Set());
  const sig = written.join(' ');
  useEffect(() => {
    const was = seen.current;
    seen.current = written;
    if (!was) return;
    const added = written.filter((x) => !was.includes(x));
    setFresh(new Set(added.length === 1 ? added : []));
  }, [sig]);
  return fresh;
}
