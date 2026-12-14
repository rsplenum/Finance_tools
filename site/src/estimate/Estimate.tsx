/**
 * A contractor's quotation, checked against the estimate (E4b). It shows only once the walk's questions are answered,
 * and takes from the walk what it knows: the work, which sets the heads, a new house's built-up area and the paper's
 * names (UX-39.4: never asked again). Then the items (each under a head: what it is, how much, the unit, the rate), each
 * rate against the library, where the rates come from, GST and contingency; the estimate as the engine works it out; the
 * three downloads. Figures: engine/estimate.ts only, via model.ts.
 */
import { TellUs } from '../worked/Stop';
import { useMemo, useState } from 'preact/hooks';
import { misread } from '../words';
import { autofill, answerRule, BUTTON, LINK_BUTTON, Choice, docLink, FILLED, goTo, HINT, MORE, Section, SelectField, STATE, TextField, Tick, InAppNote, useKept } from '../fields';
import { boxSaid } from '../ids';
import { Downloads } from '../Downloads';
import { docNeeds, docStatus, estimateDoc, fileName } from './document';
import {
  EMPTY, FAMILY_CHOICES, QUOTE_GST, QUOTE_RULE, QUOTE_WHY, UNIT_CHOICES, blankItem, fromBill, fromWalk, headsOf, plainOf, preview, quoteView, rateOf, statusText, tidyRate, withHead,
  type EstimateFacts, type EstimatePreview, type EstimateState, type ItemText, type QuoteView,
} from './model';
import { sharedPlan, useSharedPlan } from './shared';
import { KINDS } from '../../../engine/estimate';

type Update = (f: (s: EstimateState) => EstimateState) => void;
const MUTED = 'text-ink-muted';
const bad = (t: string, read: (t: string) => unknown) => !!t.trim() && read(t) === undefined;

export function EstimateCalculator() {
  const [kept, setS] = useState<EstimateState>(EMPTY);
  useKept('quote', kept, setS, EMPTY);
  const { plan, left } = useSharedPlan(), ready = !!plan && left === 0;
  const s = useMemo(() => fromWalk(kept, ready ? plan : null), [kept, plan, ready]);
  // An edit sees the walk's facts (the work sets a head's usual unit) but keeps only its own: the walk stays theirs.
  const update: Update = (f) => setS((x) => {
    const w = fromWalk(x, ready ? plan : null), n = f(w);
    return { ...n, kind: x.kind, area: x.area, doc: n.doc === w.doc ? x.doc : n.doc };
  });
  const p = useMemo(() => preview(s), [s]);
  const q = useMemo(() => quoteView(s), [s]);
  // An item with its quantity and rate: the rates, GST and contingency, and the estimate, follow it (UX-38.2).
  const priced = s.items.some((it) => plainOf(it.quantity) !== undefined && rateOf(it.rate) !== undefined);
  // Only once the case exists (UX-39.4): before that there is nothing to check a quotation against.
  if (!ready || !s.kind) return null;
  return <details id="typed-path" class="mt-12">
    <summary class={`${MORE} lg:max-w-[40rem]`}>Check a contractor’s quotation against this estimate</summary>
    <div class="mt-2">
    <p data-testid="quote-from-walk" class="mt-2 text-sm text-ink">From your answers: {KINDS[s.kind].label.toLowerCase()}
      {s.area && <>, built-up area <span class="num">{s.area}</span> sq ft</>}.{' '}
      <button type="button" data-testid="quote-to-walk" class={LINK_BUTTON} onClick={goTo('fld-work')}>Change</button></p>
    <FromBill s={s} update={update} />
    <>
      <Items s={s} update={update} p={p} q={q} />
      {q && <Against q={q} />}
      {/* A walk, not a wall (UX-38.2; smooth-flow 2): the rates, GST and contingency, and the estimate, once an item has an
          amount; the download once the estimate shows figures. Nothing shows before it is true. */}
      {priced && <><Section id="rates" title="Rates, GST and contingency">
        <TextField id="fld-basis" class="mt-4" label="Where the rates come from" hint="Lenders ask for it. Like “Contractor’s quotation of 25-09-2026” or “PWD schedule of rates 2025-26”."
          value={s.basis} onCommit={(basis) => update((x) => ({ ...x, basis }))} />
        <Choice name="fld-gst" legend="GST" columns value={s.gst} onChange={(gst) => update((x) => ({ ...x, gst }))}
          options={[{ value: 'included', label: 'The rates include GST' }, { value: 'add', label: 'Add GST to the rates' }]} />
        {s.gst === 'add' && <TextField id="fld-gstPct" class="mt-3 max-w-xs" label="GST rate (%)" inputMode="decimal" value={s.gstPct} placeholder="like 18"
          invalid={bad(s.gstPct, plainOf)} onCommit={(gstPct) => update((x) => ({ ...x, gstPct }))} />}
        <Choice name="fld-contingency" legend="Contingency, for unforeseen work" columns value={s.contingency} onChange={(contingency) => update((x) => ({ ...x, contingency }))}
          options={[{ value: 'none', label: 'None' }, { value: 'add', label: 'Add a percentage' }]} />
        {s.contingency === 'add' && <TextField id="fld-contingencyPct" class="mt-3 max-w-xs" label="Contingency (%)" inputMode="decimal" value={s.contingencyPct}
          placeholder="like 3" invalid={bad(s.contingencyPct, plainOf)} onCommit={(contingencyPct) => update((x) => ({ ...x, contingencyPct }))} />}
      </Section>
      <Result p={p} />
      </>}
      {p.view && !p.blocked && <Download s={s} p={p} update={update} />}
    </>
    </div>
  </details>;
}

