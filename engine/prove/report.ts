/**
 * The proving ground's report in plain words (SIM21, D-TECH-132): what broke, what disagreed, what was refused and why,
 * what was left silent, what jumped and what stood far from the rest, each with its least case. It reads a study and
 * writes Markdown; every figure in it is a count or a figure the engine gave. It never says a figure is right. Pure — no DOM.
 */
import { WAYS } from '../eligibility';
import { KINDS, type FindingKind } from './examine';
import { FACTS, usualWorld, type World } from './world';
import { round2 } from '../util';
import type { Finding, Study } from './study';
import { QUESTIONS } from './questions';

export interface Kept { id: string; found: string; kind: FindingKind; tool: string; check: string; world: World; mended: string }
export interface Open { kind: FindingKind | `page:${string}`; tool: string; check: string; row: string; why: string }
export interface ReportInput { study: Study; date: string; ends: number; hunted: number; kept: Kept[]; open: Open[] }

const n = (v: number) => v.toLocaleString('en-IN');
const fig = (v: number) => (Math.abs(v) >= 1000 ? n(Math.round(v)) : String(round2(v)));
/** The least case in words: the usual business, and each fact that is not at its usual figure. */
export function caseWords(w: World): string {
  const u = usualWorld(), parts = FACTS.filter((f) => w.facts[f.id] !== f.usual).map((f) => `${f.label.replace(/, (in|per) .*$/, '').toLowerCase()} ${fig(w.facts[f.id])} (usual ${fig(f.usual)})`);
  if (w.who !== u.who) parts.push(`run by a ${w.who}`);
  if (w.style !== u.style) parts.push('repaid in equal principal');
  if (w.holidayInterest !== u.holidayInterest) parts.push('the holiday\'s interest added to the loan');
  if (w.eligLoan !== u.eligLoan) parts.push(`asking for a ${w.eligLoan} loan`);
  return parts.length ? `The usual business, but ${parts.join('; ')}` : 'The usual business itself';
}
const TITLE: Record<FindingKind, [string, string]> = {
  breaks: ['What broke', 'A tool stopped with an error, gave a figure that is not a number, wrote a sentence a person cannot read ("₹-"), went below nil where nothing can, or took too long.'],
  disagrees: ['What disagreed', 'Two readings of the same business that must agree and did not: a law of `engine/laws.ts`, one tool against another, a figure put back into the tool that gave it, or a pair of businesses that must give the same answer.'],
  silent: ['What was left silent', 'The tool answered where it should have spoken: a business that cannot be, answered as if it could; or a verdict with nothing the user can do about it.'],
  jumps: ['What jumped', 'A rupee\'s change that moved an answer out of all proportion.'],
  asks: ['Questions', 'The examiner\'s questions (SIM22, `engine/prove/questions.ts`): the doubts an appraiser brings to a paper, each a relation between figures the paper already holds, asked of every business\'s project report. A question is not a verdict: whether an answer is right and strange, or wrong, is a person\'s call, and Rahul\'s when it is a lending rule. A question a decision answers is quiet, with its id (`engine/data/prove/examine.json`). Question 1 reads the suggestions, so only the businesses that got the costly readings can raise it. Questions 4, 7 and 8 read what a page and its download hold (a figure as printed, the sliders, who made each figure); a made-up business has neither, so here 4 reads only the engine\'s own schedule against the facts given, and 7 and 8 are asked of a borrower\'s paper through `npm run paper`.'],
  odd: ['What stood far from the rest', ''],
  refuses: ['What was refused, and why', 'Every refusal by its reason. "Of them sensible" counts the businesses with no fact past an end: those are real businesses the tool turns away, the list of features not yet thought of.'],
};

