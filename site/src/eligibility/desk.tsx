/**
 * What the eligibility's officer knows of the case in hand (docs/DESK-ROLLOUT.md, DESK-ELIG): the case notes, the
 * assumptions and the statement with its files, in the kit's own shapes (`desk/contract.ts`). Every figure here is one the
 * page already holds from the engine; nothing is worked out (rule 12).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { EligInput, Eligibility, Question } from '../../../engine/eligibility';
import { rs } from '../../../engine/util';
import { Downloads, useFirm } from '../Downloads';
import { markExample } from '../LoadExample';
import { FilesRow } from '../desk/Files';
import type { Assumption, Edit, NoteBlank, NoteLine, NotePart } from '../desk/contract';
import type { CoverStyle, Trade } from '../doc/cover-art';
import type { Doc } from '../doc/doc';
import { paperPages, type PaperPages } from '../doc/layout';
import { INPUT, type AssumedRow } from '../fields';
import { InlineChoice, InlineText } from '../worked/InlineEdit';
import { QUIET } from '../worked/parts';
import type { BoxProps } from './Boxes';
import { boxText, key, readAnswer, shown } from './ask';
import { eligibilityDoc, type EligCover } from './document';
import type { EligAsked } from './officer-notes';
import { boxOf, leftAt, openIn, type Stop } from './steps';

/** Where the walk opens: on the step it was left at, else the first with a box still needed. */
export function stopAt(stops: Stop[], at: string | undefined, untouched: boolean): Stop {
  const found = at && (stops.find((s) => s.id === at) ?? stops.find((s) => s.id === at.split('-')[0]));
  return found || (untouched ? stops[0] : stops.find((s) => leftAt(s) > 0) ?? stops[stops.length - 1]);
}

/** One answer changed where it is read back, in its own words. */
export function inlineFor(q: Question, p: BoxProps): Edit | undefined {
  const d = p.def(q);
  if (d.type === 'choice' && d.options?.length) return (done) => <InlineChoice label={d.label} value={String(d.get() ?? '')} options={d.options!.map((o) => ({ value: String(o.v), label: o.label }))}
    onPick={(v) => { const o = d.options!.find((x) => String(x.v) === v); if (o) p.put(q, o.v); }} done={done} />;
  if (d.type === 'streams' || d.type === 'emis' || d.type === 'choice') return undefined;
  return (done) => <InlineText box={`inline-${boxOf(q)}`} label={d.label} unit={d.type === 'money' ? '₹' : d.unit} inputMode={d.type === 'money' || d.type === 'num' ? 'decimal' : 'text'} value={boxText(d, d.get())}
    onCommit={(raw) => { if (!raw.trim()) { p.put(q, undefined); return; } const res = readAnswer(d, raw, p.today); if (!res.problem) p.put(q, res.v); }} done={done} />;
}

export interface NotesAsk { stops: Stop[]; p: BoxProps; was?: Record<string, string>; asks: EligAsked[]; go: (q: Question) => void }
/** The case in the order an officer reads it: the loan, each applicant with their income, the EMIs, the property, the new loan. */
export function caseNotes({ stops, p, asks, go }: NotesAsk): NotePart[] {
  const people = [...new Set(stops.flatMap((s) => (s.who ? [s.who] : [])))], many = people.length > 1, named = (w: number) => p.input.applicants[w - 1]?.name?.trim();
  const parts: { id: string; name: string; steps: string[] }[] = [
    { id: 'loan', name: 'Loan', steps: ['loan', 'purpose', 'mind', 'who'] },
    ...people.map((w) => ({ id: `applicant-${w}`, name: named(w) || (many ? `Applicant ${w}` : 'Applicant'), steps: [`p${w}`, `g${w}`] })),
    { id: 'running', name: 'Existing EMIs', steps: ['running'] },
    { id: 'property', name: p.input.loan === 'vehicle' ? 'Vehicle' : p.input.loan === 'consumer' ? 'Purchase' : p.input.loan === 'lrd' ? 'Lease and property' : 'Property', steps: ['price', 'lease', 'property'] },
    { id: 'terms', name: 'Interest and repayment', steps: ['newLoan', 'ways'] },
  ];
  const last = people[people.length - 1];
  return parts.map((part): NotePart => {
    const at = stops.filter((s) => part.steps.includes(s.id));
    const lines = at.flatMap((s) => s.qs).filter((q) => q.id !== 'streams').flatMap((q): NoteLine[] => {
      const d = p.def(q), v = d.get(), text = shown(d, v), box = boxOf(q), inline = inlineFor(q, p);
      // A figure left at nil in an optional box says nothing to an officer.
      return !text || (q.optional && v === 0) ? [] : [{ key: box, label: d.short, text, go: () => go(q), asks: asks.filter((a) => a.box === box), ...(inline ? { inline } : {}), ...(was?.[key(q)] && was[key(q)] !== text ? { was: was[key(q)] } : {}) }];
    });
    const has = new Set(lines.map((l) => l.key));
    const blanks = at.flatMap(openIn).filter((q) => q.id !== 'streams' && !has.has(boxOf(q))).map((q): NoteBlank => { const inline = inlineFor(q, p); return { key: boxOf(q), label: p.def(q).short, wanted: true, go: () => go(q), ...(inline ? { inline } : {}) }; });
    return { id: part.id, name: part.name, steps: at.map((s) => s.id), left: at.reduce((n, s) => n + leftAt(s), 0), lines, blanks, added: [],
      ...(part.id === `applicant-${last}` && p.e?.counted ? { total: { label: `Income counted a month${many ? ', all applicants' : ''}`, value: rs(Math.round(p.e.counted)) } } : {}),
      loose: asks.filter((a) => at.some((s) => s.id === a.step) && !has.has(a.box)) };
  }).filter((x) => x.steps.length > 0 && (x.lines.length > 0 || x.blanks.length > 0 || x.loose.length > 0));
}

