/**
 * The write-up as read and confirm (WRITE1, D-DOC-24, docs/REPORT-REVIEW.md §2): each chapter the factory makes from the
 * owners' answers (engine/report-compose.ts) is shown as it reads, its gaps named in place, with one tap to say it is right.
 * Pure, no DOM: what each chapter asks and where its answer is kept, the story cleaned for the factory, each chapter's
 * gaps, and the fingerprint a confirmation is kept by.
 *
 * - A record without its first fact (an owner with no name, a risk with no risk) or a buyer without how firm stays out
 *   of the report and is named as a gap: never filled in for them (rule 14).
 * - What the PDF cannot print (letters other than English) and a PAN, GSTIN or Udyam number (rule 19) stay out too, each
 *   said beside its box.
 * - The fingerprint is the chapter's words and the owners' own words, with the library pieces it is made of; the figures
 *   are left out. A change in the words or in the variant chosen lapses the confirmation; a figure alone does not, since
 *   the figures are the engine's and are confirmed on the Check step.
 */
import type { Chapter, Firmness, ReportStory, Span } from '../../../engine/report-compose';
import BORROWER from '../../../engine/data/report/library/borrower.json';
import { printable } from '../doc/face';
import type { StoryText } from './model';

/** The chapters made of words, in the report's order: the ones the owners read and confirm. */
export const READ_CHAPTERS = ['people', 'what', 'buyers', 'unit', 'timeline', 'cases', 'risks', 'close'] as const;
export type ReadId = typeof READ_CHAPTERS[number];
export const isRead = (id: string): id is ReadId => (READ_CHAPTERS as readonly string[]).includes(id);

export interface AskField { k: string; label: string; hint?: string; long?: boolean; choices?: { value: string; label: string }[] }
export type Ask =
  | { kind: 'text'; path: string; label: string; hint?: string }
  /** `tuple`: kept as an array of strings ([what, detail]), else as a record by the fields' keys. */
  | { kind: 'list'; path: string; label: string; one: string; fields: AskField[]; tuple?: boolean };
/** A chapter's asks: `here` named as gaps when empty, `more` under its More options. */
export interface ChapterAsks { here: Ask[]; more: Ask[] }

const FIRMS = ['order', 'letter', 'trial', 'enquiry'] as const satisfies readonly Firmness[];
type Lib = { pieces: { id: string; parts: Record<string, unknown> }[] };
const FIRM_WORDS = (BORROWER as unknown as Lib).pieces.find((x) => x.id === 'picture.buyers-by-firmness')?.parts as Record<string, string>;
/** How firm, in the words the chapter's picture uses for each: a service's trial is of the service, a maker's of the product. */
const firmChoices = (doing: boolean) => FIRMS.map((f) => ({ value: f, label: `${FIRM_WORDS[f]}: ${FIRM_WORDS[`${f}.what`].replace(/\[do\?([^|\]]*)\|([^\]]*)\]/g, doing ? '$1' : '$2')}` }));

const pairs = (path: string, label: string, one: string, what: string, detail: string, hint?: string): Ask =>
  ({ kind: 'list', path, label, one, tuple: true, fields: [{ k: '0', label: what, ...(hint ? { hint } : {}) }, { k: '1', label: detail }] });

