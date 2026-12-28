/**
 * The project report's compiler (LIB1): it puts together the report a borrower hands a lender from three things only,
 * so that it reads the same every time it is made and an AI never writes it.
 *
 * 1. The figures: projectReport(input) and, for Chapter 9, the same report worked again for each case of things going
 *    worse (engine/what-if.ts, `worse`). Every number on the page fills a slot from these (rule 12).
 * 2. The borrower's story: what they typed or confirmed (who runs it, the buyers, the papers...). It prints as typed,
 *    through slots, and is marked as theirs.
 * 3. The words: the library in engine/data/report/library/ (dated, rule 13), and the report's form in
 *    engine/data/report/rules/standard.json. A phrase is a string or variants whose first true one prints; [x?a|b] picks
 *    by a condition; {slot} is filled here. The words themselves hold no digit (a figure is always a slot); a test holds it.
 *
 * Each block carries the rule that asked for it and the piece (id@version) that worded it, for the marked copy. A typed
 * fact that is missing drops the sentence that needs it and is listed in `missing` (rule 14): the report never invents it.
 */
import STANDARD from './data/report/rules/standard.json';
import LEVELS from './data/report/rules/levels.json';
import COVER from './data/report/library/cover-summary.json';
import BORROWER from './data/report/library/borrower.json';
import MONEY from './data/report/library/money.json';
import CLOSE from './data/report/library/close.json';
import PROFESSIONAL from './data/report/library/professional.json';
import DOCUMENTS from './data/report/library/documents.json';
import { amortization, testedAverage, type Blocked, type Needs } from './dscr';
import { projectReport, workedLimit, type Report, type ReportInput, type ReportYear, type RatioPart } from './report';
import { PAPER_KINDS, primarySecurity, type PaperKind } from './security';
import { quoted, type Quote } from './quotes';
import type { OtherSchemeId } from './other-scheme';
import REPORT_DATA from './data/report.json';
import { worthOf, type Worth } from './worth';
import { worse, type WorseCase } from './what-if';
import { emisOf, monthAfter, releaseAmount, runningLoanTerms, type LoanTerms, type RunningTerms } from './loan';
import { checkHead, levelFor, type RatioId } from './ratios';
import { GROUPS, ratioFigure, ratioRows, verdictWord } from './ratio-set';
import { inr, LAKH } from './util';
import { castReport } from './cast';
import { firstYearMonthly, type FirstYear, type MonthFigures } from './report-month';
import { numberWordIn } from './words-check';
import { oneOf, paperSoldBy } from './sold-by';
import type { PackPhrase, TradePack } from './report-trades';
import { ownBlocks, ownPrinted, withEdits, type OwnChapter, type TextEdit } from './report-own';

/** How far two routes to one figure may part: `least` for figures a double holds to the paisa, and above about ₹10¹³
 * (pasted or typed in error, EDGE1) what a double cannot hold closer, so an absurd figure is said, never a crash. */
const slack = (n: number, least: number) => Math.max(least, Math.abs(n) * 1e-12);
export type { TradePack } from './report-trades';

/* ---------- What goes in ---------- */

export type Firmness = 'order' | 'letter' | 'trial' | 'enquiry';
/** The borrower's own story: every field as they typed or confirmed it. Digits here are theirs and print as typed. */
export interface ReportStory {
  name: string; address: string; oneLine: string;
  report: { no: string; version: number; date: string };
  /** A fictional business shown as a specimen: the cover says so. */
  specimen?: boolean;
  promoters: { name: string; role: string; past: string; brings: string }[];
  enterprise: [string, string][];
  why: { this: string; here: string; now: string };
  buyers: { who: string; firm: Firmness; said: string; date: string }[];
  /** Who sells to these buyers today, the price band and how it sells, as the borrower surveyed it. */
  sellers: { who: string; band: string; note: string }[];
  market: string;
  /** The steps the work goes through, as the borrower confirmed them (the trade pack's, when not given). */
  steps?: [string, string][];
  slowest?: { step: string; why: string };
  ops: [string, string][]; site: [string, string][]; inputs: [string, string][]; people: [string, string][];
  timetable: [string, string][];
  machines: [string, string, string][];
  /** The dated papers the building and the machines are priced on, as named on them. */
  quotes: { building?: string; machinery?: string };
  papers: { what: string; date: string }[];
  risks: { risk: string; hits: string; sign: string; does: string }[];
  /** What the owners would do if things go worse, and much worse. */
  respond: { down: string; severe: string };
  /** Still to be done: what, who, by when. */
  open: [string, string, string][];
  photos: string[];
  /** What would cause each case of things going worse, in the borrower's words, by the case's id. */
  cases: Record<string, string>;
  /** The stated assumptions (engine/data/report.json) the figures rest on, by id. */
  assumed: string[];
}
/** A trade's cases of things going worse (engine/data/report/rules/manufacturing.json, service.json). */
/** `says`: the case in the report's words, its sizes as slots filled from its own numbers ({volume}, {variable}, {rate},
 *  {late}), so the words cannot say other figures than the case works (WRITE1's words check). */
export interface TradeCase extends WorseCase { id: string; label: string; says?: string; /** The levels that work it; every level when none. */ levels?: LevelId[]; /** A case of things going better: it needs no cause and no response from the borrower. */ better?: boolean }
export interface TradeRules { kind: 'make' | 'do'; cases: TradeCase[] }
/** A statement as the site lays it out from the same report (site/src/report/model.ts, viewOf). */
export interface StatementTable { title: string; first: string; columns: string[]; rows: { label: string; values: string[]; kind?: string }[] }
export type StatementId = 'pl' | 'bs' | 'cf' | 'dscr' | 'wc';
/** `property`: property is offered as security; `securitySaid`: the security was chosen, though none is offered; `stage`: a new business or one already running. */
export interface Filing {
  property?: boolean; securitySaid?: boolean; stage?: 'new' | 'existing';
  /** W3 (PR-13 to PR-15, PR-05, PR-20): the paper securities chosen, valued or not; a third party's guarantee and who gives it;
   * the machinery's part that buys commercial vehicles; the quotations; a scheme beyond the three worked; the people employed. */
  papers?: PaperKind[]; guarantor?: { name?: string }; vehicles?: number; quotes?: Quote[]; other?: { id: OtherSchemeId; label: string; paper: string }; employees?: number;
  /** What the bank waits for before each later release of the loan, in the order of `loan.draws` (PR-12). */
  stages?: string[];
}
export interface ComposeInput {
  input: ReportInput; story: ReportStory;
  statements: Partial<Record<StatementId, StatementTable>>;
  trade: { rules: TradeRules; pack?: TradePack };
  /** The level of report (engine/data/report/rules/levels.json, TIERS): Advanced, the standard form, unless another is chosen. */
  level?: LevelId;
  /** What the documents chapter reads beyond the figures (PR-32): the answers the figures do not carry. Not said, a row asks for either paper. */
  filing?: Filing;
  /** Chapters printed though the answers give them nothing to say: the owners' own words go in them (chapter 2's). */
  keep?: string[];
  /** Paragraphs the owners rewrote, by their name in the chapter (PR-29), and the chapters they add (PR-30): before the declaration. */
  edits?: Record<string, TextEdit>; own?: OwnChapter[];
  /** The specimen on the website, never an issued paper: a cell that repeats the one above says it in full, since on a screen
   *  the ditto mark reads as an empty pair of quotes, and one owner's share is said as "The proprietor’s contribution is …". */
  web?: boolean;
}
/** The levels of report, from the short to the fullest: one engine, each level choosing its chapters and parts. */
export type LevelId = 'basic' | 'advanced' | 'professional';
export interface LevelDef { id: LevelId; label: string; says: string; drop?: string[]; without?: string[]; add?: { id: string; after: string; title: string }[] }
export const LEVEL_DEFS = (LEVELS as unknown as { levels: LevelDef[] }).levels;
const LEVEL_BY = new Map(LEVEL_DEFS.map((l) => [l.id, l]));
export const DEFAULT_LEVEL = (LEVELS as unknown as { default: LevelId }).default;

/* ---------- What comes out ---------- */

/** A run of words: the library's (`text`), a figure the engine worked out (`fig`), or the borrower's own (`typed`). */
export type Span = { t: 'text' | 'fig' | 'typed'; s: string } | { t: 'br' };
export type Cell = Span[];
export interface Row { kind?: 'head' | 'total' | 'mark'; cells: Cell[] }
interface Marked { rule: string; piece: string }
export type Block = Marked & (
  | { kind: 'para'; kick?: Span[]; title?: Span[]; head?: Span[]; spans: Span[]; /** Reworded by the owners: it prints in every file. */ mine?: true }
  | { kind: 'list'; title?: Span[]; items: { spans: Span[]; see?: string }[] }
  | { kind: 'facts'; title?: Span[]; rows: [Cell, Cell][] }
  | { kind: 'table' | 'picture'; name?: string; no?: string; title?: Span[]; note?: Span[]; head: Cell[]; rows: Row[]; axis?: [Span[], Span[]] }
);
/** A table, a list or a set of facts with nothing in it says nothing: it stays out of the paper (WRITE1), as a sentence
 *  whose fact is missing does. What is left to write is listed by the read and confirm, never printed as an empty table. */
const hollow = (b: Block): boolean => (b.kind === 'list' ? !b.items.length
  : !('spans' in b) && !b.rows.length && !(b.kind === 'facts' && b.title?.some((x) => x.t === 'typed'))); // an owner named, with no more facts, says who
/** A chapter; `missing`, the facts its own sentences lacked (as in `Composed.missing`), for the write-up's read and confirm (WRITE1). */
export interface Chapter { no: string; id: string; title: Span[]; blocks: Block[]; missing?: string[] }
export type Reading = 'comfortable' | 'tight' | 'short';
export interface Composed {
  cover: Block[]; summary: Block[]; chapters: Chapter[];
  /** How the cover reads, by the lowest year and the average against what lenders usually look for. */
  reading: Reading;
  /** Each piece used, as id@version. */
  used: string[];
  /** Facts the report needs before it is whole: what is missing drops the sentence that needs it. */
  missing: string[];
}

/* ---------- The library ---------- */

type Variant = { when?: string | string[]; text: string };
type Phrase = string | Variant[];
interface Piece { id: string; v: number; rule: string; when?: string[]; parts: Record<string, Phrase>; data?: Record<string, unknown> }
interface Library { pieces: Piece[] }
/** A document in the chapter's table: when it is asked for, the amount and the numbers its words carry, and where it comes from. */
export interface DocumentRow { id: string; when?: string[]; amount?: string[]; n?: Record<string, string>; source: string }
interface RuleDef { id: string; when?: string[]; says: string }
interface ChapterDef { no: string; id: string; title: string; when?: string[] }
const FORM = STANDARD as unknown as { chapters: ChapterDef[]; rules: RuleDef[]; factoryWords: string };

export const LIBRARY: Piece[] = ([COVER, BORROWER, MONEY, CLOSE, PROFESSIONAL, DOCUMENTS] as unknown as Library[]).flatMap((l) => l.pieces);
const PIECES = new Map<string, Piece>();
for (const p of LIBRARY) {
  if (PIECES.has(p.id)) throw new Error(`report-compose: the piece ${p.id} is in the library twice.`);
  PIECES.set(p.id, p);
}
const RULES = new Map(FORM.rules.map((r) => [r.id, r]));
export const FACTORY_WORDS = new RegExp(FORM.factoryWords, 'i');

/** A reference the words may hold: a chapter, an annex or one of its statements. Anything else with a digit is a figure. */
const REFS = /\b(Chapters? \d+(?: (?:and|to) \d+)?|Annex [AB]|A\.\d)\b/g;
const SLOT = /\{([\w.]+)\}/g;
const INLINE = /\[(!?[\w.]+)\?([^[\]|]*)(?:\|([^[\]]*))?\]/g;
/** The standard form's chapter ids by their number, to read a reference in the words ("Chapter 9") at any level. */
const STD_ID = new Map(FORM.chapters.map((d) => [d.no, d.id]));
const CHAPTER_REF = /\bChapter(s?) (\d+)(?: (and|to) (\d+))?\b/g;

/** Every condition the words may name: a closed list, so a misspelt one fails the build, not the page. */
const CONDITIONS = [
  'one', 'do', 'wc', 'beforeSales', 'idcAdded', 'idcLump', 'payFromSale', 'monthly', 'reading.comfortable', 'reading.tight', 'reading.short',
  'lowFirst', 'lowAbove', 'bepOver', 'bepAllClear', 'bepFallsEach', 'bepClearLater', 'bepFalls', 'profit1', 'profit2', 'patGrows', 'useRises',
  'pricesFlat', 'fixedByYear', 'written', 'severeSafe', 'downSafe', 'severeShort', 'downShort', 'irr', 'machines', 'lateCases', 'pack', 'quotes',
  'quote.building', 'quote.machinery', 'slowestSaid', 'years3', 'full2', 'avgPart', 'avgPartShort', 'buyers', 'sellers', 'expansion',
  'packRisks', 'monthsShort', 'monthsTotalShort', 'monthsEven', 'guarantee', 'holiday', 'better', 'wcTyped', 'partLow', 'yearsShort', 'composite', 'operations',
  'company', 'llp', 'land', 'building', 'plant', 'fittings', 'unsecured', 'rented', 'rentSaid', 'owned', 'property', 'valued', 'cgtmse',
  'existing', 'fresh', 'running', 'pmegp', 'pmfme', 'mudra', 'special', 'rural', 'classEight', 'edp', 'tarunRepaid', 'carriedLump', 'carriedLater', 'closesPart',
  'netted', 'subsidised', 'deposit', 'insurance', 'savings', 'goldBond', 'depositValued', 'insuranceValued', 'savingsValued', 'goldBondValued', 'guarantor', 'otherScheme', 'quoted', 'quotedShort', 'staged', 'staff',
] as const;
type Condition = (typeof CONDITIONS)[number];
export const CONDITION_IDS: readonly string[] = CONDITIONS;