export function proveReport(x: ReportInput): string {
  const s = x.study, by = (k: FindingKind) => s.findings.filter((f) => f.kind === k), out: string[] = [];
  const isOpen = (f: Finding) => x.open.find((o) => o.kind === f.kind && o.tool === f.tool && o.check === f.check);
  out.push('# The proving ground: how today\'s tools cope with generated businesses', '',
    `Written by \`npm run prove\` on ${x.date.split('-').reverse().join('-')} (SIM21, D-TECH-132). Never edit by hand: run it again.`, '',
    `**${n(s.worlds)} made-up businesses** went through the five tools (the project report, the DSCR, the CMA, the projections, the eligibility): ${n(x.ends)} at the ends (every two facts at every pair of their least, usual, most and one step beyond), ${n(x.hunted)} found by the hunt (a climb towards trouble), the rest by chance, most of them of a kind (maker, trader, service and so on). ${n(s.deep)} of them also got the costly readings (what would mend it, the largest loan, the what-if, the project's worth).`, '',
    'Every business here is made up by a seeded generator; none is, or is drawn from, a real one. The ranges are our own (`engine/data/prove/`), marked illustrative. This report never says a figure is right: it says where the tools stop, contradict themselves, turn a business away or say nothing.', '',
    '| | Kinds of finding | Times seen (a business can show several) |', '|---|---|---|');
  for (const k of KINDS) if (k !== 'odd') out.push(`| ${TITLE[k][0]} | ${n(by(k).length)} | ${n(by(k).reduce((t, f) => t + f.count, 0))} |`);
  out.push('');
  for (const k of ['breaks', 'disagrees', 'silent', 'jumps'] as FindingKind[]) {
    out.push(`## ${TITLE[k][0]}`, '', TITLE[k][1], '');
    const list = by(k);
    if (!list.length) { out.push('Nothing, in this run.', ''); continue; }
    out.push('| Tool | What | How often | Its least case | Where it stands |', '|---|---|---|---|---|');
    for (const f of list) { const o = isOpen(f); out.push(`| ${f.tool} | ${f.check.replace(/\|/g, '/')} | ${n(f.count)} | ${caseWords(f.least)} | ${o ? `Open, ${o.row}: ${o.why}` : 'New'} |`); }
    out.push('');
  }
  out.push(`## ${TITLE.asks[0]}`, '', TITLE.asks[1], '', '| Question | Businesses that raised it | Its least case | What it asked of that case |', '|---|---|---|---|');
  for (const q of QUESTIONS) {
    const f = by('asks').find((g) => g.check === `${q.n}. ${q.title}`);
    out.push(`| ${q.n}. ${q.title} | ${f ? n(f.count) : 'None, in this run'} | ${f ? caseWords(f.least) : ''} | ${f?.what ? f.what.replace(/\|/g, '/') : ''} |`);
  }
  out.push('');
  out.push('## Mended and kept', '', 'Each finding mended has its least case kept in `tests/prove/kept/` and run in every pull request, so it cannot come back.', '');
  if (x.kept.length) { out.push('| Tool | What it was | How often, before the mend | Its least case | The mend |', '|---|---|---|---|---|'); for (const k of x.kept) out.push(`| ${k.tool} | ${k.check} | ${k.found} | ${caseWords(k.world)} | ${k.mended} |`); out.push(''); }
  else out.push('None yet.', '');
  out.push(`## ${TITLE.refuses[0]}`, '', TITLE.refuses[1], '', '| Tool | The reason given | How often | Of them sensible | A sensible case |', '|---|---|---|---|---|');
  for (const f of by('refuses').sort((a, b) => b.sensible - a.sensible || b.count - a.count)) out.push(`| ${f.tool} | ${f.check.replace(/\|/g, '/')} | ${n(f.count)} | ${n(f.sensible)} | ${f.fair ? caseWords(f.fair) : ''} |`);
  out.push('', `## ${TITLE.odd[0]}`, '', 'The lowest and the highest each answer went, with the seed of its business (`worldAt(seed)` makes it again). An answer far from the rest is a place to look, not a fault.', '',
    '| The answer | Businesses | Lowest | Highest |', '|---|---|---|---|');
  for (const e of s.extremes) out.push(`| ${e.id} | ${n(e.n)} | ${fig(e.low.value)} (seed ${e.low.seed}) | ${fig(e.high.value)} (seed ${e.high.seed}) |`);
  // What the answers reached, and what no business reached.
  const all = [
    ...['carries', 'closable', 'notAsItStands'].map((v) => `the largest loan: ${v}`), ...['dscrLowest', 'dscrAverage', 'cash', 'cost'].map((v) => `the largest loan is stopped by: ${v}`),
    ...['term', 'use', 'price', 'own', 'holiday'].map((v) => `the gap is closed by: ${v}`),
    ...['currentRatio', 'tolTnw', 'debtEquity', 'dscrAverage', 'dscrLowest', 'interestCover', 'facr', 'securityCover'].map((v) => `the report misses: ${v}`),
    ...['sales', 'loan', 'wc', 'collateral', 'moratorium', 'instalments', 'costs', 'rate'].map((v) => `the report offers: ${v}`),
    ...['average', 'minimum', 'cash'].map((v) => `the DSCR's largest loan is stopped by: ${v}`), ...WAYS.map((v) => `the eligibility's way: ${v}`),
  ];
  const never = all.filter((a) => !s.reach[a]);
  out.push('', '## What the answers reached', '', 'Counted on the answers, not on the lines of code: each verdict, cause and offer some business reached.', '', '| Reached | Businesses |', '|---|---|');
  for (const [r, c] of Object.entries(s.reach).sort((a, b) => a[0].localeCompare(b[0]))) out.push(`| ${r} | ${n(c)} |`);
  out.push('', never.length ? `**No business reached:** ${never.join('; ')}. Some are out of this generator's reach by its make (a price or a use closes a gap only when sales are typed by capacity and price; the eligibility's other ways wait for facts it does not give).` : 'Every answer listed was reached.', '',
    '## What this cannot tell', '', '- That a figure is right: only worked cases from outside the model do that (CLAUDE.md 15).', '- Anything about a tool it does not run: the estimate, the papers and the pages.',
    '- A fault both routes share: a check here is a relation or a second route, and a choice made the same way on both passes it.', '');
  return out.join('\n');
}