/** What each chapter asks, by its id; the cases chapter asks the cause of each case the trade works. `doing`: a service. */
export function asksOf(id: ReadId, cases: { id: string; label: string }[] = [], doing = false): ChapterAsks {
  switch (id) {
    case 'people': return {
      here: [{ kind: 'list', path: 'promoters', label: 'The owners', one: 'an owner', fields: [
        { k: 'name', label: 'Name' },
        { k: 'role', label: 'Their part in the business', hint: 'For example: Partner, buying and quality' },
        { k: 'past', label: 'What they have done before', long: true },
        { k: 'brings', label: 'What they bring', hint: 'For example: their share of the money, from savings' },
      ] }],
      more: [pairs('enterprise', 'More about the business', 'a fact', 'What', 'As it stands', 'For example: Udyam registration. The numbers stay on the papers: they are not printed')],
    };
    case 'what': return {
      here: [
        { kind: 'text', path: 'why.this', label: 'Why this business', hint: 'What you know of the trade, and what buyers lack today' },
        { kind: 'text', path: 'why.here', label: 'Why this place', hint: 'What it is near: the buyers, what you buy, the road, your own land' },
        { kind: 'text', path: 'why.now', label: 'Why now' },
      ],
      more: [],
    };
    case 'buyers': return {
      here: [
        { kind: 'list', path: 'buyers', label: 'Who has said they will buy', one: 'a buyer', fields: [
          { k: 'who', label: 'Who', hint: 'A buyer the lender could ask: a firm, a shop, a hotel' },
          { k: 'firm', label: 'How firm', choices: firmChoices(doing) },
          { k: 'said', label: 'What they said or ordered' },
          { k: 'date', label: 'Dated', hint: 'The date on their order, letter or message' },
        ] },
        { kind: 'text', path: 'market', label: 'What you know of your market', hint: 'Who buys this today, from whom, and where your price sits' },
      ],
      more: [{ kind: 'list', path: 'sellers', label: 'Who sells to these buyers today', one: 'a seller', fields: [
        { k: 'who', label: 'Who' }, { k: 'band', label: 'Their price', hint: 'For example: ₹160 to ₹200 a kg' }, { k: 'note', label: 'How they sell' },
      ] }],
    };
    case 'unit': return {
      here: [
        pairs('steps', 'The steps the work goes through', 'a step', 'Step', 'What happens'),
        pairs('site', 'The site', 'a fact', 'What', 'As it stands', 'For example: Land, Building, Power, Water'),
        pairs('inputs', 'What it buys, and from whom', 'an input', 'What', 'From whom'),
        pairs('people', 'Who does the work', 'a role', 'Who', 'What they do'),
      ],
      more: [
        { kind: 'text', path: 'slowest.step', label: 'The slowest step', hint: 'Its name as in the steps above' },
        { kind: 'text', path: 'slowest.why', label: 'Why it is the slowest' },
        pairs('ops', 'How it runs', 'a fact', 'What', 'How', 'For example: Working, One shift of eight hours'),
      ],
    };
    case 'timeline': return { here: [pairs('timetable', 'What happens before the first sale', 'a step', 'When', 'What')], more: [] };
    case 'cases': return {
      here: [
        ...cases.map((k): Ask => ({ kind: 'text', path: `cases.${k.id}`, label: `What would make things go ${k.label.toLowerCase()}` })),
        { kind: 'text', path: 'respond.down', label: 'What you would do if things go worse' },
        { kind: 'text', path: 'respond.severe', label: 'What you would do if things go much worse' },
      ],
      more: [],
    };
    case 'risks': return {
      here: [{ kind: 'list', path: 'risks', label: 'The risks you see', one: 'a risk', fields: [
        { k: 'risk', label: 'The risk' }, { k: 'hits', label: 'What it would hit', hint: 'For example: sales, or what the materials cost' },
        { k: 'sign', label: 'The first sign of it' }, { k: 'does', label: 'What is done about it' },
      ] }],
      more: [],
    };
    case 'close': return {
      here: [
        { kind: 'list', path: 'open', label: 'Still to be done', one: 'a task', tuple: true, fields: [{ k: '0', label: 'What' }, { k: '1', label: 'Who' }, { k: '2', label: 'By when' }] },
        { kind: 'list', path: 'papers', label: 'Papers with this report', one: 'a paper', fields: [{ k: 'what', label: 'The paper' }, { k: 'date', label: 'Dated' }] },
      ],
      more: [
        { kind: 'text', path: 'quotes.building', label: 'The paper the building is priced on', hint: 'For example: Civil contractor’s estimate, 20-10-2026' },
        { kind: 'text', path: 'quotes.machinery', label: 'The paper the machines are priced on', hint: 'For example: Machine maker’s quotation, 28-10-2026' },
      ],
    };
  }
}

/* ---------- Where an answer is kept ---------- */

export const getAt = (st: StoryText | undefined, path: string): unknown =>
  path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), st);
export function setAt(st: StoryText | undefined, path: string, v: unknown): StoryText {
  const [k, ...rest] = path.split('.'), o = (st ?? {}) as Record<string, unknown>;
  return { ...o, [k]: rest.length ? setAt(o[k] as StoryText, rest.join('.'), v) : v } as StoryText;
}
/** A new record for a list: every field empty, a choice unchosen. */
export const blankOf = (a: Extract<Ask, { kind: 'list' }>): unknown => (a.tuple ? a.fields.map(() => '') : Object.fromEntries(a.fields.map((f) => [f.k, ''])));

/* ---------- The story, cleaned for the factory ---------- */