/** The words, with every [x?a|b] resolved, hold no digit and no number in words ("twenty per cent", "one lakh",
 *  "double": engine/words-check.ts, WRITE1) outside a slot or a reference to a chapter. */
export function digitIn(text: string): boolean {
  const t = text.replace(SLOT, ' ').replace(REFS, ' ');
  return /\d/.test(t) || numberWordIn(t) !== undefined;
}

/* ---------- Figures, as printed ---------- */

/** The new unit's part first year with its DSCR, when it counts (D-POL-58: shown, never judged; `r.lowest` skips it). */
function partYear(r: Report): { fy: string; months: number; dscr: number } | undefined {
  const y = r.partFirst && r.years.find((v) => v.fy === r.partFirst?.fy && v.counted && v.dscr !== undefined);
  return y ? { fy: y.fy, months: (r.partFirst as { months: number }).months, dscr: y.dscr as number } : undefined;
}

/** The paper's own forms, on purpose: two places in lakh with the true minus (−), never 'about' (util `lakhCrore`); the unit is util's. */
/** Rounded on hundredths of a lakh, ₹1,000 each, so ₹59,500 reads 0.60: 0.595 is held just under itself and would print 0.59. */
const lk = (v: number) => { const n = Math.round(Math.abs(v) / (LAKH / 100)); return `${v < 0 && n ? '−' : ''}${(n / 100).toFixed(2)}`; };
/** An amount as the report prints it in ₹ lakh, to two places: the one form, for the chapters here and the annexures' statements on paper (site/src/report/paper.ts). */
export const lakhFigure = lk;
const lakh = (v: number) => `₹${lk(v)} lakh`;
const rupees = (v: number) => `${v < -0.5 ? '−' : ''}${inr(Math.round(Math.abs(v)))}`;
/** A ratio or a share with the true minus, as the amounts carry it: "−0.25", never "-0.25" (PR-37). */
const minus = (t: string) => t.replace(/^-(?=[\d.]*[1-9])/, '−').replace(/^-/, '');
const x2 = (v: number) => minus(v.toFixed(2));
const p1 = (v: number) => `${minus(v.toFixed(1))}%`;
const pct = (v: number) => `${minus(String(+v.toFixed(2)))}%`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (year: number, month: number) => `${MONTHS[month - 1]} ${year}`;
const monthOf = (ym: string) => { const [y, m] = ym.split('-').map(Number); return monthName(y, m); };
const lc1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** A line's unit in the words a paper takes (D-UX-455): how many ("room nights"), and one of it ("room night"). A line
 *  named as its own unit ("Room nights", sold by the room night) says the unit once: `same`. */
const unitOf = (q: { name?: string; unit?: string }) => {
  const u = paperSoldBy(q), name = (q.name ?? '').trim().toLowerCase();
  return { many: { t: 'typed' as const, s: u.many }, one: { t: 'typed' as const, s: oneOf(u) }, same: name === u.many || name === oneOf(u) };
};
const noDot = (s: string) => s.trim().replace(/[.。]+$/, '');

/* ---------- The compiler ---------- */

interface CaseRun { c: TradeCase; r: Report; minCash: number }
/** A slot's filling: one span, or several (a count in words is a figure beside its words: {count} buyers have). */
type Slot = { t: 'text' | 'fig' | 'typed'; s: string } | Span[];
type Extra = Record<string, Slot | undefined>;

class Composer {
  web = false;
  used = new Set<string>();
  needs: string[] = [];
  conds: Record<Condition, boolean>;
  slots: Record<string, Slot | undefined> = {};

  /** The chapters this level prints, in order, each with its number at this level: numbered from 1 in order, the
   *  annexes keeping their letters (TIERS). */
  form: ChapterDef[] = [];
  nums = new Map<string, string>();
  /** The report as its tables print it, in whole rupees adding up (CAST2, `engine/cast.ts`): a figure a sentence or an
   *  annex quotes reads it, so the words never sit a rupee from the table; every reading and condition reads `r`. */
  shown: Report;

  constructor(readonly x: ReportInput, readonly r: Report, readonly story: ReportStory, readonly trade: ComposeInput['trade'], readonly worth: Worth | { why: string }, readonly cases: CaseRun[], readonly statements: ComposeInput['statements'],
    readonly tier: LevelDef = LEVEL_BY.get(DEFAULT_LEVEL) as LevelDef, readonly months?: FirstYear | Blocked, readonly skip: ReadonlySet<string> = new Set(), readonly filing: Filing = {}, readonly own: OwnChapter[] = []) {
    this.shown = castReport(r);
    this.conds = this.conditions();
    const drop = new Set(this.tier.drop ?? []), defs: ChapterDef[] = [];
    for (const d of FORM.chapters) {
      // The owners' own chapters stand before the last, which ends with the declaration they sign (PR-30).
      if (d.id === 'close') defs.push(...own.map((o) => ({ no: '', id: `own-${o.id}`, title: o.title })));
      if (!drop.has(d.id)) defs.push(d);
      for (const a of this.tier.add ?? []) if (a.after === d.id) defs.push({ no: '', id: a.id, title: a.title });
    }
    this.form = defs.filter((d) => this.all(d.when) && !skip.has(d.id));
    let n = 0;
    for (const d of this.form) this.nums.set(d.id, /^[A-Z]$/.test(d.no) ? d.no : String(++n));
    this.fillSlots();
  }

  get ys(): ReportYear[] { return this.r.years; }
  /** The quotations behind the machinery (W3, PR-14); undefined with none whole. */
  get quotes() { return quoted(this.filing.quotes ?? [], this.x.cost.machinery); }
  get covered(): ReportYear[] { return this.r.years.filter((y) => y.dscr !== undefined); }
  run(id: string) { return this.cases.find((k) => k.c.id === id); }

  level(id: RatioId) { return levelFor(id, 'fresh'); }

  conditions(): Record<Condition, boolean> {
    const { x, r, story, trade } = this, ys = r.years, low = r.lowest as { dscr: number; fy: string }, avg = r.average as number;
    const lowLevel = this.level('dscrLowest'), avgLevel = this.level('dscrAverage');
    const bep = ys.map((y) => y.bepPct ?? Infinity);
    const safe = (id: string) => { const k = this.run(id); return !!k && !k.r.cashShort && (k.r.lowest?.dscr ?? 0) >= 1; };
    const short = (id: string) => !!this.run(id)?.r.cashShort;
    const writtenIds = (BORROWER_PIECE('picture.buyers-by-firmness').data as { written: string[] }).written;
    const steps = this.steps();
    // D-POL-25: the average is read with and without a last part year, so the lower of the two is the one judged.
    const tested = testedAverage(r) ?? avg;
    const reading: Reading = low.dscr < 1 ? 'short' : low.dscr >= lowLevel && tested >= avgLevel ? 'comfortable' : 'tight';
    return {
      one: x.taxBy === 'proprietor',
      do: trade.rules.kind === 'do',
      wc: r.wcLimit > 0.5,
      // SIM22e: a limit the borrower typed, not the one the days work out (D-UX-112): chapter 6 says whose size it is.
      composite: r.finance.wcLoan > 0.5,
      wcTyped: r.wcLimit > 0.5 && !!workedLimit(x) && Math.abs(r.wcLimit - (workedLimit(x) as { limit: number }).limit) >= 1,
      beforeSales: (x.monthsToStart ?? 0) > 0,
      idcAdded: r.idc.way === 'added' || (r.finance.interestAdded > 0.005 && r.idc.way !== 'lump'),
      // DSCR8f: a holiday's interest paid in one sum after the first sale is carried on the loan till then; before it, paid as interest paid is.
      idcLump: r.idc.way === 'lump' && r.finance.interestAdded > 0.005,
      // UX-93: the interest the loan carries at its peak: owed till one sum, or added to it past the first sale too.
      carriedLump: r.idc.way === 'lump' && r.exposure.interest > 0.005, carriedLater: r.idc.way !== 'lump' && r.idc.later > 0.005,
      // UX-93: the statement counts its months of sales, and its last year is a full one in which the loan closes part-way.
      closesPart: r.without?.fy === ys[ys.length - 1].fy && ys[ys.length - 1].months === 12 && ys.some((y) => y.months < 12),
      payFromSale: x.loan.moratoriumMonths === x.monthsToStart,
      monthly: x.loan.frequency !== 'quarterly',
      'reading.comfortable': reading === 'comfortable', 'reading.tight': reading === 'tight', 'reading.short': reading === 'short',
      lowFirst: low.fy === ys[0].fy,
      // D-POL-58: a part first year is shown, never judged; when its DSCR is under the level, "every year" says "every full year of sales".
      partLow: (partYear(r)?.dscr ?? Infinity) < lowLevel,
      // More than one year's cash short of its debt service: a title names how many, never the one year (PR-37).
      yearsShort: r.years.filter((y) => y.dscr !== undefined && y.dscr < 1).length > 1,
      lowAbove: low.dscr >= lowLevel,
      avgPart: !!r.without, avgPartShort: !!r.without && r.without.average < avgLevel - 1e-9,
      bepOver: bep[0] > 100,
      bepAllClear: bep.every((b) => b < 100),
      bepFallsEach: bep.every((b, i) => i === 0 || b < bep[i - 1] - 1e-9),
      bepClearLater: bep[0] >= 100 && bep.length > 1 && bep.slice(1).every((b) => b < 100),
      bepFalls: bep.length >= 3 && bep[0] <= 100 && bep[2] < bep[0],
      profit1: ys[0].pat > 0,
      profit2: ys[0].pat <= 0 && ys.length > 1 && ys.slice(1).every((y) => y.pat > 0),
      patGrows: ys.every((y, i) => i === 0 || y.pat >= ys[i - 1].pat),
      useRises: (ys[0].utilisationPct ?? Infinity) < (ys.at(-1)?.utilisationPct ?? 0),
      pricesFlat: (x.priceGrowthPct ?? 0) === 0, fixedByYear: !!x.fixedShape,
      written: story.buyers.some((b) => writtenIds.includes(b.firm)),
      buyers: story.buyers.length > 0, sellers: story.sellers.length > 0,
      severeSafe: safe('severe'), downSafe: safe('down'), severeShort: short('severe'), downShort: short('down'),
      irr: !('why' in this.worth) && this.worth.project.irrPct !== undefined,
      machines: story.machines.length > 0,
      lateCases: this.cases.some((k) => k.r.years.length > ys.length),
      pack: !!trade.pack,
      expansion: x.salesBy === 'expansion',
      // W3: a scheme's subsidy held in the loan (PMEGP, PMFME), or one paid beside it.
      netted: !!r.scheme && r.finance.subsidy > 0.5, subsidised: !r.scheme && r.finance.subsidy > 0.5,
      packRisks: this.packRisks(trade.pack).length > 0,
      quotes: !!story.quotes.building && !!story.quotes.machinery,
      'quote.building': !!story.quotes.building, 'quote.machinery': !!story.quotes.machinery,
      slowestSaid: !!story.slowest && steps.some(([s]) => s.toLowerCase() === story.slowest?.step.toLowerCase()),
      years3: ys.length >= 3 && ys[2].utilisationPct !== undefined,
      // The year full use is first reached, said from the figures: the second when it already stands at the third year’s level.
      full2: ys.length >= 3 && ys[1].utilisationPct !== undefined && ys[1].utilisationPct === ys[2].utilisationPct && ys[0].utilisationPct !== ys[1].utilisationPct,
      // TIERS, the Professional report's first year month by month.
      monthsShort: !!this.months && 'months' in this.months && this.months.short.length > 0,
      monthsTotalShort: !!this.months && 'months' in this.months && this.months.lowest.total < -0.005,
      // Every month prints the same figure left after the loans (an even year and an EMI): no month is the least.
      monthsEven: !!this.months && 'months' in this.months && new Set(this.months.months.map((m) => lk(m.left))).size === 1,
      guarantee: ys.some((y) => y.guaranteeFee > 0.5),
      holiday: (x.loan.moratoriumMonths ?? 0) > 0,
      // The operations chapter prints when it holds anything: sales typed as one figure with nothing else entered leave it out, and the next chapter takes its number (PR-34).
      operations: steps.length > 0 || (x.products ?? []).length > 0 || [story.ops, story.site, story.inputs, story.people].some((l) => l.length > 0) || !!trade.pack?.papers.length,
      better: this.cases.some((k) => !!k.c.better),
      ...this.filed(),
    };
  }

