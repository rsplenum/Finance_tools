/**
 * The shortcomings report (FIND1, D-TECH-133): the proving ground's study (the businesses through every tool) and the
 * journeys (a robot through every page) read as one ranked list, under three heads:
 *
 *   collection    what we ask: a real business turned away, asked for what it cannot give, or answered on a fact
 *                 past any end without a word; a page that refuses an answer and says nothing;
 *   processing    what we work out: a tool that stops, goes below nil where nothing can, contradicts itself, jumps,
 *                 withholds because its two routes disagree, or raises an appraiser's question on its figures;
 *   presentation  what we show: a sentence a person cannot read, a printed figure that is not what was typed or does
 *                 not add up, and every page rule the journeys hold the screen to.
 *
 * Each finding carries a case to repeat it: a made-up business (`engine/prove/world.ts`) for the engine, a seeded
 * journey for a page. A refusal of a business no one could run (no sensible case) is the tool doing its job and is
 * only counted. Every number here is a count; this file never works out a figure a user sees. Pure: no DOM.
 */
import type { Finding, Study } from './study';
import type { Open } from './report';
import { caseWords } from './report';
import type { World } from './world';
import { round2 } from '../util';

export type Head = 'collection' | 'processing' | 'presentation';
export const HEADS: Head[] = ['collection', 'processing', 'presentation'];

/** One finding of `npm run journeys` (scripts/journeys.mjs), as its journeys.json holds it. */
export interface PageFinding { rule: string; tool: string; way: string; at?: string; note: string; met: number; widths: number[]; again: string; step: number; trail: string[]; shot: string }
export interface Journeys { journeys: number; screens: number; findings: PageFinding[] }

export interface Shortcoming {
  /** Stable across runs: the same fault keeps its id while its words stay the same. */
  id: string; head: Head; tool: string; what: string;
  /** How bad one instance is, 1 to 10 (`SEVERITY`), and the rank's score: severity × (1 + log10(1 + times seen)). */
  severity: number; score: number; met: number;
  /** Out of how many: businesses (or those that got the costly readings), or screens. */
  of: number; from: 'engine' | 'page';
  /** The case in words, and the command that repeats it. */
  case: string; again: string;
  /** Where it stands: the row in docs/TODO.md that will mend it, or a judgement that it is right; empty when new. */
  row?: string; why?: string;
  world?: World; detail?: string;
}

/** How bad one instance is, by what it does to the reader. Stated in the report, so the order can be argued with. */
export const SEVERITY = {
  breaks: 10, disagrees: 9, pageError: 9, withholds: 8, unreadable: 7, jumps: 7, silent: 6, asks: 5, turnedAway: 4,
  page: { words: 7, early: 6, turn: 6, wide: 6, silent: 6, switch: 5, map: 4, home: 4, title: 3 } as Record<string, number>,
};

/** A short, stable id from the words: the same fault, the same id. FNV-1a, four hex digits. */
export function idOf(key: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return `F${(h & 0xffff).toString(16).padStart(4, '0')}`;
}

/** The examiner's questions that read what is printed (as typed, the sliders, who made it, a table's casting): shown. */
const SHOWN_QUESTIONS = new Set([4, 7, 8, 13]);
/** Asked of the borrower or left unsaid: collection. */
const ASKED_QUESTIONS = new Set([14]);
const UNREADABLE = /₹-|an unclear reason|not a number|NaN/;
const WITHHOLDS = /withholds: The two ways of working this out do not agree/;

/** Where an engine finding belongs and how bad it is; undefined when it is the tool doing its job. */
export function headOf(f: Pick<Finding, 'kind' | 'check' | 'sensible'>): { head: Head; severity: number } | undefined {
  switch (f.kind) {
    case 'breaks': return UNREADABLE.test(f.check) ? { head: 'presentation', severity: SEVERITY.unreadable } : { head: 'processing', severity: SEVERITY.breaks };
    case 'disagrees': return { head: 'processing', severity: SEVERITY.disagrees };
    case 'jumps': return { head: 'processing', severity: SEVERITY.jumps };
    case 'silent': return { head: 'collection', severity: SEVERITY.silent };
    case 'asks': {
      const n = Number(/^(\d+)\./.exec(f.check)?.[1]);
      return { head: SHOWN_QUESTIONS.has(n) ? 'presentation' : ASKED_QUESTIONS.has(n) ? 'collection' : 'processing', severity: SEVERITY.asks };
    }
    case 'refuses':
      if (WITHHOLDS.test(f.check)) return { head: 'processing', severity: SEVERITY.withholds };
      return f.sensible > 0 ? { head: 'collection', severity: SEVERITY.turnedAway } : undefined;
    default: return undefined;
  }
}