/** The items, each a card: its head, what it is, the quantity and unit, the rate; its amount once the estimate works out. */
function Items({ s, update, p, q }: { s: EstimateState; update: Update; p: EstimatePreview; q?: QuoteView }) {
  const heads = headsOf(s.kind), set = (i: number, patch: Partial<ItemText>) => update((x) => ({ ...x, items: x.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) }));
  return <Section id="items" title="Items">
    <p class={`mt-2 ${HINT}`}>One card per item. The amount is the quantity × the rate.</p>
    <ol class="mt-4 space-y-4">
      {s.items.map((it, i) => {
        const head = heads.find((h) => h.id === it.head), n = i + 1;
        return <li key={i} data-testid={`item-${n}`} class="rounded-card border border-line bg-field px-4 py-3">
          <div class="flex items-center justify-between gap-2">
            <p class="font-medium text-ink">Item {n}{it.no && <span class={`font-normal ${MUTED}`}> · No. {it.no} on the bill</span>}</p>
            {s.items.length > 1 && <button type="button" data-testid={`remove-item-${n}`} class={BUTTON}
              onClick={() => update((x) => ({ ...x, items: x.items.filter((_, k) => k !== i) }))}>Remove</button>}
          </div>
          <div class="mt-2 grid gap-3 items-start sm:grid-cols-2">
            <SelectField id={`fld-item-${n}-head`} label="Head" value={it.head} placeholder="Choose a head" options={heads.map((h) => ({ value: h.id, label: h.label }))}
              onChange={(h) => update((x) => withHead(x, i, h))} />
            <TextField id={`fld-item-${n}-description`} label="What it is" value={it.description} placeholder={head ? `like ${head.example}` : undefined}
              onCommit={(description) => set(i, { description })} />
            <TextField id={`fld-item-${n}-quantity`} label="Quantity" inputMode="decimal" value={it.quantity} invalid={bad(it.quantity, plainOf)}
              said={bad(it.quantity, plainOf) ? misread.number('the quantity', '45 or 12.5') : undefined} onCommit={(quantity) => set(i, { quantity })} />
            <SelectField id={`fld-item-${n}-unit`} label="Unit" value={it.unit} placeholder="Choose a unit" options={UNIT_CHOICES} onChange={(unit) => set(i, { unit })} />
            <TextField id={`fld-item-${n}-rate`} label={`Rate (₹${it.unit ? ` per ${it.unit}` : ''})`} inputMode="text" value={it.rate} tidy={tidyRate}
              invalid={bad(it.rate, rateOf)} said={bad(it.rate, rateOf) ? misread.amount('the rate', '9,500 or 1.85 L') : undefined} onCommit={(rate) => set(i, { rate })} />
            <p class="self-end text-sm text-ink">Amount: <span data-testid={`item-${n}-amount`} class="font-medium num">
              {p.amounts[i] ? `₹${p.amounts[i]}` : '—'}</span></p>
          </div>
          {q?.lines[i] && <p data-testid={`item-${n}-check`} class={`mt-3 text-sm ${q.lines[i].flagged ? 'font-medium text-warn' : MUTED}`}>{q.lines[i].text}</p>}
          {q && !it.from && (q.lines[i]?.where === 'not-matched' || it.pick) && <SelectField id={`fld-item-${n}-pick`} class="mt-2 max-w-sm" label="What it is in our list of rates"
            value={it.pick ?? ''} placeholder="Choose one" options={FAMILY_CHOICES} onChange={(pick) => set(i, { pick: pick || undefined })} />}
        </li>;
      })}
    </ol>
    <button type="button" data-testid="add-item" class={`mt-4 ${BUTTON}`} onClick={() => update((x) => ({ ...x, items: [...x.items, blankItem()] }))}>Add an item</button>
  </Section>;
}