  /** What the documents chapter goes by (PR-32): the constitution, the cost, the premises, the security, the stage and the scheme. */
  filed() {
    const { x, r, story, filing } = this, sc = x.scheme, is = (v?: number) => (v ?? 0) > 0.5, said = story.site.map(([a, b]) => `${a} ${b}`).join(' | ');
    const property = !!filing.property || is(x.collateral), covered = !!x.guarantee?.cgtmse && sc?.id !== 'mudra', rentSaid = is(x.costHeads?.fixed?.rent);
    const rented = rentSaid || /\b(rent(ed|al)?|leased?|leasehold|tenan\w*)\b/i.test(said), existing = filing.stage === 'existing' || x.salesBy === 'expansion';
    // PMEGP takes only a new unit.
    const fresh = !existing && (filing.stage === 'new' || sc?.id === 'pmegp'), unit = r.scheme?.cost ?? r.projectCost, kind = sc?.id === 'pmegp' ? sc.activity : undefined;
    return {
      company: x.taxBy === 'company', llp: x.taxBy === 'firm' && /\b(LLP|limited liability partnership)\b/i.test(story.name),
      land: is(x.cost.land), building: is(x.cost.building), plant: is(x.cost.machinery), fittings: is((x.cost.furniture ?? 0) + (x.cost.otherAssets ?? 0)), unsecured: is(r.finance.unsecured),
      rented, rentSaid, owned: !rented && /\b(owned?|freehold)\b/i.test(said),
      property, valued: is(x.collateral), cgtmse: covered,
      ...(Object.fromEntries(PAPER_KINDS.map((k) => [k, sc?.id !== 'mudra' && (!!filing.papers?.includes(k) || is(x.securities?.[k]))])) as Record<PaperKind, boolean>),
      ...(Object.fromEntries(PAPER_KINDS.map((k) => [`${k}Valued`, is(x.securities?.[k])])) as Record<`${PaperKind}Valued`, boolean>),
      guarantor: !!filing.guarantor && !covered && sc?.id !== 'mudra', otherScheme: !sc && !!filing.other, quoted: !!this.quotes, quotedShort: (this.quotes?.over ?? 0) < 0, staged: !!x.loan.draws?.length, staff: is(filing.employees),
      existing, fresh, running: (x.running ?? []).length > 0,
      pmegp: sc?.id === 'pmegp', pmfme: sc?.id === 'pmfme', mudra: sc?.id === 'mudra',
      special: sc?.id === 'pmegp' && sc.category === 'special', rural: sc?.id === 'pmegp' && sc.area === 'rural',
      classEight: !!kind && unit > DOCUMENTS.limits.pmegpClassEight[kind], edp: sc?.id === 'pmegp' && unit > DOCUMENTS.limits.pmegpEdpExemptUpTo.value,
      tarunRepaid: sc?.id === 'mudra' && !!sc.tarunRepaid,
    };
  }

  /** A condition, `!x` for its opposite; `assumed.<id>` when the figures rest on that stated assumption. */
  is(c: string): boolean {
    if (c.startsWith('!')) return !this.is(c.slice(1));
    if (c.startsWith('assumed.')) return this.story.assumed.includes(c.slice(8));
    // TIERS: `has.<chapter>` when this level prints that chapter; `level.<id>` when the report is of that level.
    if (c.startsWith('has.')) {
      const id = c.slice(4);
      if (!FORM.chapters.some((d) => d.id === id) && !LEVEL_DEFS.some((l) => l.add?.some((a) => a.id === id))) throw new Error(`report-compose: no chapter "${id}" (in "${c}").`);
      return this.nums.has(id);
    }
    if (c.startsWith('level.')) {
      if (!LEVEL_BY.has(c.slice(6) as LevelId)) throw new Error(`report-compose: no level "${c.slice(6)}".`);
      return this.tier.id === c.slice(6);
    }
    if (!(c in this.conds)) throw new Error(`report-compose: no condition "${c}".`);
    return this.conds[c as Condition];
  }
  all(when?: string | string[]) { return [when ?? []].flat().every((c) => this.is(c)); }