/** The page's assumptions in the notepad's shape: what, its value, and its reason on tap. */
export const assumedRows = (rows: AssumedRow[]): Assumption[] =>
  rows.map((r) => ({ id: r.id, what: r.what, shown: r.value, brief: r.reason, reason: r.reason, why: r.why ?? r.own ?? '', ...(r.go ? { go: r.go } : {}) }));
/** The editor of one assumption, with the way out of it. */
export const assumedEdit = (body: ComponentChildren): Edit => (done) => <div>{body}<button type="button" class={`${QUIET} mt-3`} onClick={done}>Done</button></div>;

// ---- The cover ----

export interface CoverState { style?: CoverStyle; trade?: Trade; details: EligCover }
const KEY = 'elig-cover';
const FIELDS: [keyof EligCover, string, string][] = [['name', 'Name', 'name'], ['address', 'Address', 'street-address'], ['bank', 'Bank and branch', 'organization'], ['by', 'Prepared by', 'off']];
/** The cover's choice and its details, kept on this device between visits (never sent anywhere). */
export function useEligCover(): [CoverState, (f: (c: CoverState) => CoverState) => void] {
  const [c, setC] = useState<CoverState>({ details: {} });
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v && typeof v === 'object') setC({ style: v.style, trade: v.trade, details: v.details ?? {} }); } catch { /* nothing kept */ } }, []);
  const put = (f: (c: CoverState) => CoverState) => setC((was) => { const v = f(was); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } return v; });
  return [c, put];
}
/** What goes on the cover, closed until asked for: four boxes, all optional. */
export function CoverDetails({ c, put }: { c: CoverState; put: (f: (c: CoverState) => CoverState) => void }) {
  const given = FIELDS.filter(([k]) => c.details[k]?.trim()).length;
  return <details class="fold max-w-[40rem]" data-testid="elig-cover-details">
    <summary class="cursor-pointer text-sm font-medium text-ink">Details for the report’s cover{given ? <span class="ml-2 font-normal text-ink-muted">{given} given</span> : <span class="ml-2 font-normal text-ink-muted">optional</span>}</summary>
    <div class="mt-3 grid gap-4 @md:grid-cols-2">{FIELDS.map(([k, label, auto]) => <div key={k}><label for={`elig-cover-${k}`} class="block text-sm font-medium text-ink">{label}</label>
      <input id={`elig-cover-${k}`} type="text" autoComplete={auto} class={`${INPUT} mt-1 w-full`} value={c.details[k] ?? ''}
        onInput={(e) => { const v = e.currentTarget.value; put((x) => ({ ...x, details: { ...x.details, [k]: v } })); }} /></div>)}</div>
  </details>;
}

/** The statement with its cover's drawing on it, so every file carries the one picked. */
export function eligDoc(i: EligInput, e: Eligibility, today: string, c: CoverState, trade: Trade): Doc | undefined {
  const d = eligibilityDoc(i, e, today, c.details), art = c.style && { style: c.style, trade: c.trade ?? trade };
  return d && art ? { ...d, parts: d.parts.map((p) => ({ ...p, blocks: p.blocks.map((b) => (b.kind === 'cover' ? { ...b, art } : b)) })) } : d;
}

export interface PadDoc { doc: Doc; pages: PaperPages }
/** The download's own document and its pages, made a moment after the answers rest, so a slider or a box never waits on it. */
export function usePadDoc(make: () => Doc | undefined, on: unknown[], o: { ready: boolean; example: boolean; wait: number }): PadDoc | undefined {
  const firm = useFirm(), [made, setMade] = useState<PadDoc>();
  useEffect(() => {
    if (!o.ready) { setMade(undefined); return; }
    const t = setTimeout(() => { const d = make(), m = d && o.example ? markExample(d) : d, doc = m && firm ? { ...m, firm } : m;
      setMade(doc && { doc, pages: paperPages(doc) }); }, o.wait);
    return () => clearTimeout(t);
  }, [...on, o.ready, o.example, firm, o.wait]);
  return o.ready ? made : undefined;
}

/** The files under the pages: free, so every page stays open (`TOOLS` in pay.ts has no eligibility). */
export function EligFiles({ doc, name, total }: { doc: (today: string) => Doc | undefined; name: string; total?: number }) {
  return <FilesRow pre="elig" total={total}>{(format) => <Downloads pre="elig" one={format} doc={doc} name={(k) => `${name}.${k}`} />}</FilesRow>;
}