/**
 * Start from the bill (E4b): the planning estimate's bill of quantities as the items, for the contractor's rates. It
 * replaces the items typed so far, after asking.
 */
function FromBill({ s, update }: { s: EstimateState; update: Update }) {
  const [said, setSaid] = useState('');
  const go = () => {
    const typed = s.items.some((it) => it.description.trim() || it.quantity.trim() || it.rate.trim());
    if (typed && !window.confirm('Replace the items typed so far with the bill’s lines?')) return;
    const next = fromBill(s, sharedPlan());
    if (typeof next === 'string') { setSaid(next); return; }
    setSaid('');
    update(() => next);
  };
  return <div class="mb-6">
    <p class={`mt-4 ${HINT}`}>Asked contractors to quote on the bill of quantities above? Start from it: its lines filled in, for you to type one contractor’s rates and see each against our list of rates for materials and work.</p>
    <button type="button" data-testid="from-bill" class={`mt-2 ${BUTTON}`} onClick={go}>Start from the bill</button>
    {said && <p data-testid="from-bill-said" class="mt-2 text-sm text-warn">{said}</p>}
  </div>;
}

/** Each rate against the library's band at its line's level (E4b): the lines to check, those left out and those not matched; the rule and the GST line. */
function Against({ q }: { q: QuoteView }) {
  const list = (id: string, title: string, xs: string[]) => xs.length > 0 && <div class="mt-3">
    <p class="text-sm font-medium text-ink">{title}: {xs.length}</p>
    <ul data-testid={id} class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink">{xs.map((x, k) => <li key={k}>{x}</li>)}</ul>
  </div>;
  return <Section id="against" title="Against our list of rates">
    <p data-testid="quote-gst" class="mt-2 text-sm text-ink">{QUOTE_GST}</p>
    <p data-testid="quote-rule" class={`mt-2 text-sm ${MUTED}`}>{QUOTE_RULE} {QUOTE_WHY}</p>
    {q.blocked && <><p class="mt-2 text-sm text-bad">{q.blocked}</p><TellUs class="mt-1 text-sm text-ink" /></>}
    {!q.blocked && !q.flagged.length && !q.leftOut.length && !q.unmatched.length && <p data-testid="quote-clear" class="mt-3 text-sm text-ink">No rate to check, and nothing left out.</p>}
    {list('quote-flagged', 'Rates to check', q.flagged)}
    {list('quote-left-out', 'Left out of the quotation (no rate)', q.leftOut)}
    {list('quote-unmatched', 'Not matched to our list of rates', q.unmatched)}
  </Section>;
}