  steps(): [string, string][] { return this.story.steps ?? this.trade.pack?.process ?? []; }
  /** A pack's phrase: the first variant whose conditions hold, its [x?a|b] resolved; never a digit (rule 12). */
  packSays(k: keyof TradePack['parts']): Slot | undefined {
    const pack = this.trade.pack as TradePack, ph: PackPhrase = pack.parts[k];
    const raw = typeof ph === 'string' ? ph : ph.find((v) => this.all(v.when))?.text;
    if (raw === undefined) return undefined;
    const t = this.resolve(raw);
    if (digitIn(t)) throw new Error(`report-compose: the trade pack ${pack.id}'s ${k} has a figure in its words: "${t}".`);
    return { t: 'text', s: t };
  }
  /** The trade's usual risks the borrower has not named (a risk is named when the borrower's words hold one of its words). */
  packRisks(pack?: TradePack) {
    if (!pack) return [];
    // A word counts from the start of the borrower's word, so "rain" is named by "rains", never by "training" or "drain".
    const told = this.story.risks.map((k) => `${k.risk} ${k.hits} ${k.sign}`.toLowerCase()).join(' | ');
    const named = (w: string) => new RegExp(`(?<!\\p{L})${w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(told);
    return pack.risks.filter((k) => !k.words.some(named));
  }

  fillSlots() {
    const { x, r, story, ys } = this, s = this.slots, sh = this.shown;
    const idcShown = r.cost.some((l) => l.id === 'idc' && Math.abs(l.amount - r.idc.total) < 0.01) ? (sh.cost.find((l) => l.id === 'idc') as { amount: number }).amount : r.idc.total;
    const fig = (v: string): Slot => ({ t: 'fig', s: v }), typed = (v: string | undefined): Slot | undefined => (v && v.trim() ? { t: 'typed', s: v.trim() } : undefined);
    const low = r.lowest as { dscr: number; fy: string };
    Object.assign(s, {
      cost: fig(lakh(sh.projectCost)), loan: fig(lakh(sh.finance.termLoan)),
      // W3 (Rahul, 26-12-2026): the loan as applied for in every sentence, the scheme's subsidy held against it said apart.
      asked: fig(lakh(r.scheme?.sanctioned ?? sh.finance.termLoan)), subsidy: r.finance.subsidy > 0.5 ? fig(lakh(sh.finance.subsidy)) : undefined, 'scheme.name': r.scheme ? { t: 'text', s: r.scheme.id.toUpperCase() } : this.filing.other ? { t: 'typed', s: this.filing.other.label } : undefined,
      staff: this.filing.employees ? fig(inr(this.filing.employees)) : undefined, promoter: fig(lakh(sh.finance.promoter)), 'promoter.pct': fig(p1(r.finance.promoterPct)),
      wc: r.wcLimit > 0.5 ? fig(lakh(sh.wcLimit)) : undefined, exposure: r.wcLimit > 0.5 ? fig(lakh(r.exposure.total)) : undefined, wcWorked: workedLimit(x) ? fig(lakh((workedLimit(x) as { limit: number }).limit)) : undefined, wcShare: fig(pct(100 - r.workingCapital.marginPct)), rate: fig(pct(x.loan.ratePct as number)), n: fig(String(emisOf(x.loan))),
      mor: fig(String(x.monthsToStart ?? 0)), drawn: fig(monthOf(x.loan.disbursed as string)), start: fig(monthOf(r.start)),
      first: (() => { const m = monthAfter(x.loan.disbursed as string, x.loan.moratoriumMonths ?? 0); return fig(monthName(m.year, m.month)); })(),
      instalment: fig(`₹${inr(Math.round(r.firstInstalment))}`), idc: fig(lakh(idcShown)),
      'dscr.avg': fig(x2(r.average as number)), 'dscr.low': fig(x2(low.dscr)), 'dscr.low.fy': fig(low.fy),
      'dscr.short.n': this.word('years.many', r.years.filter((y) => y.dscr !== undefined && y.dscr < 1).length),
      'dscr.avg.part': r.without ? fig(x2(r.without.average)) : undefined, 'dscr.part.fy': r.without ? fig(r.without.fy) : undefined,
      'loan.closes': (() => { const m = [...r.debt.months].reverse().find((k) => k.principal > 0.005)?.month; return m ? fig(monthOf(m)) : undefined; })(), 'last.months': fig(String(ys[ys.length - 1].months)),
      ...(() => { const p = partYear(r); return p ? { 'dscr.first': fig(x2(p.dscr)), 'dscr.first.fy': fig(p.fy), 'first.months': fig(`${p.months} month${p.months === 1 ? '' : 's'}`) } : {}; })(),
      'level.avg': fig(x2(this.level('dscrAverage'))), 'level.low': fig(x2(this.level('dscrLowest'))), just: fig(x2(1)),
      'fy.1': fig(ys[0].fy), 'use.1': ys[0].utilisationPct !== undefined ? fig(pct(ys[0].utilisationPct)) : undefined,
      'use.3': ys[2]?.utilisationPct !== undefined ? fig(pct(ys[2].utilisationPct)) : undefined,
      'bep.1': ys[0].bepPct !== undefined ? fig(p1(ys[0].bepPct)) : undefined, 'bep.3': ys[2]?.bepPct !== undefined ? fig(p1(ys[2].bepPct)) : undefined,
      'irr.project': 'why' in this.worth || this.worth.project.irrPct === undefined ? undefined : fig(p1(this.worth.project.irrPct)),
      var: x.variablePct !== undefined ? fig(pct(x.variablePct)) : undefined, fixed: x.fixedCosts !== undefined ? fig(lakh(x.fixedCosts)) : undefined,
      'sales.full': x.sales !== undefined ? fig(lakh(x.sales)) : undefined, 'sales.growth': x.salesGrowthPct !== undefined ? fig(pct(x.salesGrowthPct)) : undefined,
      'fixed.growth': fig(pct(x.fixedGrowthPct ?? 0)), 'price.growth': fig(pct(x.priceGrowthPct ?? 0)),
      'days.stock': fig(`${x.days?.stock ?? 0} days`), 'days.debtors': fig(`${x.days?.debtors ?? 0} days`), 'days.creditors': fig(`${x.days?.creditors ?? 0} days`),
      building: fig(lakh(x.cost.building ?? 0)), machinery: fig(lakh(x.cost.machinery ?? 0)),
      // How many cases chapter 9 works, the plan with them: a count, so a slot (WRITE1's words check).
      'cases.n': fig(this.count(this.cases.length)),
    });
    // TIERS: the first year month by month, when this level prints it.
    const fy = this.months;
    if (fy && 'months' in fy) {
      Object.assign(s, {
        'months.low': fig(lakh(fy.lowest.total)), 'months.low.month': fig(monthOf(fy.lowest.month)),
        'months.least': fig(lakh(fy.least.left)), 'months.least.month': fig(monthOf(fy.least.month)),
        'months.short.n': fy.short.length ? this.word(`months.${fy.short.length === 1 ? 'one' : 'many'}`, fy.short.length) : undefined,
        'months.short': fy.short.length ? fig(this.join(fy.short.map(monthOf))) : undefined,
      });
    } else if (fy) s['months.why'] = { t: 'text', s: fy.blocked };
    for (const k of this.cases) {
      const low = k.r.lowest, sh = k.r.cashShort;
      s[`${k.c.id}.low`] = low ? fig(x2(low.dscr)) : undefined; s[`${k.c.id}.low.fy`] = low ? fig(low.fy) : undefined;
      s[`${k.c.id}.short`] = sh ? fig(lakh(sh.need)) : undefined; s[`${k.c.id}.short.first`] = sh ? fig(sh.first) : undefined;
    }
    // The borrower's own words.
    const ps = story.promoters;
    Object.assign(s, {
      name: typed(story.name), address: typed(story.address), oneLine: typed(story.oneLine), date: typed(story.report.date),
      'report.no': typed(story.report.no), 'report.v': fig(String(story.report.version)),
      'promoter.name': typed(ps[0]?.name), who: typed(ps[0]?.name.split(' ')[0]),
      past: ps.length && ps.every((p) => p.past.trim()) ? typed(ps.map((p) => lc1(noDot(p.past))).join('; ')) : undefined,
      products: (x.products ?? []).length ? typed(this.join((x.products ?? []).map((p) => lc1(p.name ?? '')))) : undefined,
      slowest: typed(story.slowest && lc1(story.slowest.step)), 'slowest.why': typed(story.slowest && noDot(story.slowest.why)),
      'risk.1': typed(story.risks[0] && noDot(story.risks[0].risk)),
      'respond.down': typed(noDot(story.respond.down)), 'respond.severe': typed(noDot(story.respond.severe)),
      market: typed(story.market), 'why.this': typed(story.why.this), 'why.here': typed(story.why.here), 'why.now': typed(story.why.now),
      'quote.building': typed(story.quotes.building && lc1(story.quotes.building)), 'quote.machinery': typed(story.quotes.machinery && lc1(story.quotes.machinery)),
      ...Object.fromEntries((['trade', 'buyers', 'usual', 'terms'] as const).map((k) => [`pack.${k}`, this.trade.pack ? this.packSays(k) : undefined])),
    });
    const written = (BORROWER_PIECE('picture.buyers-by-firmness').data as { written: string[] }).written;
    const w = story.buyers.filter((b) => written.includes(b.firm));
    s['written.names'] = w.length ? typed(this.join(w.map((b) => lc1(b.who)))) : undefined;
    s['written.lead'] = w.length ? this.word(w.length === 1 ? 'written.lead.one' : 'written.lead.many', w.length, true) : undefined;
    s['written.few'] = this.word(w.length === 0 ? 'written.few.none' : w.length === 1 ? 'written.few.one' : 'written.few.many', w.length);
    const kind = this.trade.rules.kind, np = (x.products ?? []).length;
    s.offer = this.word(`offer.${kind}.${np === 1 ? 'one' : 'many'}`, np);
    s['steps.n'] = fig(this.count(this.steps().length));
  }

  count(n: number) { const c = (PIECES.get('words')?.data as { count: string[] }).count; return c[n] ?? String(n); }
  /** A count with its words ("{count} buyers have"): the count a figure, in words to twelve (rule 12), the words the
   *  library's; `cap` starts a sentence with it. */
  word(part: string, n: number, cap = false): Span[] {
    const t = this.say('words', part, { count: { t: 'fig', s: this.count(n) } }) ?? [];
    const [a, ...rest] = t;
    return cap && a && a.t !== 'br' ? [{ ...a, s: a.s.charAt(0).toUpperCase() + a.s.slice(1) }, ...rest] : t;
  }
  /** A case of things going worse in the report's words, each size a figure from the case's own numbers. */
  caseSays(c: TradeCase): Span[] {
    const n = (k: 'points' | 'months', v: number) => this.word(`${k}.${v === 1 ? 'one' : 'many'}`, v);
    return this.spans(c.says ?? '', `the case "${c.label}"`, {
      volume: c.volumePct ? { t: 'fig', s: pct(Math.abs(c.volumePct)) } : undefined,
      variable: c.variablePts ? n('points', Math.abs(c.variablePts)) : undefined,
      rate: c.ratePts ? n('points', Math.abs(c.ratePts)) : undefined,
      late: c.lateMonths ? n('months', c.lateMonths) : undefined,
    }) ?? [];
  }
  /** A list in a sentence: "a and b", "a, b and c"; with "; " between when an item has a comma of its own. */
  join(items: string[]) {
    const and = this.flat(this.say('words', 'and') ?? []), sep = items.some((i) => i.includes(',')) ? '; ' : ', ';
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(sep)}${sep === '; ' ? '; ' : ' '}${and} ${items[items.length - 1]}`;
  }
  flat(spans: Span[]) { return spans.map((p) => (p.t === 'br' ? ' ' : p.s)).join(''); }

  /** The piece, if its own condition and its rule's hold; marked as used. */
  piece(id: string): Piece | undefined {
    const p = PIECES.get(id);
    if (!p) throw new Error(`report-compose: no piece "${id}".`);
    const rule = RULES.get(p.rule);
    if (!rule) throw new Error(`report-compose: the piece ${id} names no rule of the report (${p.rule}).`);
    if (!this.all(p.when) || !this.all(rule.when) || this.tier.without?.includes(id)) return undefined;
    this.used.add(`${p.id}@${p.v}`);
    return p;
  }
  mark(p: Piece): Marked { return { rule: p.rule, piece: `${p.id}@${p.v}` }; }

  /** A part of a piece in spans: the first true variant, its [x?a|b] resolved, its slots filled. Undefined when no variant
   *  holds, or a typed fact it needs is missing (listed in `missing`). */
  say(id: string, part: string, extra: Extra = {}): Span[] | undefined {
    const p = PIECES.get(id);
    if (!p) throw new Error(`report-compose: no piece "${id}".`);
    const phrase = p.parts[part];
    if (phrase === undefined) throw new Error(`report-compose: the piece ${id} has no part "${part}".`);
    const raw = typeof phrase === 'string' ? phrase : phrase.find((v) => this.all(v.when))?.text;
    return raw === undefined ? undefined : this.spans(raw, `${id}.${part}`, extra);
  }
  spans(raw: string, where: string, extra: Extra = {}): Span[] | undefined {
    const t = this.chapters(this.resolve(raw), where);
    if (digitIn(t)) throw new Error(`report-compose: ${where} has a figure in its words: "${t}". A figure is always a slot, in digits or in words.`);
    const out: Span[] = [];
    let at = 0, missing = false;
    for (const m of t.matchAll(SLOT)) {
      if (m.index > at) out.push({ t: 'text', s: t.slice(at, m.index) });
      const name = m[1], v = name in extra ? extra[name] : this.slots[name];
      if (v === undefined) {
        if (!(name in extra) && !(name in this.slots)) throw new Error(`report-compose: ${where} names no slot "${name}".`);
        this.need(`${where}: {${name}}`);
        missing = true;
      } else if (Array.isArray(v)) out.push(...v);
      else out.push(v);
      at = m.index + m[0].length;
    }
    if (at < t.length) out.push({ t: 'text', s: t.slice(at) });
    return missing ? undefined : merge(out);
  }
  /** Every [x?a|b] resolved, the innermost first, until none is left (a choice may hold another). */
  resolve(raw: string) {
    let t = raw, was: string;
    do { was = t; t = t.replace(INLINE, (_, c: string, a: string, b = '') => (this.is(c) ? a : b)); } while (t !== was);
    return t;
  }
  /** The words name chapters by the standard form's numbers; each is printed as this level numbers it, and a chapter this
   *  level leaves out is never named (TIERS): the words must say it only under [has.<chapter>?...]. */
  chapters(t: string, where: string) {
    const at = (no: string) => {
      const id = STD_ID.get(no), here = id && this.nums.get(id);
      if (!here) throw new Error(`report-compose: ${where} names Chapter ${no}, which the ${this.tier.id} report leaves out: "${t}".`);
      return here;
    };
    return t.replace(CHAPTER_REF, (_, s: string, a: string, w?: string, b?: string) => `Chapter${s} ${at(a)}${w ? ` ${w} ${at(b as string)}` : ''}`);
  }
  need(n: string) {
    if (!this.needs.includes(n)) this.needs.push(n);
    if (this.here && !this.here.includes(n)) this.here.push(n);
  }
  /** The facts the chapter being put together lacks, each once, though the cover or an earlier chapter lacked it too. */
  here?: string[];

  /* ---------- Blocks ---------- */

  para(id: string, part = 'text', more: { head?: string; kick?: string; title?: string } = {}): Block | undefined {
    const p = this.piece(id); if (!p) return undefined;
    const spans = this.say(id, part); if (!spans) return undefined;
    const opt = (k?: string) => (k ? this.say(id, k) : undefined);
    return { ...this.mark(p), kind: 'para', spans, ...(more.head ? { head: opt(more.head) } : {}), ...(more.kick ? { kick: opt(more.kick) } : {}), ...(more.title ? { title: opt(more.title) } : {}) };
  }
  facts(id: string, title: Span[] | undefined, rows: [string, string][]): Block | undefined {
    const p = this.piece(id); if (!p) return undefined;
    return { ...this.mark(p), kind: 'facts', ...(title ? { title } : {}), rows: rows.map(([a, b]) => [typedCell(a), typedCell(b)]) };
  }

  cover(): Block[] {
    const p = this.piece('cover') as Piece, c = this.piece('contents') as Piece, s = (k: string) => this.say('cover', k) ?? [];
    const out: Block[] = [{
      ...this.mark(p), kind: 'facts', title: [{ t: 'typed', s: this.story.name }],
      rows: [
        [s('request.label'), s('request')],
        [s('who.label'), typedCell(this.story.promoters.map((q) => q.name).join(', '))],
        [s('date.label'), typedCell(this.story.report.date)],
        [s('report.label'), s('report')],
      ],
    }];
    if (this.story.specimen) out.push({ ...this.mark(p), kind: 'para', spans: s('specimen') });
    out.push({ ...this.mark(p), kind: 'para', spans: s('foot') });
    const chapters = this.chapterDefs();
    out.push({
      ...this.mark(c), kind: 'list', title: this.say('contents', 'title'),
      items: [{ spans: this.say('contents', 'summary') ?? [] }, ...chapters.map((d) => ({ spans: [...(/^[A-Z]$/.test(this.no(d.id)) ? (this.say('contents', 'annex') ?? []).concat({ t: 'text', s: ' ' }) : []), { t: 'text', s: `${this.no(d.id)} ` } as Span, ...this.title(d)], see: this.no(d.id) }))],
    });
    return out;
  }

  chapterDefs() { return this.form; }
  title(d: ChapterDef): Span[] { return d.id.startsWith('own-') ? [{ t: 'typed', s: d.title }] : this.spans(d.title, `chapter ${d.id}`) ?? []; }
  no(id: string) { return this.nums.get(id) ?? id; }

  summary(): Block[] {
    const { r, ys } = this, out: Block[] = [];
    const req = this.para('summary.request', 'text', { kick: 'kick', title: 'title' });
    if (req) out.push(req);
    // How big the business is in its first year: each cost peels off the sales.
    const sz = this.piece('summary.size') as Piece, y = ys[0], say = (k: string) => this.say('summary.size', k) ?? [];
    const peels = (sz.data as { peels: (keyof ReportYear)[] }).peels.filter((k) => Math.abs(y[k] as number) > 0.5);
    out.push({
      ...this.mark(sz), kind: 'table', title: say('title'), note: say('note'), head: [say('head.what'), say('head.amount')],
      rows: [
        { kind: 'total', cells: [say('sales'), fig(lk(y.sales))] },
        ...peels.map((k) => ({ cells: [say(k), fig(lk(-(y[k] as number)))] })),
        { kind: 'total', cells: [say('end'), fig(lk(y.pat))] },
      ],
    });
    const mo = this.piece('summary.money') as Piece, m = (k: string) => this.say('summary.money', k) ?? [];
    out.push({
      // The unit once, in the head (REP1: "lakh" stood on each of the four lines).
      ...this.mark(mo), kind: 'table', head: [m('head.what'), m('head.amount')],
      rows: [[m('cost'), fig(lk(r.projectCost))], [m('loan'), fig(lk(r.scheme?.sanctioned ?? r.finance.termLoan))], ...(this.conds.netted ? [[m('subsidy'), fig(lk(r.finance.subsidy))] as [Cell, Cell]] : []), [m('promoter'), fig(lk(r.finance.promoter))], ...(this.conds.wc ? [[m('wc'), fig(lk(r.wcLimit))] as [Cell, Cell]] : [])].map((cells) => ({ cells })),
    });
    const rp = this.piece('summary.repay') as Piece, q = (k: string) => this.say('summary.repay', k) ?? [];
    out.push({
      ...this.mark(rp), kind: 'picture', name: 'cover-dial', title: q('kick'), note: q('note'), head: [q('head.what'), q('head.is'), q('head.usual')],
      rows: [
        { cells: [q('low'), fig(x2((r.lowest as { dscr: number }).dscr)), fig(x2(this.level('dscrLowest')))] },
        { cells: [q('avg'), fig(x2(r.average as number)), fig(x2(this.level('dscrAverage')))] },
        ...(r.without ? [{ cells: [q('part'), fig(x2(r.without.average)), fig(x2(this.level('dscrAverage')))] }] : []),
      ],
    });
    out.push(this.findings('summary.favour', ['low', 'severe', 'written', 'trade', 'bep', 'quotes']));
    out.push(this.findings('summary.watch', ['low', 'bep', 'down', 'severe', 'written', 'risk']));
    const td = this.piece('summary.todo') as Piece, see = this.no((td.data as { see: string }).see);
    out.push({ ...this.mark(td), kind: 'list', title: this.say('summary.todo', 'title'), items: this.story.open.map(([what, who, by]) => ({ spans: [typed(what), { t: 'text', s: ': ' }, typed(who), { t: 'text', s: ', ' }, typed(lc1(by))], see })) });
    return out;
  }
  /** What is in the business's favour, or to watch: each finding whose condition holds, in order, at most `most`. */
  findings(id: string, parts: string[]): Block {
    const p = this.piece(id) as Piece, d = p.data as { see: Record<string, string>; most: number };
    // A finding whose chapter this level leaves out is left out with it (TIERS).
    const items = parts.flatMap((k) => { const spans = this.nums.has(d.see[k]) ? this.say(id, k) : undefined; return spans ? [{ spans, see: this.no(d.see[k]) }] : []; }).slice(0, d.most);
    return { ...this.mark(p), kind: 'list', title: this.say(id, 'title'), items };
  }

  chapter(d: ChapterDef): Chapter {
    const mine = this.own.find((o) => `own-${o.id}` === d.id);
    if (mine) return { no: this.no(d.id), id: d.id, title: this.title(d), blocks: ownBlocks(mine.text) };
    const build: Record<string, () => (Block | undefined)[]> = {
      people: () => this.people(), what: () => this.what(), buyers: () => this.buyers(), unit: () => this.unit(), timeline: () => this.timeline(),
      cost: () => this.costs(), sales: () => this.sales(), repay: () => this.repay(), cases: () => this.casesChapter(), risks: () => this.risks(),
      assume: () => this.assumptions(), docs: () => this.documents(), close: () => this.close(), annexA: () => this.annexA(), annexB: () => this.annexB(),
      monthly: () => this.monthly(),
    };
    const f = build[d.id];
    if (!f) throw new Error(`report-compose: no chapter "${d.id}".`);
    this.here = [];
    const title = this.title(d), blocks = f().filter((b): b is Block => !!b && !hollow(b)), missing = this.here;
    this.here = undefined;
    return { no: this.no(d.id), id: d.id, title, blocks, ...(missing.length ? { missing } : {}) };
  }

  people(): (Block | undefined)[] {
    const p = this.piece('fact.promoter') as Piece, s = (k: string) => this.say('fact.promoter', k) ?? [];
    // No one named runs the business: Chapter 1 cannot be whole, so the report lists the name as still to be written.
    if (!this.story.promoters.length) this.need('fact.promoter: {promoter.name}');
    // What an owner has done before is what a lender weighs first: named as missing when not written. A fact left empty is not printed.
    if (this.story.promoters.some((q) => !q.past.trim())) this.need('fact.promoter: {past}');
    return [
      ...this.story.promoters.map((q): Block => ({ ...this.mark(p), kind: 'facts', title: [typed(q.name)],
        rows: ([[s('role'), typedCell(q.role)], [s('past'), typedCell(q.past)], [s('brings'), typedCell(q.brings)]] as [Cell, Cell][]).filter(([, v]) => v.length) })),
      this.para('promoters.share', this.web && this.conds.one ? 'web' : 'text'),
      this.facts('table.enterprise', this.say('table.enterprise', 'title'), this.story.enterprise),
      this.para('fact.privacy'),
    ];
  }
  what(): (Block | undefined)[] {
    return [this.para('what.products'), this.para('pack.trade', 'text', { head: 'head' }), this.para('why.this', 'text', { head: 'head' }), this.para('why.here', 'text', { head: 'head' }), this.para('why.now', 'text', { head: 'head' })];
  }
  buyers(): (Block | undefined)[] {
    const id = 'picture.buyers-by-firmness', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    const order = (p.data as { firmness: Firmness[] }).firmness;
    const rows: Row[] = order.flatMap((f) => {
      const label: Cell = [...s(f), { t: 'br' }, ...s(`${f}.what`)];
      const bs = this.story.buyers.filter((b) => b.firm === f);
      return bs.length ? bs.map((b, i): Row => ({ cells: [i ? [] : label, typedCell(b.who), typedCell(b.said), typedCell(b.date)] })) : [{ cells: [label, s('none'), [], []] }];
    });
    const lad = 'picture.price-ladder', pl = this.piece(lad) as Piece, l = (k: string, e?: Extra) => this.say(lad, k, e) ?? [];
    const ours: Row[] = (this.x.products ?? []).map((q) => ({
      kind: 'mark', cells: [l('ours', { product: { t: 'typed', s: q.name ?? '' } }), l('ours.price', { price: { t: 'fig', s: `₹${inr(q.price ?? 0, Number.isInteger(q.price) ? 0 : 2)}` }, one: unitOf(q).one }), []],
    }));
    // No buyer named is a fact still to write, never a table of "None yet" (rule 14); no seller named, no price ladder.
    if (!this.story.buyers.length) this.need(`${id}: {buyer.1}`);
    const body = [
      this.story.buyers.length ? { ...this.mark(p), kind: 'picture', name: 'buyers-by-firmness', title: s('title'), note: s('note'), head: [s('head.firm'), s('head.who'), s('head.said'), s('head.date')], rows, axis: [s('firmer'), s('looser')] } as Block : undefined,
      this.para('pack.buyers'),
      this.para('pack.terms'),
      this.story.sellers.length ? { ...this.mark(pl), kind: 'picture', name: 'price-ladder', title: l('title'), note: l('note'), head: [l('head.who'), l('head.band'), l('head.note')], rows: [...this.story.sellers.map((v): Row => ({ cells: [typedCell(v.who), typedCell(v.band), typedCell(v.note)] })), ...ours] } as Block : undefined,
      this.para('market.reading'),
    ];
    // REV46 (UX-46.4): nothing from the answers, no chapter: the lede and the limit alone would be a page of what is not there.
    if (!body.some(Boolean)) return [];
    return [this.para('lede.buyers'), ...body, this.para('market.limit')];
  }
  /** Chapter 3's opening line names only what the chapter holds (UX-80.7a): with the capacity alone it says so, and never
   *  promises a process flow, a site, inputs or manpower that were not entered. */
  unitLede(process: boolean): Block | undefined {
    const id = 'lede.unit', p = this.piece(id); if (!p) return undefined;
    const { ops, site, inputs, people } = this.story;
    const capacity = (this.x.products ?? []).length > 0;
    const held = ([['process', process], ['capacity', capacity], ['ops', ops.length > 0], ['site', site.length > 0], ['inputs', inputs.length > 0], ['people', people.length > 0]] as [string, boolean][])
      .filter(([, on]) => on).map(([k]) => this.say(id, k) ?? []);
    if (!held.length) return undefined;
    if (held.length < 2 && capacity) return this.para(id, 'bare');
    const list = held.flatMap((n, i): Span[] => [...(i ? [{ t: 'text' as const, s: i === held.length - 1 ? ' and ' : ', ' }] : []), ...n]);
    const [first] = list;
    if (first && first.t !== 'br') list[0] = { ...first, s: first.s.charAt(0).toUpperCase() + first.s.slice(1) };
    const spans = this.say(id, 'text', { 'unit.parts': list });
    return spans && { ...this.mark(p), kind: 'para', spans };
  }
  unit(): (Block | undefined)[] {
    const pid = 'picture.process', p = this.piece(pid) as Piece, s = (k: string) => this.say(pid, k) ?? [];
    const slow = this.story.slowest?.step.toLowerCase();
    const steps = this.steps().map(([a, b]): Row => ({ kind: a.toLowerCase() === slow ? 'mark' : undefined, cells: [typedCell(a), a.toLowerCase() === slow ? [...typedCell(b), { t: 'br' }, ...s('slow')] : typedCell(b)] }));
    const cid = 'table.capacity', cp = this.piece(cid) as Piece, c = (k: string) => this.say(cid, k) ?? [];
    const ip = 'table.inputs-people';
    return [
      this.unitLede(steps.length > 0),
      steps.length ? { ...this.mark(p), kind: 'picture', name: 'process', title: s('title'), note: s('note'), head: [s('head.step'), s('head.what')], rows: steps } : undefined,
      { ...this.mark(cp), kind: 'table', title: c('title'), note: c('note'), head: [c('head.what'), c('head.month')], rows: (this.x.products ?? []).map((q) => ({ cells: [typedCell(q.name ?? ''), [fig(inr(q.unitsMonth ?? 0))[0], { t: 'text', s: ' ' }, unitOf(q).many]] })) },
      this.facts('table.operating', this.say('table.operating', 'title'), this.story.ops),
      this.para('pack.usual'),
      this.packPapers(),
      this.facts('table.site', this.say('table.site', 'title'), this.story.site),
      this.facts(ip, this.say(ip, 'inputs'), this.story.inputs),
      this.facts(ip, this.say(ip, 'people'), this.story.people),
    ];
  }
  timeline(): (Block | undefined)[] {
    const id = 'picture.timeline', p = this.piece(id), s = (k: string) => this.say(id, k) ?? [];
    const pic: Block | undefined = p && {
      ...this.mark(p), kind: 'picture', name: 'timeline', title: s('title'), note: s('note'), head: [s('head.when'), s('head.what')],
      rows: [{ cells: [[this.slots.drawn as Span], s('drawn')] }, ...this.story.timetable.map(([a, b]): Row => ({ cells: [typedCell(a), typedCell(b)] })), { kind: 'mark', cells: [[this.slots.start as Span], s('sale')] }],
    };
    return [pic, this.para('timeline.reading'), this.milestones()];
  }
  /** TIERS, the Professional report: the dates that matter, each from the engine's own schedule. */
  milestones(): Block | undefined {
    const id = 'table.milestones', p = this.piece(id); if (!p) return undefined;
    const { x, r, ys } = this, s = (k: string, e?: Extra) => this.say(id, k, e) ?? [];
    const lastOf = (t: LoanTerms) => { const a = amortization(t); return 'months' in a ? [...a.months].reverse().find((m) => m.principal > 0.005)?.month : undefined; };
    const uses = ys.map((y) => y.utilisationPct).filter((u): u is number => u !== undefined), most = uses.length ? Math.max(...uses) : undefined;
    const full = most === undefined ? undefined : ys.find((y) => y.utilisationPct === most);
    const last = lastOf(r.loanTerms as LoanTerms);
    const running = x.salesBy === 'expansion' ? ((x.running ?? []) as RunningTerms[]).map((t) => lastOf(runningLoanTerms(t))) : [];
    const rows: Row[] = [
      { cells: [[this.slots.drawn as Span], s('drawn')] },
      { kind: 'mark', cells: [[this.slots.start as Span], s('start')] },
      { cells: [[this.slots.first as Span], s('first')] },
      ...(full && most !== undefined ? [{ cells: [fig(full.fy), s('full', { 'use.full': { t: 'fig', s: pct(most) } })] }] : []),
      ...(last ? [{ cells: [fig(monthOf(last)), s('last')] }] : []),
      ...running.flatMap((m) => (m ? [{ cells: [fig(monthOf(m)), s('running')] }] : [])),
    ];
    return { ...this.mark(p), kind: 'table', name: 'milestones', title: s('title'), head: [s('head.when'), s('head.what')], rows };
  }
  /** TIERS, the Professional report: each loan and limit, its amount, rate and how it is repaid, as typed and as worked. */
  facilities(): Block | undefined {
    const id = 'table.facilities', p = this.piece(id); if (!p) return undefined;
    const { x, r } = this, f = r.finance, s = (k: string, e?: Extra) => this.say(id, k, e) ?? [];
    const lastOf = (t: LoanTerms) => { const a = amortization(t); return 'months' in a ? [...a.months].reverse().find((m) => m.principal > 0.005)?.month : undefined; };
    const holiday = (x.loan.moratoriumMonths ?? 0) > 0 ? this.word(`months.${x.loan.moratoriumMonths === 1 ? 'one' : 'many'}`, x.loan.moratoriumMonths as number) : undefined;
    const rows: Row[] = [
      // UX-93 (Rahul, 26-12-2026): the total is the limits as sanctioned, the figure page 2 and the sentence above give; the
      // moratorium's interest is a line of its own under it, and what the bank is owed with it has a name of its own.
      { cells: [s('loan'), fig(lk(r.exposure.termLoan)), fig(pct(x.loan.ratePct as number)), s('loan.how', { mor: holiday })] },
      ...(r.scheme ? [{ cells: [s('subsidy'), fig(lk(f.subsidy)), [], []] }] : []),
      ...(this.conds.wc ? [{ cells: [s('wc'), fig(lk(r.wcLimit)), fig(pct(x.wcRatePct as number)), s('wc.how')] }, { kind: 'total' as const, cells: [s('exposure'), fig(lk(r.exposure.total)), [], []] }] : []),
      ...(r.exposure.interest > 0.005 ? [{ cells: [s('interest'), fig(lk(r.exposure.interest)), [], []] }, { cells: [s('peak'), fig(lk(r.exposure.peak)), [], []] }] : []),
      ...(x.salesBy === 'expansion' ? ((x.running ?? []) as RunningTerms[]) : []).map((t): Row => {
        const end = lastOf(runningLoanTerms(t));
        return { cells: [s('running'), fig(lk((t.balance ?? t.amount) as number)), fig(pct(t.ratePct)), end ? s('running.how', { 'running.end': { t: 'fig', s: monthOf(end) } }) : []] };
      }),
      ...(r.guarantee && this.conds.guarantee ? [{ cells: [s('guarantee', { 'guarantee.label': { t: 'text', s: r.guarantee.label } }), fig(lk(r.guarantee.guaranteed)), fig(pct(r.guarantee.ratePct)), s('guarantee.how')] }] : []),
    ];
    return { ...this.mark(p), kind: 'table', name: 'facilities', title: s('title'), head: [s('head.what'), s('head.amount'), s('head.rate'), s('head.how')], rows };
  }
  /** TIERS, the Professional report: the first year from the first sale, month by month (engine/report-month.ts, worked
   *  twice; withheld, with the reason, when the two ways differ). */
  monthly(): (Block | undefined)[] {
    const fy = this.months;
    if (!fy || 'blocked' in fy) return [this.para('lede.monthly'), this.para('withheld.monthly')];
    // D-DOC-41 (Rahul, 22-12-2026): twelve months that print alike, each with cash left after the loans, say nothing the
    // year's own figures do not, so the chapter is not printed; it prints wherever a month differs or runs short.
    const alike = (k: 'sales' | 'costs' | 'left') => new Set(fy.months.map((m) => lk(m[k]))).size === 1;
    if (alike('sales') && alike('costs') && alike('left') && !fy.short.length && fy.least.left >= 0.005 * LAKH) return [];
    const id = 'picture.months-cover', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    const tid = 'table.months', tp = this.piece(tid) as Piece, t = (k: string) => this.say(tid, k) ?? [];
    const short = (ym: string) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
    type Line = Pick<MonthFigures, 'sales' | 'costs' | 'pbdit' | 'finance' | 'repaid' | 'left'>;
    const row = (label: Cell, m: Line, total?: number, kind?: Row['kind']): Row => ({ kind, cells: [label, ...[m.sales, m.costs, m.pbdit, m.finance, m.repaid, m.left].map((v) => fig(lk(v))), total === undefined ? [] : fig(lk(total))] });
    return [
      this.para('lede.monthly'),
      {
        ...this.mark(p), kind: 'picture', name: 'months-cover', title: s('title'), note: s('note'), head: [s('head'), ...fy.months.map((m) => fig(short(m.month)))],
        rows: [{ cells: [s('cash'), ...fy.months.map((m) => fig(lk(m.cash)))] }, { cells: [s('due'), ...fy.months.map((m) => fig(lk(m.due)))] }],
      },
      {
        ...this.mark(tp), kind: 'table', name: 'months', title: t('title'), note: t('note'),
        head: ['head.month', 'head.sales', 'head.costs', 'head.pbdit', 'head.finance', 'head.repaid', 'head.left', 'head.total'].map(t),
        rows: [...fy.months.map((m) => row(fig(short(m.month)), m, m.total)), row(t('year'), fy.sum, undefined, 'total')],
      },
      this.para('reading.monthly'),
    ];
  }
  /** W3 (PR-14): the quotations behind the machinery's cost, a row each, adding to their total. */
  quotesTable(): Block | undefined {
    const id = 'table.quotes', p = this.piece(id), q = this.quotes; if (!p || !q) return undefined;
    const s = (k: string) => this.say(id, k) ?? [], given = (v?: string): Cell => (v?.trim() ? typedCell(v.trim()) : fig('–'));
    return {
      ...this.mark(p), kind: 'table', name: 'quotes', title: s('title'), head: [s('head.item'), s('head.vendor'), s('head.ref'), s('head.qty'), s('head.amount')],
      rows: [...q.lines.map((l): Row => ({ cells: [typedCell(l.item), given(l.vendor), given(l.ref), fig(inr(l.qty)), fig(lk(l.amount))] })), { kind: 'total', cells: [s('total'), [], [], [], fig(lk(q.total))] }],
    };
  }
  /** W3 (PR-13, PR-15): the security for the loans: what the loan buys, mortgaged or hypothecated, then what is offered beside it. */
  securityTable(): Block | undefined {
    const id = 'table.security', p = this.piece(id), { x, conds, filing } = this; if (!p) return undefined;
    const s = (k: string) => this.say(id, k) ?? [], none = fig('–'), row = (k: string, how: string, v?: number): Row => ({ cells: [s(k), s(how), v === undefined ? none : fig(lk(v))] });
    const prime = primarySecurity({ cost: x.cost, vehicles: filing.vehicles, wcLimit: this.r.wcLimit });
    const beside: Row[] = [
      ...(conds.property ? [row('property', 'mortgage', conds.valued ? x.collateral : undefined)] : []),
      ...PAPER_KINDS.flatMap((k) => (conds[k] ? [row(k, k === 'deposit' ? 'lien' : k === 'insurance' ? 'assignment' : 'pledge', x.securities?.[k])] : [])),
      ...(conds.guarantor ? [{ cells: [filing.guarantor?.name?.trim() ? typedCell(filing.guarantor.name.trim()) : s('guarantor'), s('guarantee'), none] } as Row] : []),
      ...(this.r.guarantee ? [{ cells: [[{ t: 'text', s: this.r.guarantee.id.toUpperCase() } as Span], s('cover'), fig(lk(this.r.guarantee.guaranteed))] } as Row] : []),
    ];
    if (!prime && !beside.length) return undefined;
    return {
      ...this.mark(p), kind: 'table', name: 'security', title: s('title'), head: [s('head.what'), s('head.how'), s('head.amount')],
      rows: [
        ...(prime ? [{ kind: 'head', cells: [s('primary'), [], []] } as Row, ...prime.lines.map((l) => row(l.id, l.group === 'civil' ? 'mortgage' : 'hypothecation', l.amount))] : []),
        ...(beside.length ? [{ kind: 'head', cells: [s('beside'), [], []] } as Row, ...beside] : []),
      ],
    };
  }
  /** W3 (PR-12): the loan released in stages, a row each; the first release is what the later ones leave. */
  releasesTable(): Block | undefined {
    const id = 'table.releases', p = this.piece(id), { loan } = this.x, d = loan.draws ?? [], amount = loan.amount ?? 0; if (!p || !d.length) return undefined;
    const s = (k: string) => this.say(id, k) ?? [], later = d.map((x) => releaseAmount(x.pct, amount)), first = releaseAmount(100 - d.reduce((t, x) => t + x.pct, 0), amount);
    if (Math.abs(first + later.reduce((t, x) => t + x, 0) - amount) > slack(amount, 1)) throw new Error('report-compose: the releases do not add to the loan.');
    return {
      ...this.mark(p), kind: 'table', title: s('title'), head: [s('head.month'), s('head.stage'), s('head.amount')],
      rows: [{ cells: [fig(monthOf(loan.disbursed as string)), s('first'), fig(lk(first))] },
        ...d.map((x, i): Row => ({ cells: [fig(monthOf(x.month)), this.filing.stages?.[i] ? typedCell(this.filing.stages[i]) : fig('–'), fig(lk(later[i]))] })), { kind: 'total', cells: [s('total'), [], fig(lk(amount))] }],
    };
  }
  costs(): (Block | undefined)[] {
    const { r } = this, id = 'picture.money-in-out', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    const backs = (c: string) => (c === 'building' || c === 'machinery' || c === 'idc' || c === 'margin' || c === 'wc' ? s(c) : c === 'fee' ? s('worked') : s('own'));
    const f = r.finance;
    const funds: [string, number, Cell][] = [
      ['promoter', f.promoter, s('promoter.note')], ['loan', f.termLoan, s('loan.note')],
      // UX-93: the loan as sought, and the interest added to it beside it, never one figure under the loan's name.
      ...(f.interestAdded > 0.005 ? [['loanIdc', f.interestAdded, []] as [string, number, Cell]] : []),
      // An expansion pays the interest before its first sale from its own earnings (engine/report.ts `earnings`).
      ...(f.earnings > 0.5 ? [['earnings', f.earnings, s('earnings.note')] as [string, number, Cell]] : []),
      ...(f.subsidy > 0.5 ? [['subsidy', f.subsidy, []] as [string, number, Cell]] : []), ...(f.unsecured > 0.5 ? [['unsecured', f.unsecured, []] as [string, number, Cell]] : []),
      ...(f.wcLoan > 0.5 ? [['wcLoan', f.wcLoan, s('wcLoan.note')] as [string, number, Cell]] : []),
    ];
    const sum = funds.reduce((t, [, v]) => t + v, 0);
    if (Math.abs(sum - r.projectCost) > slack(r.projectCost, 1)) throw new Error(`report-compose: the money that meets the cost (${sum}) is not the cost of the project (${r.projectCost}).`);
    return [
      {
        ...this.mark(p), kind: 'picture', name: 'money-in-out', title: s('title'), head: [s('uses'), s('head.amount'), s('head.backs')],
        rows: [
          ...r.cost.map((c): Row => ({ cells: [[{ t: 'text', s: c.label }], fig(lk(c.amount)), backs(c.id)] })),
          { kind: 'head', cells: [s('funds'), [], []] },
          ...funds.map(([k, v, note]): Row => ({ cells: [s(k), fig(lk(v)), note] })),
          { kind: 'total', cells: [s('total'), fig(lk(r.projectCost)), []] },
        ],
      },
      this.para('cost.loan'),
      this.para('cost.wc'),
      this.facilities(),
      this.quotesTable(),
      this.securityTable(),
      this.releasesTable(),
    ];
  }
  sales(): (Block | undefined)[] {
    const { ys } = this, id = 'table.sales-profit', p = this.piece(id) as Piece, s = (k: string, e?: Extra) => this.say(id, k, e) ?? [];
    const line = (k: keyof ReportYear, kind?: Row['kind']): Row => ({ kind, cells: [s(k), ...ys.map((y) => fig(lk(y[k] as number)))] });
    const any = (k: keyof ReportYear) => ys.some((y) => Math.abs(y[k] as number) > 0.5);
    // Say it once (REP1): each measure a band, the products under it, so "Sales" or "Sold" is never said again for each
    // product; a product's name stands on three rows at most, one under each band.
    const qs = this.x.products ?? [], e = (q: (typeof qs)[number]) => ({ name: { t: 'typed' as const, s: q.name ?? '' }, many: unitOf(q).many, one: unitOf(q).one });
    const band = (k: string): Row => ({ kind: 'head', cells: [s(k), ...ys.map(() => [])] });
    const products: Row[] = qs.length ? [
      band('head.sold'), ...qs.map((q, i): Row => ({ cells: [s(unitOf(q).same ? 'product.sales' : 'sold', e(q)), ...ys.map((y) => fig(inr(Math.round(y.products?.[i]?.units ?? 0))))] })),
      band('head.price'), ...qs.map((q, i): Row => ({ cells: [s('price', e(q)), ...ys.map((y) => fig(inr(y.products?.[i]?.price ?? 0, 2).replace(/\.00$/, '')))] })),
      band('head.sales'), ...qs.map((q, i): Row => ({ cells: [s('product.sales', e(q)), ...ys.map((y) => fig(lk(y.products?.[i]?.sales ?? 0)))] })),
    ] : [];
    const b = 'picture.sales-breakeven', bp = this.piece(b) as Piece, t = (k: string) => this.say(b, k) ?? [];
    return [
      this.para('lede.sales'),
      {
        ...this.mark(p), kind: 'table', title: s('title'), note: s('note'), head: [s('head'), ...ys.map((y) => fig(y.fy))],
        rows: [
          // Sales typed as one figure have no capacity behind them: the row is left out, never a line of dashes (PR-34).
          ...(ys.some((y) => y.utilisationPct !== undefined) ? [{ cells: [s('use'), ...ys.map((y) => fig(y.utilisationPct !== undefined ? pct(y.utilisationPct) : '—'))] }] : []),
          ...products,
          line('sales', 'total'), line('variable'), line('fixed'), line('pbdit', 'total'),
          // O3: with loans already running, the term-loan interest in two, the new loan's and theirs.
          ...(any('tlInterestRunning') ? [line('tlInterestNew'), line('tlInterestRunning')] : [line('tlInterest')]),
          ...(any('wcInterest') ? [line('wcInterest')] : []), ...(any('guaranteeFee') ? [line('guaranteeFee')] : []),
          line('depreciation'), ...(any('preliminary') ? [line('preliminary')] : []), line('pbt', 'total'), line('tax'), line('pat', 'total'),
        ],
      },
      {
        ...this.mark(bp), kind: 'picture', name: 'sales-breakeven', title: t('title'), note: t('note'), head: [t('head'), ...ys.map((y) => fig(y.fy))],
        rows: [
          { cells: [t('sales'), ...ys.map((y) => fig(lk(y.sales)))] },
          { cells: [t('bepSales'), ...ys.map((y) => fig(y.bepSales !== undefined ? lk(y.bepSales) : '—'))] },
          { kind: 'mark', cells: [t('bepPct'), ...ys.map((y) => fig(y.bepPct !== undefined ? p1(y.bepPct) : '—'))] },
        ],
      },
      this.para('worth.reading'),
    ];
  }
  repay(): (Block | undefined)[] {
    const { r } = this, ys = this.covered, id = 'picture.cover-by-year', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    const cid = 'table.cash-for-loan', cp = this.piece(cid) as Piece, c = (k: string) => this.say(cid, k) ?? [];
    const other = ys.map((y) => y.available - y.pat - y.depreciation - y.preliminary - y.tlInterest);
    const interest = ys.map((y) => y.service - y.servicePrincipal), runs = ys.some((y) => y.tlInterestRunning > 0.5 || y.principalRunning > 0.5);
    const row = (k: string, vs: number[], kind?: Row['kind']): Row => ({ kind, cells: [c(k), ...vs.map((v) => fig(lk(v)))] });
    return [
      this.para('lede.repay'),
      { ...this.mark(p), kind: 'picture', name: 'cover-by-year', title: s('title'), note: s('note'), head: [s('head'), ...ys.map((y) => fig(y.fy)), s('over')], rows: [{ cells: [s('dscr'), ...ys.map((y) => fig(x2(y.dscr as number))), fig(x2(r.average as number))] },
        // D-POL-25: the average again without the last part year, over the years before it.
        ...(r.without ? [{ cells: [s('part'), ...ys.map((): Cell => []), fig(x2(r.without.average))] }] : [])] },
      this.para('reading.dscr'),
      {
        ...this.mark(cp), kind: 'table', title: c('title'), note: c('note'), head: [c('head'), ...ys.map((y) => fig(y.fy))],
        rows: [
          row('pat', ys.map((y) => y.pat)), row('depreciation', ys.map((y) => y.depreciation)),
          ...(ys.some((y) => y.preliminary > 0.5) ? [row('preliminary', ys.map((y) => y.preliminary))] : []),
          ...(runs ? [row('tlInterestNew', ys.map((y) => y.tlInterestNew)), row('tlInterestRunning', ys.map((y) => y.tlInterestRunning))] : [row('tlInterest', ys.map((y) => y.tlInterest))]), ...(other.some((v) => Math.abs(v) > 0.5) ? [row('other', other)] : []),
          row('available', ys.map((y) => y.available), 'total'),
          row('interest', interest), ...(runs ? [row('principalNew', ys.map((y) => y.principal)), row('principalRunning', ys.map((y) => y.principalRunning))] : [row('principal', ys.map((y) => y.servicePrincipal))]), row('service', ys.map((y) => y.service), 'total'),
        ],
      },
      this.ratiosTable(),
    ];
  }
  /** Chapter 8's table of every ratio a lender reads (RATIOS): a row a ratio under its group, each with what it means, its
   *  figure each year (a dash and the reason where its bottom is nil), the usual level where lenders set one and the
   *  verdict, all from engine/ratio-set.ts as the page shows them. */
  ratiosTable(): Block | undefined {
    const { r } = this, id = 'table.ratios', p = this.piece(id); if (!p) return undefined;
    const s = (k: string) => this.say(id, k) ?? [];
    const rows = ratioRows(r.years.map((y) => y.books), 'report', 'fresh'), fys = r.years.map((y) => y.fy), out: Row[] = [];
    for (const g of GROUPS) {
      const of = rows.filter((w) => w.group === g.id);
      if (!of.length) continue;
      out.push({ kind: 'head', cells: [[{ t: 'text', s: g.label }], ...fys.map((): Cell => [])] });
      for (const w of of) {
        // Each reason once, after the dash it explains ("– no interest this year").
        const why = [...new Set(w.years.filter((y) => y.value === undefined && y.none).map((y) => y.none as string))].map((n) => `${this.flat(s('none'))} ${n}`).join('; ');
        // How it reads stands under its name, the years beside it: on A4 six years fit one table, never split from their verdict.
        const reads: Span[] = [{ t: 'text', s: verdictWord(w.verdict) }, ...(w.level !== undefined ? [...s('sep'), ...s(w.at === 'most' ? 'most' : 'least'), { t: 'text', s: ' ' } as Span, { t: 'fig', s: ratioFigure(w, w.level) } as Span] : [])];
        out.push({
          cells: [
            [{ t: 'text', s: w.label }, { t: 'br' }, ...reads, { t: 'br' }, { t: 'text', s: w.what }, ...(why ? [{ t: 'br' } as Span, { t: 'text', s: why } as Span] : [])],
            ...w.years.map((y): Cell => (y.value === undefined ? s('none') : [...(y.below ? [...s(w.at === 'most' ? 'above' : 'below'), { t: 'text', s: ' ' } as Span] : []), { t: 'fig', s: ratioFigure(w, y.value) }])),
          ],
        });
      }
    }
    return { ...this.mark(p), kind: 'table', name: 'ratios', title: s('title'), note: s('note'), head: [s('head.what'), ...fys.map((f) => fig(f))], rows: out };
  }
  /** A cell under one that says the same: a ditto on the paper, the words again on the website. */
  under(s: string, above?: string): Cell { return this.web ? typedCell(s) : dittoCell(s, above); }
  casesChapter(): (Block | undefined)[] {
    const id = 'picture.three-cases', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    const tid = 'table.cases', tp = this.piece(tid) as Piece, t = (k: string) => this.say(tid, k) ?? [];
    const fys = [...new Set(this.cases.flatMap((k) => k.r.years.filter((y) => y.dscr !== undefined).map((y) => y.fy)))].sort();
    const label = (k: CaseRun): Cell => [{ t: 'text', s: k.c.label }];
    const what = (k: CaseRun): Cell => {
      if (k.c.id === 'base') return [...label(k), { t: 'br' }, ...t('base.why')];
      // A better case is the plan with more room: it has no cause to name (TIERS, the Professional report).
      if (k.c.better) return [...label(k), { t: 'br' }, ...this.caseSays(k.c)];
      const cause = this.story.cases[k.c.id];
      if (!cause?.trim()) this.need(`${tid}: the cause of the case "${k.c.label}"`);
      return [...label(k), { t: 'br' }, ...(cause?.trim() ? [typed(cause.trim()), { t: 'text', s: ': ' } as Span] : []), ...this.caseSays(k.c)];
    };
    const cash = (k: CaseRun): Cell => (k.r.cashShort ? [...fig(lk(k.r.cashShort.need)), { t: 'text', s: ` ${this.flat(t('short'))} ` }, ...fig(k.r.cashShort.first)] : fig(lk(k.minCash)));
    const does = (k: CaseRun): Cell => (k.c.id === 'base' ? t('base.do') : k.c.better ? [] : this.story.respond[k.c.id as 'down' | 'severe'] !== undefined ? typedCell(noDot(this.story.respond[k.c.id as 'down' | 'severe'])) : []);
    return [
      this.para('lede.cases'),
      {
        ...this.mark(p), kind: 'picture', name: 'three-cases', title: s('title'), note: s('note'), head: [s('head'), ...fys.map((f) => fig(f))],
        rows: this.cases.map((k) => ({ cells: [label(k), ...fys.map((f) => { const y = k.r.years.find((v) => v.fy === f); return y?.dscr !== undefined ? fig(x2(y.dscr)) : []; })] })),
      },
      {
        ...this.mark(tp), kind: 'table', note: t('note'), head: [t('head.case'), t('head.low'), t('head.avg'), t('head.cash'), t('head.do')],
        rows: this.cases.map((k) => ({ cells: [what(k), k.r.lowest ? [...fig(x2(k.r.lowest.dscr)), { t: 'br' }, ...fig(k.r.lowest.fy)] : [], [...fig(x2(k.r.average as number)), ...(k.r.without ? [{ t: 'br' } as Span, ...(this.say(tid, 'without', { avg: { t: 'fig', s: x2(k.r.without.average) }, fy: { t: 'fig', s: k.r.without.fy } }) ?? [])] : [])], cash(k), does(k)] })),
      },
    ];
  }
  risks(): (Block | undefined)[] {
    const id = 'table.risks', p = this.piece(id) as Piece, s = (k: string) => this.say(id, k) ?? [];
    if (!this.story.risks.length) { this.need(`${id}: {risk.1}`); return []; }
    return [
      this.para('lede.risks'),
      { ...this.mark(p), kind: 'table', head: [s('head.risk'), s('head.sign'), s('head.do')], rows: this.story.risks.map((k) => ({ cells: [[typed(k.risk), { t: 'br' }, ...s('hits'), { t: 'text', s: ' ' }, typed(lc1(k.hits))], typedCell(k.sign), typedCell(k.does)] })) },
      this.packRiskList(),
    ];
  }
  /** What a unit of this kind usually needs before it sells, from the pack, each from the rule named in its source. */
  packPapers(): Block | undefined {
    const id = 'table.trade-papers', p = this.piece(id), pack = this.trade.pack;
    if (!p || !pack || !pack.papers.length) return undefined;
    const s = (k: string) => this.say(id, k) ?? [], t = (v: string): Cell => [{ t: 'text', s: v }];
    for (const x of pack.papers) if (digitIn(x.what) || digitIn(x.why)) throw new Error(`report-compose: the trade pack ${pack.id}'s document "${x.what}" has a figure in its words.`);
    return { ...this.mark(p), kind: 'table', title: s('title'), note: s('note'), head: [s('head.what'), s('head.why')], rows: pack.papers.map((x) => ({ cells: [t(x.what), t(x.why)] })) };
  }
  /** The trade's usual risks the borrower has not named, with their first sign. */
  packRiskList(): Block | undefined {
    const id = 'pack.risks', p = this.piece(id), rs = this.packRisks(this.trade.pack);
    if (!p || !rs.length) return undefined;
    for (const k of rs) if (digitIn(k.risk) || digitIn(k.sign)) throw new Error(`report-compose: the trade pack's risk "${k.risk}" has a figure in its words.`);
    return { ...this.mark(p), kind: 'list', title: this.say(id, 'title'), items: rs.map((k) => ({ spans: [{ t: 'text', s: `${k.risk}. ` }, ...(this.say(id, 'sign') ?? []), { t: 'text', s: ` ${lc1(k.sign)}.` }] })) };
  }
  assumptions(): (Block | undefined)[] {
    const { x, ys } = this, id = 'table.assumptions', p = this.piece(id) as Piece, s = (k: string, e?: Extra) => this.say(id, k, e);
    const products = x.products ?? [];
    const each = (k: (q: NonNullable<ReportInput['products']>[number]) => string, e: (q: NonNullable<ReportInput['products']>[number]) => Extra): Cell => products.flatMap((q, i) => [...(i ? [{ t: 'text', s: '; ' } as Span] : []), ...(s(k(q), e(q)) ?? [])]);
    const use: Cell = [];
    ys.forEach((y, i) => {
      const u = y.utilisationPct, last = i === ys.length - 1 || ys.slice(i + 1).every((v) => v.utilisationPct === u);
      if (u === undefined || (i > 0 && ys[i - 1].utilisationPct === u)) return;
      if (use.length) use.push({ t: 'text', s: ', ' });
      use.push({ t: 'fig', s: pct(u) }, { t: 'text', s: ` ${this.flat(s(last && i > 0 ? 'use.from' : 'use.in') ?? [])} ` }, { t: 'fig', s: y.fy });
    });
    const row = (k: string, value: Cell | undefined, backs = `${k}.backs`): Row | undefined => {
      // A row with nothing to say is left out, never printed with a blank value (PR-34).
      const b = s(backs); if (!value?.length || !b) return undefined;
      return { cells: [s(k) ?? [], value, b] };
    };
    // Rahul, 29-11-2026: the stated assumptions are listed once, whole with their reasons, in Annex A, continued; this
    // table keeps the owners' own figures and papers, and an assumed part points there.
    const rows = [
      row('start', [this.slots.start as Span]),
      row('capacity', each((q) => (unitOf(q).same ? 'capacity.value.same' : 'capacity.value'), (q) => ({ units: { t: 'fig', s: inr(q.unitsMonth ?? 0) }, many: unitOf(q).many, product: { t: 'typed', s: lc1(q.name ?? '') } }))),
      row('use', use),
      row('prices', each((q) => (unitOf(q).same ? 'prices.value.same' : 'prices.value'), (q) => ({ price: { t: 'fig', s: `₹${inr(q.price ?? 0, Number.isInteger(q.price) ? 0 : 2)}` }, one: unitOf(q).one, product: { t: 'typed', s: lc1(q.name ?? '') } }))),
      ...(x.salesBy === 'typed' ? [row('sales', s('sales.value'))] : []),
      row('variable', s('variable.value')), row('fixed', s('fixed.value')), ...(this.conds.staff ? [row('staff', s('staff.value'))] : []), row('days', s('days.value')),
      row('rate', s('rate.value')),
      // §4.4: every fixed-asset head the cost holds, each with its amount, never the building and machines alone.
      row('assets', ASSET_HEADS.filter((h) => (x.cost[h.id] ?? 0) > 0).flatMap((h, i): Span[] => [...(i ? [{ t: 'text', s: '; ' } as Span] : []),
        ...(s('assets.each', { 'asset.label': { t: 'text', s: h.label }, 'asset.amount': { t: 'fig', s: lakh(x.cost[h.id] ?? 0) } }) ?? [])])),
      // §4.4: the cases under one label, said once: each row after the first holds its case alone.
      ...this.cases.filter((k) => k.c.id !== 'base' && this.nums.has('cases')).map((k, i) => { const r = row('cases', s('cases.value', { 'case.label': { t: 'text', s: k.c.label }, 'case.says': this.caseSays(k.c) })); return r && i ? { cells: [[], r.cells[1], []] } : r; }),
    ].filter((v): v is Row => !!v);
    return [this.para('lede.assume'), { ...this.mark(p), kind: 'table', head: [s('head.what') ?? [], s('head.value') ?? [], s('head.backs') ?? []], rows }];
  }
  /** The documents to submit (PR-32): one table, a group under each head, each row the case's own: its facts choose it and its purpose quotes them. */
  documents(): (Block | undefined)[] {
    const { x, shown } = this, t = this.piece('table.docs'); if (!t) return [];
    const cap = x.scheme?.id === 'pmegp' && x.scheme.activity ? DOCUMENTS.limits.pmegpClassEight[x.scheme.activity] : undefined;
    const money: Record<string, number | undefined> = { ...x.cost, promoter: shown.finance.promoter, unsecured: shown.finance.unsecured, subsidy: shown.finance.subsidy, collateral: x.collateral, ...x.securities, quotes: this.quotes?.total, rent: x.costHeads?.fixed?.rent };
    const rows = ['docs.kyc', 'docs.cost', 'docs.security', 'docs.record', 'docs.scheme'].flatMap((id): Row[] => {
      const p = PIECES.get(id) as Piece, own = (p.data as { rows: DocumentRow[] }).rows.filter((d) => this.all(d.when));
      if (!own.length || !this.piece(id)) return [];
      return [{ kind: 'head', cells: [this.say(id, 'title') ?? [], []] }, ...own.flatMap((d): Row[] => {
        const sum = (d.amount ?? []).reduce((n, k) => n + (money[k] ?? 0), 0);
        const extra: Extra = { ...(cap ? { limit: { t: 'fig', s: lakh(cap).replace('.00', '') } } : {}), ...(d.amount ? { amount: { t: 'fig', s: lakh(sum) } } : {}), ...Object.fromEntries(Object.entries(d.n ?? {}).map(([k, v]) => [k, { t: 'fig', s: v } as Slot])) };
        if (d.id === 'other' && this.filing.other) extra.paper = { t: 'text', s: this.filing.other.paper };
        const what = this.say(id, `${d.id}.what`, extra), why = this.say(id, `${d.id}.why`, extra);
        return what ? [{ cells: [what, why ?? []] }] : [];
      })];
    });
    return [this.para('lede.docs'), { ...this.mark(t), kind: 'table', head: [this.say('table.docs', 'head.what') ?? [], this.say('table.docs', 'head.why') ?? []], rows }];
  }
  close(): (Block | undefined)[] {
    const o = 'table.open', op = this.piece(o) as Piece, t = (k: string) => this.say(o, k) ?? [];
    const pp = 'table.papers', pa = this.piece(pp) as Piece, q = (k: string) => this.say(pp, k) ?? [];
    const dl = 'declaration', dp = this.piece(dl) as Piece, d = (k: string) => this.say(dl, k) ?? [];
    return [
      this.para('close'),
      { ...this.mark(op), kind: 'table', title: t('title'), head: [t('head.what'), t('head.who'), t('head.by')], rows: this.story.open.map(([a, b, c], i, all) => ({ cells: [typedCell(a), this.under(b, all[i - 1]?.[1]), typedCell(c)] })) },
      { ...this.mark(pa), kind: 'table', title: q('title'), head: [q('head.what'), q('head.date')], rows: this.story.papers.map((k) => ({ cells: [typedCell(k.what), typedCell(k.date)] })) },
      this.para('is-and-is-not', 'is', { head: 'is.title' }),
      { ...this.mark(dp), kind: 'para', head: d('title'), spans: d('text') },
      { ...this.mark(dp), kind: 'facts', rows: [[d('place'), []]] },
    ];
  }
  annexA(): (Block | undefined)[] {
    const { r, ys } = this, out: (Block | undefined)[] = [this.para('lede.annexA')];
    const statement = (pid: string, part: string, note?: Span[]): Block | undefined => {
      const p = this.piece(pid) as Piece, no = (p.data as Record<string, string>)[part], st = this.statements[part as StatementId];
      if (!st) { this.need(`${pid}: the statement ${no}`); return undefined; }
      return {
        ...this.mark(p), kind: 'table', no, title: this.say(pid, part), ...(note ? { note } : {}), head: [[{ t: 'text', s: st.first }], ...st.columns.map((c) => fig(c))],
        rows: st.rows.map((w) => ({ kind: w.kind === 'head' || w.kind === 'total' ? w.kind : undefined, cells: [labelCell(w.label), ...w.values.map((v) => fig(v))] })),
      };
    };
    out.push(statement('statement.pl-bs', 'pl', this.say('statement.pl-bs', 'pl.note')), statement('statement.pl-bs', 'bs'), statement('statement.cf-dscr', 'cf'), statement('statement.cf-dscr', 'dscr'));
    out.push(...this.ratiosWorked());
    out.push(this.conds.wc ? statement('statement.wc-worth-repay', 'wc') : undefined);
    const wid = 'statement.wc-worth-repay', wp = this.piece(wid) as Piece, w = (k: string) => this.say(wid, k) ?? [], nos = wp.data as Record<string, string>;
    if (!('why' in this.worth)) {
      const v = this.worth.project;
      out.push({
        ...this.mark(wp), kind: 'table', no: nos.worth, title: w('worth'), head: [w('worth.what'), w('worth.amount')],
        // The years' cash under one subheading, each row its year alone: the label is said once, not once a year (PR-36).
        rows: [...v.flows.flatMap((f, i, all): Row[] => {
          const cells: Cell[] = [[{ t: 'text', s: f.label }], fig(rupees(f.amount))], yearly = i > 0 && i < all.length - 1;
          return yearly ? [...(i === 1 ? [{ kind: 'head' as const, cells: [w('worth.annual'), []] }] : []), { cells: [fig(f.fy as string), cells[1]] }] : [{ cells }];
        }), ...(v.irrPct !== undefined ? [{ kind: 'total', cells: [w('worth.irr'), fig(p1(v.irrPct))] } as Row] : [])],
      });
    }
    out.push({
      ...this.mark(wp), kind: 'table', no: nos.schedule, title: w('schedule'), head: [w('fy'), w('interest'), w('principal'), w('closing')],
      rows: this.shown.plan.schedule.map((d) => ({ cells: [fig(d.fy), fig(rupees(d.interest)), fig(rupees(d.principal)), fig(rupees(d.closing))] })),
    });
    void ys;
    return out;
  }
  /** A.5: each ratio as a sum on paper, every line a statement's own line in rupees. The lines must add up to the
   *  ratio's own two sides (engine/report.ts, ratioParts), and the ratio printed is the engine's, or nothing prints. */
  ratiosWorked(): Block[] {
    const id = 'statement.ratios-worked', p = this.piece(id); if (!p) return [];
    const s = (k: string) => this.say(id, k) ?? [], ys = this.ys;
    // A line written "-name" is taken away ("Less preliminary expenses not yet written off", the tangible net worth).
    type Line = keyof ReportYear | `-${keyof ReportYear & string}`;
    const d = p.data as { no: string; work: { id: RatioPart; from: string; level?: RatioId; pct?: boolean; top: Line[]; bottom: Line[] }[] };
    const blocks: Block[] = [{ ...this.mark(p), kind: 'para', title: s('title'), spans: s('lede') }];
    const lineOf = (y: ReportYear, l: Line) => (String(l).startsWith('-') ? -(y[String(l).slice(1) as keyof ReportYear] as number) : (y[l as keyof ReportYear] as number));
    for (const w of d.work) {
      const side = (lines: Line[], k: 'top' | 'bottom') => {
        for (const y of ys) {
          const sum = lines.reduce((t, l) => t + lineOf(y, l), 0), want = y.ratioParts[w.id][k];
          if (Math.abs(sum - want) > slack(want, 0.01)) throw new Error(`report-compose: A.5 ${w.id} ${y.fy}: the ${k} lines add to ${sum}, the ratio's ${k} is ${want}.`);
        }
        // Each line as the statements print it (the cast), the total the sum of the lines printed (CAST2).
        const shownYs = ys.map((y) => this.shown.years.find((v) => v.fy === y.fy) ?? y), printed = (y: ReportYear, l: Line) => Math.round(lineOf(y, l));
        const rows: Row[] = lines.map((l) => ({ cells: [s(l as string), ...shownYs.map((y) => fig(rupees(printed(y, l))))] }));
        if (lines.length > 1) rows.push({ kind: 'total', cells: [s(`${w.id}.${k}`), ...shownYs.map((y) => fig(rupees(lines.reduce((t, l) => t + printed(y, l), 0))))] });
        return rows;
      };
      const value = (y: ReportYear) => (w.id === 'dscr' ? y.dscr : (y[w.id] as number | undefined));
      for (const y of ys) {
        const v = value(y), { top, bottom } = y.ratioParts[w.id];
        if (v !== undefined && Math.abs(v - (top / bottom) * (w.pct ? 100 : 1)) > 1e-6 * Math.max(1, Math.abs(v))) throw new Error(`report-compose: A.5 ${w.id} ${y.fy}: ${v} is not its numerator divided by its denominator.`);
      }
      const head = w.level ? checkHead(w.level, 'fresh') : undefined;
      blocks.push({
        ...this.mark(p), kind: 'table', name: w.id, no: d.no, title: s(w.id), note: [...s(`${w.id}.what`), { t: 'br' }, ...s('from'), { t: 'text', s: ' ' }, ...s(w.from), ...(head ? [{ t: 'br' } as Span, ...s(head.at === 'least' ? 'usual.least' : 'usual.most'), { t: 'text', s: ' ' } as Span, ...fig(x2(head.level))] : [])],
        head: [[], ...ys.map((y) => fig(y.fy))],
        rows: [
          ...side(w.top, 'top'),
          { kind: 'head', cells: [s('divided'), ...ys.map(() => [])] },
          ...side(w.bottom, 'bottom'),
          { kind: 'mark', cells: [s(w.id), ...ys.map((y) => { const v = value(y); return v === undefined ? (PIECES.get(id)?.parts[`${w.id}.none`] ? s(`${w.id}.none`) : s('not')) : fig(w.pct ? `${v.toFixed(2)}%` : x2(v)); })] },
        ],
      });
    }
    return blocks;
  }
  annexB(): (Block | undefined)[] {
    const id = 'table.machines', p = this.piece(id), s = (k: string) => this.say(id, k) ?? [];
    const ph = 'photos', pp = this.piece(ph), q = (k: string) => this.say(ph, k) ?? [];
    return [
      p && { ...this.mark(p), kind: 'table', head: [s('head.what'), s('head.does'), s('head.priced')], rows: this.story.machines.map(([a, b, c], i, all) => ({ cells: [typedCell(a), typedCell(b), this.under(c, all[i - 1]?.[2])] })) },
      pp && { ...this.mark(pp), kind: 'list', title: q('title'), items: (this.story.photos.length ? this.story.photos : ['']).map((c) => ({ spans: [...(c ? [typed(c), { t: 'br' } as Span] : []), ...q('none')] })) },
    ];
  }
}

const BORROWER_PIECE = (id: string) => (BORROWER as unknown as Library).pieces.find((p) => p.id === id) as Piece;
const typed = (s: string): Span => ({ t: 'typed', s });
const typedCell = (s: string): Cell => (s.trim() ? [typed(s.trim())] : []);
/** A cell the same as the one above it is the ditto mark, as a ledger writes it (REP1: "Farida Shaikh" on every row of what is open). */
const dittoCell = (s: string, above?: string): Cell => (above !== undefined && s.trim() && s.trim().toLowerCase() === above.trim().toLowerCase() ? [{ t: 'text', s: '″' }] : typedCell(s));
const fig = (s: string): Cell => [{ t: 'fig', s }];
/** The fixed-asset heads of the cost, in its order: all but the expenses before sales start, which are no asset. */
const ASSET_HEADS = REPORT_DATA.heads.filter((h) => h.id !== 'preliminary') as { id: keyof ReportInput['cost']; label: string }[];
/** A statement's row label as the page shows it, a rule's share in it ("75% of current assets") a figure, as its values are. */
const labelCell = (label: string): Cell => merge(label.split(/(\d[\d,.]*%?)/).filter(Boolean).map((s): Span => (/^\d/.test(s) ? { t: 'fig', s } : { t: 'text', s })));
function merge(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const p of spans) {
    const last = out[out.length - 1];
    if (p.t === 'text' && last?.t === 'text') out[out.length - 1] = { t: 'text', s: last.s + p.s };
    else if (p.t !== 'text' || p.s) out.push(p);
  }
  return out;
}