/** A PAN, a GSTIN or an Udyam number: on the papers, never printed in the report (rule 19). */
export const ID_NUMBER = /\b[A-Z]{5}\d{4}[A-Z]\b|\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b|\bUDYAM-[A-Z]{2}-\d{2}-\d{7}\b/i;
/** Why a typed text cannot go in the report as it stands, said under its box; undefined when it can. */
export function whyNot(t: string): string | undefined {
  if (!t.trim()) return undefined;
  if (ID_NUMBER.test(t)) return 'A PAN, GSTIN or Udyam number stays on the paper itself: it is not printed in the report. Leave the number out.';
  if (!printable(t)) return 'In English letters, please: the PDF prints only those.';
  return undefined;
}
/** The text as it goes in the report: spaces tidied, and nothing that cannot print or must not. */
const tidy = (t: unknown): string => { const v = typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : ''; return v && !whyNot(v) ? v : ''; };
type Rec = Record<string, unknown>;
const recs = <K extends string>(xs: unknown, keys: readonly K[], ok: (r: Record<K, string>) => boolean = () => true): Record<K, string>[] =>
  (Array.isArray(xs) ? xs : []).map((r) => Object.fromEntries(keys.map((k) => [k, tidy((r as Rec)?.[k])])) as Record<K, string>).filter((r) => r[keys[0]] && ok(r));
const tuples = <N extends 2 | 3>(xs: unknown, n: N) => (Array.isArray(xs) ? xs : [])
  .map((r) => Array.from({ length: n }, (_, i) => tidy((r as unknown[])?.[i]))).filter((r) => r[0]) as (N extends 2 ? [string, string] : [string, string, string])[];

export type StoryPart = Omit<ReportStory, 'name' | 'address' | 'oneLine' | 'report' | 'assumed' | 'specimen'>;
/** The owners' facts as the factory takes them: only what is complete enough to print, each as typed. */
export function storyFrom(st: StoryText | undefined): StoryPart {
  const s = st ?? {}, steps = tuples(s.steps, 2), step = tidy(s.slowest?.step);
  return {
    promoters: recs(s.promoters, ['name', 'role', 'past', 'brings'] as const),
    enterprise: tuples(s.enterprise, 2),
    why: { this: tidy(s.why?.this), here: tidy(s.why?.here), now: tidy(s.why?.now) },
    buyers: recs(s.buyers, ['who', 'firm', 'said', 'date'] as const, (b) => (FIRMS as readonly string[]).includes(b.firm)).map((b) => ({ ...b, firm: b.firm as Firmness })),
    sellers: recs(s.sellers, ['who', 'band', 'note'] as const),
    market: tidy(s.market),
    ...(steps.length ? { steps } : {}),
    ...(step ? { slowest: { step, why: tidy(s.slowest?.why) } } : {}),
    ops: tuples(s.ops, 2), site: tuples(s.site, 2), inputs: tuples(s.inputs, 2), people: tuples(s.people, 2), timetable: tuples(s.timetable, 2),
    machines: [],
    quotes: { ...(tidy(s.quotes?.building) ? { building: tidy(s.quotes?.building) } : {}), ...(tidy(s.quotes?.machinery) ? { machinery: tidy(s.quotes?.machinery) } : {}) },
    papers: recs(s.papers, ['what', 'date'] as const),
    risks: recs(s.risks, ['risk', 'hits', 'sign', 'does'] as const),
    respond: { down: tidy(s.respond?.down), severe: tidy(s.respond?.severe) },
    open: tuples(s.open, 3),
    photos: [],
    cases: Object.fromEntries(Object.entries(s.cases ?? {}).map(([k, v]) => [k, tidy(v)]).filter(([, v]) => v)),
  };
}

/* ---------- Gaps ---------- */

const many = (n: number, one: string) => `${n} ${n === 1 ? one.replace(/^an? /, '') : `${one.replace(/^an? /, '')}s`}`;
/**
 * One ask's gap, in place: nothing given yet, or records left out for want of their first fact (or how firm). `given` is
 * the story the factory was given, so a list the trade pack fills (the steps) is no gap.
 */
