/**
 * What secures the loan besides its own assets (REPORT37-W3, PR-15), and the scheme a report names beyond PMEGP, PMFME and
 * Mudra (PR-05): the answers as typed, read for the engine and said in words. `security` stays the one coarse answer every
 * older case holds; `offers` says which papers stand behind it, and is read only while the two agree.
 */
import { PAPER_KINDS, PAPER_RULES, paperRule, type PaperKind, type PaperSecurities } from '../../../engine/security';
import { OTHER_SCHEMES, otherScheme, otherSubsidy, schemeFlags, type OtherSchemeId, type OtherSubsidy } from '../../../engine/other-scheme';
import type { Quote } from '../../../engine/quotes';
import { parseAmount } from '../../../engine/parse';
import { shortRs } from '../../../engine/util';
import { onPaper } from '../ids';
import type { ReportState, Security } from './model';

const amountOf = (t: string) => (t.trim() ? parseAmount(t) : undefined);
export type Offer = 'property' | PaperKind | 'guarantor' | 'cgtmse';
const ASSETS: Offer[] = ['property', ...PAPER_KINDS];
const isAsset = (o: Offer) => ASSETS.includes(o);
const FROM: Record<Security, Offer[]> = { property: ['property'], hybrid: ['property', 'cgtmse'], cgtmse: ['cgtmse'], neither: [] };
/** The coarse answer a set of offers comes to. */
export const coarse = (o: Offer[]): Security => (o.some(isAsset) ? (o.includes('cgtmse') ? 'hybrid' : 'property') : o.includes('cgtmse') ? 'cgtmse' : 'neither');
/** What is offered: none under Mudra; no third-party guarantee beside CGTMSE, which lends without one. */
export function offersOf(s: ReportState): Offer[] {
  if (s.scheme === 'mudra' || !s.security) return [];
  const o = s.offers && coarse(s.offers) === s.security ? s.offers : FROM[s.security];
  return o.includes('cgtmse') ? o.filter((k) => k !== 'guarantor') : o;
}
/** One offer ticked or cleared, or "None" chosen; the last one cleared leaves the question open again. */
export function withOffer(s: ReportState, o: Offer | 'none', on: boolean): ReportState {
  if (o === 'none') return { ...s, offers: [], security: on ? 'neither' : undefined };
  const now = offersOf(s), next = on ? [...now.filter((k) => k !== o), o] : now.filter((k) => k !== o);
  return { ...s, offers: next, security: next.length ? coarse(next) : undefined };
}
/** The coarse answer picked in one list (the review's): the assets already ticked stay, a property standing in where there is none. */
export function withSecurity(s: ReportState, v: Security): ReportState {
  const had = offersOf(s).filter(isAsset), assets = had.length ? had : FROM.property;
  return { ...s, security: v, offers: v === 'property' ? [...assets, ...offersOf(s).filter((o) => o === 'guarantor')] : v === 'hybrid' ? [...assets, 'cgtmse'] : FROM[v] };
}
export const noneOffered = (s: ReportState) => s.security === 'neither' && !offersOf(s).length;
export const OFFER_LABELS: Record<Offer, string> = {
  property: 'Property', ...(Object.fromEntries(PAPER_RULES.map((r) => [r.id, r.label])) as Record<PaperKind, string>),
  guarantor: 'Third-party guarantee', cgtmse: 'CGTMSE guarantee',
};
export const OFFER_ORDER: Offer[] = ['property', ...PAPER_KINDS, 'guarantor', 'cgtmse'];
/** What backs the loan, in words, in the form's own order: "Property, Fixed deposit and CGTMSE guarantee". */
export function offersText(s: ReportState): string | undefined {
  if (!s.security || s.scheme === 'mudra') return undefined;
  const o = offersOf(s), names = OFFER_ORDER.filter((k) => o.includes(k)).map((k) => (k === 'cgtmse' ? (o.some(isAsset) ? 'CGTMSE for the rest' : 'CGTMSE for the whole loan') : OFFER_LABELS[k]));
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? 'None';
}
export const papersOffered = (s: ReportState): PaperKind[] => { const o = offersOf(s); return PAPER_KINDS.filter((k) => o.includes(k)); };
export const paperLabel = (k: PaperKind) => paperRule(k).valueLabel;
/** The papers' values as the engine reads them; one ticked with nothing typed stays out until it is. */
export function securitiesOf(s: ReportState): PaperSecurities | undefined {
  const out: PaperSecurities = {};
  for (const k of papersOffered(s)) { const t = s.paperValues?.[k]; if (t?.trim()) out[k] = amountOf(t) ?? NaN; }
  return Object.keys(out).length ? out : undefined;
}
export const guarantorOf = (s: ReportState) => (offersOf(s).includes('guarantor') ? { ...(onPaper(s.guarantor) ? { name: onPaper(s.guarantor) } : {}) } : undefined);