function prepare(c: ComposeInput): Composer | Needs | Blocked {
  const r = projectReport(c.input);
  if ('needs' in r || 'blocked' in r) return r;
  if (!r.lowest || r.average === undefined || !r.years.length) return { needs: ['A year the loan is repaid in: the report reads the cover year by year'] };
  if (!c.input.loan.disbursed) return { needs: ['The month the loan is first drawn'] };
  const tier = LEVEL_BY.get(c.level ?? DEFAULT_LEVEL);
  if (!tier) throw new Error(`report-compose: no level "${c.level}".`);
  const cases: CaseRun[] = [];
  for (const k of c.trade.rules.cases.filter((k) => !k.levels || k.levels.includes(tier.id))) {
    const kr = k.id === 'base' ? r : projectReport(worse(c.input, k));
    if ('needs' in kr || 'blocked' in kr) return 'blocked' in kr ? kr : { needs: kr.needs.map((n) => `${k.label}: ${n}`) };
    cases.push({ c: k, r: kr, minCash: Math.min(...kr.years.map((y) => y.cash)) });
  }
  const months = tier.add?.some((a) => a.id === 'monthly') ? firstYearMonthly(c.input, r) : undefined;
  return new Composer(c.input, r, c.story, c.trade, worthOf(r, c.input), cases, c.statements, tier, months, undefined, c.filing, ownPrinted(c.own));
}