export function gapOf(a: Ask, st: StoryText | undefined, given: StoryPart): string | undefined {
  const used = getAt(given as unknown as StoryText, a.path);
  if (a.kind === 'text') return typeof used === 'string' && used ? undefined : `${a.label}: not written yet`;
  const typed = Array.isArray(getAt(st, a.path)) ? (getAt(st, a.path) as unknown[]) : [], n = Array.isArray(used) ? used.length : 0;
  const out = a.path === 'steps' ? 0 : Math.max(typed.length - n, 0);
  if (out) return `${a.label}: ${many(out, a.one)} left out, as ${out === 1 ? 'it lacks' : 'they lack'} ${a.path === 'buyers' ? 'a name or how firm' : `the ${a.fields[0].label.toLowerCase()}`}`;
  return n ? undefined : `${a.label}: none yet`;
}
export const gapsOf = (asks: Ask[], st: StoryText | undefined, given: StoryPart): string[] => asks.flatMap((a) => gapOf(a, st, given) ?? []);
/** What an ask holds, in a few words beside its name: how many, written, or typed and still to finish. */
export function heldOf(a: Ask, given: StoryPart, st?: StoryText): string {
  const used = getAt(given as unknown as StoryText, a.path);
  if (a.kind === 'text') return typeof used === 'string' && used ? 'Written' : 'Not written yet';
  const n = Array.isArray(used) ? used.length : 0, typed = Array.isArray(getAt(st, a.path)) ? (getAt(st, a.path) as unknown[]).length : 0;
  const open = a.path === 'steps' ? 0 : Math.max(typed - n, 0), finish = open ? `${open} to finish` : '';
  return n ? [many(n, a.one), finish].filter(Boolean).join(', ') : finish ? `${many(open, a.one)} to finish` : 'None yet';
}

/** The story's slot a missing fact names, and the ask that holds it: the gap is said once, by the ask. */
// What an owner has done before is not here: the owners' list shows how many, not which of them lacks it, so it is said as a gap.
const SLOT_PATH: Record<string, string> = { 'why.this': 'why.this', 'why.here': 'why.here', 'why.now': 'why.now', market: 'market', 'risk.1': 'risks', 'promoter.name': 'promoters', who: 'promoters', 'buyer.1': 'buyers' };
/** Whether one of the chapter's asks already names a fact its words lacked (`Chapter.missing`, "piece.part: {slot}"). */
export function coveredBy(missing: string, asks: Ask[]): boolean {
  const slot = missing.match(/\{(.+)\}$/)?.[1], path = slot ? SLOT_PATH[slot] : /the cause of the case "/.test(missing) ? 'cases.' : undefined;
  return !!path && asks.some((a) => a.path === path || (path.endsWith('.') && a.path.startsWith(path)));
}

/* ---------- The fingerprint ---------- */

/** FNV-1a, 32 bits: small, the same everywhere, enough to tell one chapter's words from another's. */
const hash = (t: string) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
/**
 * The fingerprint of a chapter's words: its pieces, its words and the owners' words, its figures left out. `skip`: typed
 * words that change by themselves, as the report's date on the buyers' note, so a confirmation does not lapse overnight.
 */
export function fingerprint(ch: Chapter, skip: string[] = []): string {
  const out: string[] = [ch.id];
  const walk = (v: unknown, key = ''): void => {
    if (Array.isArray(v)) { v.forEach((x) => walk(x)); return; }
    if (!v || typeof v !== 'object') { if (typeof v === 'string' && key !== 'rule') out.push(`${key}=${v}`); return; }
    const o = v as Record<string, unknown>;
    if (typeof o.t === 'string' && (o.t === 'text' || o.t === 'fig' || o.t === 'typed' || o.t === 'br')) {
      const p = o as Span;
      out.push(p.t === 'br' ? '/' : p.t === 'fig' ? '#' : p.t === 'typed' && skip.includes(p.s) ? '@' : p.s);
      return;
    }
    for (const [k, x] of Object.entries(o)) walk(x, k);
  };
  walk(ch.title); walk(ch.blocks);
  return hash(out.join('\u0001'));
}
/** The chapters of words not confirmed as they now read. */
export const unread = (chapters: Chapter[], read: Record<string, string> | undefined, skip: string[]): Chapter[] =>
  chapters.filter((ch) => isRead(ch.id) && read?.[ch.id] !== fingerprint(ch, skip));

const plain = (s: Span[]) => s.map((p) => (p.t === 'br' ? ' ' : p.s)).join('').replace(/\s+/g, ' ').trim();
/** A chapter still to read, as the report's needs list it; `readBox` finds its place on the page. */
export const readNeed = (ch: Chapter) => `Chapter ${ch.no} read and confirmed: ${plain(ch.title)}`;
export const readBox = (need: string) => { const m = need.match(/^Chapter (\w+) read and confirmed/); return m ? `rep-read-ch${m[1]}` : undefined; };
/** Before the figures are worked out there are no chapters yet to read. */
export const READ_WAIT = 'The chapters read and confirmed, once the figures are worked out';
export const chapterTitle = (ch: Chapter) => plain(ch.title);
