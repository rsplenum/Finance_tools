/**
 * The blocks Wave 3 adds to the report's questions (REPORT37-W3): the business (PR-21), the other schemes (PR-05), what the
 * bank is charged and what else secures the loan (PR-13, PR-15), the quotations (PR-14) and what a credit officer would ask.
 * Every figure is the engine's; each block edits the one state the form holds.
 */
import type { ComponentChildren } from 'preact';
import { reviewSums } from '../../../engine/report-review';
import { paperRule, type PrimaryId } from '../../../engine/security';
import { parseAmount } from '../../../engine/parse';
import { inr, shortRs } from '../../../engine/util';
import { autofill, BUTTON, CheckCard, Choice, HINT, SelectField, TextField, type TextProps } from '../fields';
import { misread } from '../words';
import { boxSaid } from '../ids';
import { drawnActivity, inputOf, primaryOf, quotedOf, type ReportFacts, type ReportState } from './model';
import type { OfficerNote } from './officer-notes';
import { NO_QUOTE, noneOffered, OFFER_LABELS, OFFER_ORDER, offersOf, OTHER_CHOICES, otherFlags, otherOf, otherPctOf, otherWorked, paperLabel, papersOffered, typedSubsidy, withOffer, withOther, type Offer, type QuoteText } from './offers';

type Update = (f: (x: ReportState) => ReportState) => void;
const rs = (n: number) => `₹${inr(Math.round(n), 0)}`;
const amountOf = (t: string) => (t.trim() ? parseAmount(t) : undefined);
const tidy = (t: string) => { const n = parseAmount(t); return n === undefined ? t : inr(n, Number.isInteger(n) ? 0 : 2); };
const wrong = (t: string) => !!t.trim() && amountOf(t) === undefined;
const NIL: Partial<TextProps> = { pro: true, byDefault: '0', keepBlank: true };
const Money = (p: { id: string; label: string; value: string; set: (t: string) => void; hint?: string; more?: Partial<TextProps> }) =>
  <TextField id={p.id} label={p.label} unit="₹" inputMode="decimal" value={p.value} hint={p.hint} tidy={tidy} invalid={wrong(p.value)}
    said={wrong(p.value) ? misread.amount(`the ${p.label.charAt(0).toLowerCase()}${p.label.slice(1)}`, '10,00,000 or 10 L') : undefined} onCommit={p.set} {...p.more} />;

/** PR-21: the business itself, on the first step. It changes no figure and holds nothing up: the cover prints it. */
export function Business({ s, update, hinted }: { s: ReportState; update: Update; hinted: (id: string, el: ComponentChildren) => ComponentChildren }) {
  const f = s.doc, drawn = drawnActivity(s);
  const field = (id: keyof ReportFacts, label: string, more: Partial<TextProps> = {}) => hinted(`fld-rep-${id}`,
    <TextField id={`fld-rep-${id}`} autoComplete={autofill(id)} label={label} value={f[id]} said={boxSaid(f[id])} invalid={!!boxSaid(f[id])}
      onCommit={(t) => update((x) => ({ ...x, doc: { ...x.doc, [id]: t } }))} {...more} />);
  return <section aria-labelledby="business-h" data-testid="rep-business" class="mt-8">
    <h3 id="business-h" class="text-sub font-medium text-ink">Your business</h3>
    <p class={`mt-1 ${HINT}`}>For the cover of the report. You can fill these in later.</p>
    <div class="mt-3 grid gap-4 @md:grid-cols-2">
      {field('name', 'Business name')}
      {field('activity', 'Business activity', { hint: drawn ? 'From your answers. Change it if your Udyam registration says otherwise.' : 'Like “Manufacture of corrugated boxes”.', byDefault: f.activity.trim() ? undefined : drawn, keepBlank: drawn !== undefined })}
      {field('address', 'Business address', { class: '@md:col-span-2' })}
    </div>
  </section>;
}