/** The report, put together: the figures from the engine, the story as the borrower gave it, the words from the library. */
export function composeReport(c: ComposeInput): Composed | Needs | Blocked {
  const m = prepare(c);
  if (!(m instanceof Composer)) return m;
  m.web = !!c.web;
  const first = m.chapterDefs().map((d) => m.chapter(d));
  // REV46 (UX-46.4): a chapter with nothing to say from the answers is not printed, and the rest are numbered without a gap:
  // put together again without it, so every "Chapter 6" in the words names the chapter as printed. Its needs still stand.
  const empty = first.filter((ch) => !ch.blocks.length && !/^[A-Z]$/.test(ch.no) && !c.keep?.includes(ch.id)).map((ch) => ch.id);
  const k = empty.length ? new Composer(m.x, m.r, m.story, m.trade, m.worth, m.cases, m.statements, m.tier, m.months, new Set(empty), m.filing, m.own) : m;
  k.web = m.web;
  const cover = k.cover(), summary = k.summary().filter((b) => !hollow(b)), chapters = k === m ? first : k.chapterDefs().map((d) => k.chapter(d));
  if (k !== m) for (const n of m.needs) if (!k.needs.includes(n)) k.needs.push(n);
  return { cover, summary, chapters: withEdits(chapters, c.edits), reading: k.conds['reading.comfortable'] ? 'comfortable' : k.conds['reading.tight'] ? 'tight' : 'short', used: [...k.used].sort(), missing: k.needs };
}