/** The estimate as the engine works it out: the abstract of cost, the total and the cost per sq ft; or what is still needed. */
function Result({ p }: { p: EstimatePreview }) {
  const v = p.view;
  return <Section id="result" title="The estimate">
    {/* The answer as paper, there at once (docs/archive/DESIGN-SITE.md, tool pages). */}
    <div class="paper mt-6 rounded-card p-4 sm:p-6">
    <p data-testid="est-status" data-result={p.blocked ? 'blocked' : p.needs.length ? 'provisional' : 'ready'} class={`${STATE} ${answerRule(!p.needs.length && !p.blocked)} ${p.needs.length || p.blocked
      ? 'text-warn' : 'text-ink'}`}>{!p.needs.length && !p.blocked && <Tick />}{statusText(p)}</p>
    {p.blocked && <><p class="mt-2 text-sm text-bad">{p.blocked}</p><TellUs class="mt-1 text-sm text-ink" /></>}
    {p.needs.length > 0 && <ul data-testid="est-needs" class="mt-2 list-disc space-y-0.5 pl-5 text-sm text-ink">{p.needs.map((n) => <li key={n}>{n}</li>)}</ul>}
    {v && <>
      <table data-testid="est-abstract" class="mt-4 w-full border-collapse text-sm">
        <thead><tr class="border-b border-edge">
          <th scope="col" class="py-2 pr-3 text-left font-medium text-ink-muted">Abstract of cost</th>
          <th scope="col" class="py-2 text-right font-medium text-ink-muted">Rupees</th>
        </tr></thead>
        <tbody>
          {v.heads.map((h) => <tr key={h.no} class="border-b border-line">
            <th scope="row" class="py-1.5 pr-3 text-left font-normal text-ink">{h.no}. {h.label}</th>
            <td data-testid={`head-${h.no}`} class="py-1.5 text-right num text-ink">{h.amount}</td>
          </tr>)}
          {v.totals.map((t) => <tr key={t.id} class={t.id === 'works' || t.id === 'total' ? 'border-t border-ink' : ''}>
            <th scope="row" class={`py-1.5 pr-3 text-left ${t.id === 'works' || t.id === 'total' ? 'font-semibold' : 'font-normal'} text-ink`}>{t.label}</th>
            <td data-testid={`est-${t.id}`} class={`py-1.5 text-right num ${t.id === 'works' || t.id === 'total' ? 'font-semibold' : ''} text-ink`}>{t.amount}</td>
          </tr>)}
        </tbody>
      </table>
      {v.perSqft && <p class="mt-3 text-ink">Cost per sq ft of built-up area: <span data-testid="est-per-sqft" class="font-semibold num">₹{v.perSqft}</span></p>}
      <p class={`mt-2 text-sm ${MUTED}`}>Each item's amount is on its card; the download lists them all.</p>
    </>}
    </div>
  </Section>;
}

/** The document's own facts, asked once, then the PDF, the Excel copy and the Word copy. */
/** The quotation's missing facts, each a link to its box (UXR7, as on the CMA and the report). */
const DOC_LINK = docLink([['The borrower', 'fld-est-borrower'], ['The property', 'fld-est-property'], ['The lender', 'fld-est-lender'],
  ['Prepared by', 'fld-est-preparedBy']]);
function Download({ s, p, update }: { s: EstimateState; p: EstimatePreview; update: Update }) {
  const f = s.doc, set = (patch: Partial<EstimateFacts>) => update((x) => ({ ...x, doc: { ...x.doc, ...patch } }));
  // Drawn only once the estimate shows figures (UX-38.2), so it never waits on the page.
  const own = docNeeds(f);
  const field = (id: keyof EstimateFacts, label: string, hint?: string) =>
    <TextField id={`fld-est-${id}`} autoComplete={autofill(id)} label={label} hint={hint} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])} onCommit={(t) => set({ [id]: t })} />;
  return <Section id="download" title="Download the estimate">
    <p class={`mt-2 ${HINT}`}>A PDF for the lender, an Excel copy and a Word copy to edit, made in your browser from the figures above.</p>
    <div class="mt-4 grid gap-4 sm:grid-cols-2">
      {field('borrower', 'Borrower’s name')}
      {field('property', 'Property’s address')}
      {field('lender', 'Lender', 'The bank or finance company, and the branch, if known.')}
      {field('preparedBy', 'Prepared by', 'The engineer or architect, with registration number, if any.')}
    </div>
    <div class="mt-6">
      <p data-testid="est-doc-status" class={`${STATE} ${own.length ? 'text-warn' : 'text-ink'}`}>{!own.length && <Tick />}{docStatus(s, p)}</p>
      {own.length > 0 && <ul data-testid="est-doc-needs" class="mt-1 list-disc space-y-0.5 pl-5 text-sm text-ink">{own.map(DOC_LINK)}</ul>}
      <Downloads pre="est" doc={(today) => estimateDoc(s, p, today)} name={(kind) => fileName(s, p, kind)} />
      <InAppNote id="est-in-app" />
    </div>
  </Section>;
}