/** A page rule's head: a Next that refuses in silence is a question badly asked; the rest is what the screen shows. */
export function pageHeadOf(p: Pick<PageFinding, 'rule' | 'at'>): { head: Head; severity: number } {
  if (p.rule === 'silent') return { head: 'collection', severity: SEVERITY.page.silent };
  if (p.rule === 'error') return { head: p.at === 'ask' ? 'collection' : 'presentation', severity: SEVERITY.pageError };
  return { head: 'presentation', severity: SEVERITY.page[p.rule] ?? 4 };
}

const scoreOf = (severity: number, met: number) => round2(severity * (1 + Math.log10(1 + met)));
const matches = (o: Open, kind: string, tool: string, check: string) => o.kind === kind && o.tool === tool && (o.check === check || (o.check.endsWith('…') && check.startsWith(o.check.slice(0, -1))));

export interface FindInput { study?: Study; journeys?: Journeys; open: Open[] }
export interface Found { list: Shortcoming[]; judged: Shortcoming[]; quietRefusals: number; quietTimes: number; worlds: number; deep: number; journeys: number; screens: number }

/** The one ranked list: every finding that is a shortcoming, highest score first; and those judged right, apart. */
export function find(x: FindInput): Found {
  const all: Shortcoming[] = [];
  let quietRefusals = 0, quietTimes = 0;
  const s = x.study;
  for (const f of s?.findings ?? []) {
    const h = headOf(f);
    if (!h) { if (f.kind === 'refuses') { quietRefusals++; quietTimes += f.count; } continue; }
    const turnedAway = f.kind === 'refuses' && h.head === 'collection';
    const met = turnedAway ? f.sensible : f.count, world = turnedAway && f.fair ? f.fair : f.least;
    const o = x.open.find((g) => matches(g, f.kind, f.tool, f.check));
    all.push({ id: idOf(`${f.kind}|${f.tool}|${f.check}`), head: h.head, tool: f.tool, what: f.check, severity: h.severity, score: scoreOf(h.severity, met), met,
      of: f.deep ? (s?.deep ?? 0) : (s?.worlds ?? 0), from: 'engine', case: caseWords(world), again: '', row: o?.row, why: o?.why, world, detail: f.what });
  }
  for (const p of x.journeys?.findings ?? []) {
    const h = pageHeadOf(p), check = `${p.way} ${p.at ?? '?'}: ${p.note}`;
    const o = x.open.find((g) => matches(g, `page:${p.rule}`, p.tool, check));
    all.push({ id: idOf(`page|${p.rule}|${p.tool}|${check}`), head: h.head, tool: p.tool, what: `${p.rule}: ${p.note} (${p.way === 'pro' ? 'Professional' : 'Simple'}, ${p.at ?? 'a screen'}, at ${p.widths.join(' and ')} px)`,
      severity: h.severity, score: scoreOf(h.severity, p.met), met: p.met, of: x.journeys?.screens ?? 0, from: 'page',
      case: `After ${p.step} steps: ${p.trail.join(' → ')}`, again: p.again, row: o?.row, why: o?.why, detail: p.shot });
  }
  for (const f of all) if (f.from === 'engine') f.again = `npm run find -- again ${f.id}`;
  const rank = (a: Shortcoming, b: Shortcoming) => b.score - a.score || b.met - a.met || a.id.localeCompare(b.id);
  return {
    list: all.filter((f) => f.row !== 'right').sort(rank), judged: all.filter((f) => f.row === 'right').sort(rank), quietRefusals, quietTimes,
    worlds: s?.worlds ?? 0, deep: s?.deep ?? 0, journeys: x.journeys?.journeys ?? 0, screens: x.journeys?.screens ?? 0,
  };
}

const n = (v: number) => v.toLocaleString('en-IN');
const cell = (t: string) => t.replace(/\|/g, '/').replace(/\n/g, ' ');
const TITLE: Record<Head, [string, string]> = {
  collection: ['What we ask (collection)', 'A real business turned away or asked for what it cannot give (a sensible case: no fact past an end), a fact past any end taken without a word, a page that refuses an answer in silence. The cure is usually a question asked differently, a choice offered, or a line on the answer.'],
  processing: ['What we work out (processing)', 'A tool that stops, is too slow, goes below nil where nothing can, contradicts itself or another tool, jumps out of proportion, withholds because its two routes disagree, or raises an appraiser\'s question on its own figures. The cure is in `engine/`, with an outside worked case (CLAUDE.md 15).'],
  presentation: ['What we show (presentation)', 'A sentence a person cannot read, a printed figure that is not what was typed or misses its total, and every rule the journeys hold a screen to (`scripts/journeys.mjs`). The cure is on the page or the paper.'],
};