/** Which of the words' conditions hold for these facts: for the tests, and for the marked copy. */
export function conditionsOf(c: ComposeInput): Record<string, boolean> | Needs | Blocked {
  const m = prepare(c);
  return m instanceof Composer ? { ...m.conds } : m;
}

/** The words of a composed report, as one string: for the checks (no factory word, no unfilled slot). */
export function plainText(c: Composed): string {
  const spans = (s?: Span[]) => (s ?? []).map((p) => (p.t === 'br' ? '\n' : p.s)).join('');
  const block = (b: Block): string[] => {
    switch (b.kind) {
      case 'para': return [spans(b.kick), spans(b.title), spans(b.head), spans(b.spans)];
      case 'list': return [spans(b.title), ...b.items.map((i) => spans(i.spans))];
      case 'facts': return [spans(b.title), ...b.rows.flatMap(([a, v]) => [spans(a), spans(v)])];
      default: return [spans(b.title), spans(b.note), ...b.head.map(spans), ...b.rows.flatMap((w) => w.cells.map(spans)), ...(b.axis ?? []).map(spans)];
    }
  };
  return [...c.cover, ...c.summary, ...c.chapters.flatMap((h) => [{ rule: '', piece: '', kind: 'para', spans: h.title } as Block, ...h.blocks])].flatMap(block).filter(Boolean).join('\n');
}