// ---- The other schemes ----
export { OTHER_SCHEMES, type OtherSchemeId };
/** The names the page lists, short; the paper prints the scheme's own label. */
export const OTHER_CHOICES = OTHER_SCHEMES.map((o) => ({ value: o.id, label: o.id === 'custom' ? 'Custom' : o.short }));
export const otherOf = (s: ReportState) => (s.scheme === 'other' ? otherScheme(s.otherScheme) : undefined);
/** The scheme's name on the papers: as typed for one of the reader's own. */
export const otherName = (s: ReportState): string | undefined => { const o = otherOf(s); return o && (o.id === 'custom' ? onPaper(s.otherName) || o.label : o.label); };
/** The share typed, 25 or 25%; NaN when it cannot be read or is not a share. */
export function otherPctOf(s: ReportState): number | undefined {
  if (!s.otherPct?.trim()) return undefined;
  const n = parseAmount(s.otherPct.replace(/%\s*$/, ''), false);
  return n !== undefined && n >= 0 && n <= 100 ? n : NaN;
}
/** The scheme, its share or its limit changed: a subsidy typed over the old one goes, so the scheme's own is counted. */
export const withOther = (s: ReportState, o: Partial<Pick<ReportState, 'otherScheme' | 'otherPct' | 'otherCap'>>): ReportState =>
  ((Object.keys(o) as (keyof typeof o)[]).some((k) => (s[k] ?? '') !== (o[k] ?? '')) ? { ...s, ...o, subsidy: '' } : s);
/** The subsidy typed over the scheme's own, in rupees, while it is the one counted. */
export const typedSubsidy = (s: ReportState) => { const o = otherOf(s); return o && o.subsidy !== 'none' && s.subsidy.trim() ? amountOf(s.subsidy) : undefined; };
/** The subsidy the scheme gives on the costs typed; undefined while its share is not known or it gives none. */
export function otherWorked(s: ReportState): OtherSubsidy | undefined {
  const o = otherOf(s);
  if (!o) return undefined;
  const cost = Object.fromEntries(Object.entries(s.cost).map(([k, t]) => [k, t.trim() ? amountOf(t) : undefined]));
  return otherSubsidy({ id: o.id, cost, pct: otherPctOf(s), cap: s.otherCap?.trim() ? amountOf(s.otherCap) : undefined });
}
/** The capital subsidy the report uses, as text for the engine: the one typed over it, else the scheme's own. */
export const otherText = (s: ReportState): string => { const o = otherOf(s); if (!o || o.subsidy === 'none') return ''; if (s.subsidy.trim()) return s.subsidy; const w = otherWorked(s); return w ? String(Math.round(w.subsidy)) : ''; };
/** Where the loan stands outside the scheme's own limits, each in one line. */
export function otherFlags(s: ReportState, loan?: number, cost?: number): string[] {
  const o = otherOf(s);
  return o ? schemeFlags(o.id, loan, cost).map((f) => (f.kind === 'share' ? `The loan is ${+f.is.toFixed(2)}% of the project cost. ${o.short} allows up to ${f.at}%.`
    : `${o.short} is for a loan ${f.kind === 'least' ? 'above' : 'up to'} ${shortRs(f.at)}.`)) : [];
}

// ---- The quotations and the people ----
export interface QuoteText { item: string; vendor: string; qty: string; price: string; ref: string }
export const NO_QUOTE: QuoteText = { item: '', vendor: '', qty: '', price: '', ref: '' };
const whole = (t: string) => { const n = t.trim() ? parseAmount(t, false) : undefined; return n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined; };
/** The rows with what a quotation must say: the machine, how many (one when blank) and its price. */
export const quotesOf = (s: ReportState): Quote[] => (s.quotations ?? []).flatMap((q) => {
  const qty = q.qty.trim() ? whole(q.qty) : 1, price = amountOf(q.price);
  const item = onPaper(q.item), vendor = onPaper(q.vendor), ref = onPaper(q.ref);
  return item && qty && price !== undefined && price > 0 ? [{ item, ...(vendor ? { vendor } : {}), qty, price, ...(ref ? { ref } : {}) }] : [];
});
export const employeesOf = (s: ReportState): number | undefined => { const n = s.employees?.trim() ? whole(s.employees) : undefined; return n !== undefined && Number.isInteger(n) ? n : undefined; };
/** The vehicles within the machinery, never past it. */
export const vehiclesOf = (s: ReportState): number | undefined => { const v = s.vehicles?.trim() ? amountOf(s.vehicles) : undefined, m = amountOf(s.cost.machinery); return v !== undefined && v > 0 && m !== undefined && v <= m ? v : undefined; };