/** The list in plain words, ranked, each with its case and the command that repeats it. */
export function findReport(f: Found, date: string, sources: { engine: string; pages: string }): string {
  const out: string[] = [];
  const where = (s: Shortcoming) => (s.row ? `Row ${s.row}${s.why ? `: ${cell(s.why)}` : ''}` : '**New**');
  out.push('# The shortcomings report', '',
    `Written by \`npm run find\` on ${date.split('-').reverse().join('-')} (FIND1, D-TECH-133). Never edit by hand: run it again. Each finding's id stays the same from run to run while its words do; \`npm run find -- again <id>\` repeats an engine finding on its case, and a page finding's own command walks its journey again.`, '',
    `**Read from:** ${sources.engine}; ${sources.pages}. Every business is made up by a seeded generator and every journey is a robot's; none is a real one. This list never says a figure is right: only worked cases from outside the model do that (CLAUDE.md 15).`, '',
    '**How it is ranked:** each finding\'s score is how bad one instance is (1 to 10: a tool that stops 10, two readings that disagree 9, a script error on a page 9, figures withheld because the two routes disagree 8, a sentence no one can read 7, a jump 7, a fact past any end answered in silence 6, an appraiser\'s question 5, a real business turned away 4; page rules 3 to 7) times one plus the tenth-power of how often it was seen (the log, so a fault seen a thousand times outranks one seen once, but never a worse one by count alone). A refusal counts only its sensible businesses.', '',
    '| Head | Findings | New | Times seen |', '|---|---|---|---|');
  for (const h of HEADS) { const l = f.list.filter((s) => s.head === h); out.push(`| ${TITLE[h][0]} | ${n(l.length)} | ${n(l.filter((s) => !s.row).length)} | ${n(l.reduce((t, s) => t + s.met, 0))} |`); }
  out.push('', '## The ten to mend first', '', '| # | Id | Head | Tool | What | Seen | Where it stands |', '|---|---|---|---|---|---|---|');
  f.list.slice(0, 10).forEach((s, i) => out.push(`| ${i + 1} | ${s.id} | ${s.head} | ${s.tool} | ${cell(s.what).slice(0, 160)} | ${n(s.met)} | ${where(s)} |`));
  out.push('');
  for (const h of HEADS) {
    const l = f.list.filter((s) => s.head === h);
    out.push(`## ${TITLE[h][0]}`, '', TITLE[h][1], '');
    if (!l.length) { out.push('Nothing, in this run.', ''); continue; }
    out.push('| Id | Score | Tool | What | Seen | Its case | Again | Where it stands |', '|---|---|---|---|---|---|---|---|');
    for (const s of l) out.push(`| ${s.id} | ${s.score} | ${s.tool} | ${cell(s.what)}${s.detail && s.from === 'engine' ? `: ${cell(s.detail).slice(0, 200)}` : ''} | ${n(s.met)} of ${n(s.of)} ${s.from === 'engine' ? 'businesses' : 'screens'} | ${cell(s.case).slice(0, 300)} | \`${s.again}\` | ${where(s)} |`);
    out.push('');
  }
  out.push('## Seen and judged right', '', 'Findings a person has read and judged the tool right to give (`tests/prove/open.json`, row "right"): kept here so that they are not judged again.', '');
  if (f.judged.length) { out.push('| Id | Tool | What | Seen | Why it is right |', '|---|---|---|---|---|'); for (const s of f.judged) out.push(`| ${s.id} | ${s.tool} | ${cell(s.what).slice(0, 160)} | ${n(s.met)} | ${cell(s.why ?? '')} |`); out.push(''); }
  else out.push('None yet.', '');
  out.push('## Not counted', '', `${n(f.quietRefusals)} kinds of refusal (${n(f.quietTimes)} times) were of businesses with a fact past an end: no one could run them, and the tool was right to ask again. They stand in \`docs/PROVE.md\`, "What was refused, and why".`, '',
    '## What this cannot tell', '', '- That a figure is right: only worked cases from outside the model (CLAUDE.md 15).', '- A fault both routes share: a check is a relation or a second route, and a choice made the same way on both passes it.',
    '- Anything about a tool neither run reaches: the engine side runs the report, the DSCR, the CMA, the projections and the eligibility; the journeys walk the DSCR, the report, the estimate and the CMA.', '- Taste: whether a page is better is Rahul\'s word (D-UX-307).', '');
  return out.join('\n');
}