/** PR-05: which of the other schemes, what it gives on these costs, and where the loan stands outside its limits. */
export function OtherScheme({ s, update }: { s: ReportState; update: Update }) {
  const o = otherOf(s), w = otherWorked(s), over = typedSubsidy(s), loan = amountOf(s.loan.amount), cost = reviewSums(inputOf(s)).cost?.total;
  const typed = o?.subsidy === 'typed', pctBad = Number.isNaN(otherPctOf(s));
  return <div data-testid="rep-other-scheme" class="mt-6">
    <SelectField id="fld-other-scheme" label="Which scheme" value={s.otherScheme ?? ''} placeholder="Choose" options={OTHER_CHOICES}
      onChange={(v) => update((x) => withOther(x, { otherScheme: v as ReportState['otherScheme'] }))} />
    {o && <>
      <p data-testid="rep-other-says" class="mt-3 max-w-prose text-ink text-pretty">{o.says}</p>
      {o.note && <p class={`mt-1 max-w-prose ${HINT}`}>{o.note}</p>}
      {typed && <div class="mt-4 grid gap-4 @md:grid-cols-2">
        {o.id === 'custom' && <TextField class="@md:col-span-2" id="fld-other-name" label="Name of the scheme" value={s.otherName ?? ''} onCommit={(otherName) => update((x) => ({ ...x, otherName }))} />}
        <TextField id="fld-other-pct" label="Subsidy, share of the cost" unit="%" inputMode="decimal" value={s.otherPct ?? ''} invalid={pctBad} hint="Of the cost of the assets, excluding land. Leave blank for no subsidy."
          said={pctBad ? misread.percent('the scheme’s share', '25') : undefined} onCommit={(otherPct) => update((x) => withOther(x, { otherPct }))} />
        <Money id="fld-other-cap" label="Most the scheme gives" value={s.otherCap ?? ''} set={(otherCap) => update((x) => withOther(x, { otherCap }))} hint="Blank if it has no limit." />
      </div>}
      <div role="status" aria-live="polite">
        {over !== undefined && over > 0 ? <p data-testid="rep-other-subsidy" class="mt-4 text-ink">Subsidy counted: <strong class="font-semibold tabular-nums">{rs(over)}</strong><span class="text-ink-muted">, the amount you typed.</span></p>
          : w && w.subsidy > 0 && <p data-testid="rep-other-subsidy" class="mt-4 text-ink">Subsidy on these costs: <strong class="font-semibold tabular-nums">{rs(w.subsidy)}</strong>
          <span class="text-ink-muted">{w.pct !== undefined && !w.held ? `, ${+w.pct.toFixed(2)}% of ${shortRs(w.base) ?? rs(w.base)}` : w.held ? ', the scheme’s limit' : ''}.</span></p>}
        {otherFlags(s, loan, cost).map((t) => <p key={t} class="mt-2 text-sm text-warn">{t}</p>)}
      </div>
    </>}
  </div>;
}

const NAMES: Record<PrimaryId, string> = { land: 'Land', building: 'Building', machinery: 'Machinery and equipment', vehicles: 'Commercial vehicles', fittings: 'Furniture and other assets', stocks: 'Stock and customers’ dues' };
/** PR-13: what the loan buys is charged to the bank first: civil work by mortgage, machinery and stock by hypothecation. */
export function PrimarySecurity({ s }: { s: ReportState }) {
  const p = primaryOf(s);
  if (!p) return <p class={`mt-2 ${HINT}`}>The bank’s first charge is on what the loan buys. It is listed here once the cost of project is filled in.</p>;
  const group = (g: 'civil' | 'movable', title: string, by: string, total: number) => {
    const rows = p.lines.filter((l) => l.group === g || (g === 'movable' && l.group === 'current'));
    return rows.length > 0 && <div data-testid={`rep-primary-${g}`}>
      <p class="flex items-baseline justify-between gap-3 font-medium text-ink"><span>{title}</span>{total > 0 && <span class="tabular-nums">{rs(total)}</span>}</p>
      <p class="text-sm text-ink-muted">{by}</p>
      <ul class="mt-2 divide-y divide-line border-t border-line text-sm">{rows.map((l) => <li key={l.id} class="flex items-baseline justify-between gap-3 py-1.5">
        <span class="text-ink">{NAMES[l.id]}</span><span class="tabular-nums text-ink-muted">{l.amount === undefined ? 'For the cash credit' : rows.length > 1 ? rs(l.amount) : ''}</span></li>)}</ul>
    </div>;
  };
  return <section aria-labelledby="primary-h" data-testid="rep-primary" class="mt-4 max-w-[40rem]">
    <h3 id="primary-h" class="text-sub font-medium text-ink">Primary security</h3>
    <p class={`mt-1 ${HINT}`}>What the loan buys. The bank’s first charge is on these, whatever else you offer.</p>
    {p.civil > 0 && p.movable > 0 && <div aria-hidden="true" class="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full"><span class="bg-ink/45" style={{ width: `${p.civilPct}%` }} /><span class="flex-1 bg-ink/15" /></div>}
    <div class="mt-3 grid gap-x-8 gap-y-4 @md:grid-cols-2">
      {group('civil', 'Civil', 'Mortgaged to the bank', p.civil)}
      {group('movable', 'Machinery and movable assets', 'Hypothecated to the bank; you keep and use them', p.movable)}
    </div>
  </section>;
}

const OFFER_HINTS: Partial<Record<Offer, string>> = {
  property: 'Land or a building beyond the project.', guarantor: 'Another person promises to repay.',
  cgtmse: 'Full: covers a loan with no collateral. Hybrid: covers the part your collateral does not.',
};
/** PR-15: everything else that secures the loan, any number together, or none; a paper ticked opens its value. */
export function SecurityPick({ s, update, property, under }: { s: ReportState; update: Update; property: ComponentChildren; under?: ComponentChildren }) {
  const on = offersOf(s), papers = papersOffered(s), list = OFFER_ORDER.filter((o) => !(o === 'guarantor' && on.includes('cgtmse')));
  return <><fieldset id="fld-security" class="mt-8 min-w-0">
    <legend class="text-sub font-medium text-ink">Collateral security</legend>
    <p class={`mt-1 ${HINT}`}>What else you can offer. Tick all that apply.</p>
    <div class="mt-3 grid gap-2 @md:grid-cols-2">
      {list.map((o) => <CheckCard key={o} id={`fld-security-${o}`} checked={on.includes(o)} label={OFFER_LABELS[o]} hint={OFFER_HINTS[o]} onChange={(v) => update((x) => withOffer(x, o, v))} />)}
      <CheckCard id="fld-security-none" checked={noneOffered(s)} label="None" onChange={(v) => update((x) => withOffer(x, 'none', v))} />
    </div>
  </fieldset>
    {(on.includes('property') || papers.length > 0 || on.includes('guarantor')) && <div class="mt-6 grid gap-4 @md:grid-cols-2">
      {on.includes('property') && property}
      {papers.map((k) => <Money key={k} id={`fld-paper-${k}`} label={paperLabel(k)} value={s.paperValues?.[k] ?? ''} set={(t) => update((x) => ({ ...x, paperValues: { ...x.paperValues, [k]: t } }))}
        hint={!s.paperValues?.[k]?.trim() ? 'Not counted until its value is filled in.' : k === 'goldBond' ? `Counted at ${paperRule(k).countedPct}%, as its price moves with gold.` : undefined} />)}
      {on.includes('guarantor') && <TextField id="fld-guarantor" label="Guarantor’s name, if known" value={s.guarantor ?? ''} hint="A guarantee is not counted in the security cover." onCommit={(guarantor) => update((x) => ({ ...x, guarantor }))} />}
    </div>}
    {under}
  </>;
}

/** PR-14: the quotations behind the machinery's cost, in Expert only: they go into the report's machinery and documents pages. */
export function Quotations({ s, update }: { s: ReportState; update: Update }) {
  const rows = s.quotations ?? [], q = quotedOf(s), set = (i: number, k: keyof QuoteText) => (t: string) => update((x) => ({ ...x, quotations: (x.quotations ?? []).map((r, j) => (j === i ? { ...r, [k]: t } : r)) }));
  const cell = (i: number, k: keyof QuoteText, label: string, more: Partial<TextProps> = {}) => <TextField id={`fld-quote-${i}-${k}`} label={label} value={rows[i][k]} onCommit={set(i, k)} {...more} />;
  return <fieldset id="fld-quotes" data-testid="rep-quotes" class="mt-8 pro-slot">
    <legend class="font-medium text-ink">Machinery quotations</legend>
    <p class={`mt-1 ${HINT}`}>A bank asks for a quotation for each machine. These are listed in the report.</p>
    {rows.map((r, i) => <div key={i} role="group" aria-label={`Quotation ${i + 1}`} class="mt-4 border-t border-line pt-4">
      <div class="grid grid-cols-2 gap-4 @2xl:grid-cols-4">
        {cell(i, 'item', 'Machine and model', { class: 'col-span-2' })}
        {cell(i, 'vendor', 'Supplier', { class: 'col-span-2' })}
        {cell(i, 'qty', 'Quantity', { inputMode: 'numeric', byDefault: r.qty.trim() ? undefined : '1', keepBlank: true })}
        <Money id={`fld-quote-${i}-price`} label="Price each" value={r.price} set={set(i, 'price')} />
        {cell(i, 'ref', 'Quotation number and date', { class: 'col-span-2' })}
      </div>
    </div>)}
    <div class="mt-4 flex flex-wrap gap-2">
      <button type="button" data-testid="rep-quote-add" class={BUTTON} onClick={() => update((x) => ({ ...x, quotations: [...(x.quotations ?? []), NO_QUOTE] }))}>Add a quotation</button>
      {rows.length > 0 && <button type="button" data-testid="rep-quote-remove" class={BUTTON} onClick={() => update((x) => ({ ...x, quotations: (x.quotations ?? []).length > 1 ? (x.quotations ?? []).slice(0, -1) : undefined }))}>Remove the last</button>}
    </div>
    <div role="status" aria-live="polite">{q && <p data-testid="rep-quote-total" class="mt-3 text-ink">Quotations total <strong class="font-semibold tabular-nums">{rs(q.total)}</strong>
      {q.over !== undefined && Math.abs(q.over) > 0.5 ? <span class="text-warn">, {rs(Math.abs(q.over))} {q.over > 0 ? 'above' : 'below'} the machinery cost.</span> : '.'}</p>}
      {q && Math.round(q.total) !== amountOf(s.cost.machinery) && <button type="button" data-testid="rep-quote-use" class={`mt-2 ${BUTTON}`} onClick={() => update((x) => ({ ...x, cost: { ...x.cost, machinery: inr(q.total, Number.isInteger(q.total) ? 0 : 2) } }))}>Use this as the machinery cost</button>}
    </div>
  </fieldset>;
}

/** What a credit officer would ask of this step's figures, quiet under the questions. */
export function OfficerAsks({ list }: { list?: OfficerNote[] }) {
  if (!list?.length) return null;
  return <aside aria-labelledby={`officer-${list[0].id}`} data-testid="rep-officer" class="mt-8 max-w-[40rem] border-l-2 border-line pl-4">
    <h3 id={`officer-${list[0].id}`} class="text-sm font-medium text-ink-muted">A credit officer may ask</h3>
    <ul class="mt-1 space-y-2">{list.map((n) => <li key={n.id} data-query={n.id}>
      <p class="text-ink text-pretty">{n.question}</p>
      {n.says && <p class="text-sm text-ink-muted text-pretty">{n.says}</p>}
    </li>)}</ul>
  </aside>;
}
