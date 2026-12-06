/**
 * The answer sheet (CASES1, UX-20.19): each case's run written in Markdown, for Rahul to read on GitHub and to hand back to
 * ChatGPT as it is. Words only: every figure here is the engine's (or the case's own expectation, marked as the case's).
 */
import type { Answer, Expected, Verdict } from './run';

const MARK: Record<Verdict, string> = { matches: '✅ matches', differs: '⚠️ differs', breaks: '❌ breaks', asks: '• no expectation', bad: '⛔ cannot run' };
const lakh = (n: number) => {
  const neg = n < 0, [w, f] = Math.abs(n).toFixed(Number.isInteger(n) ? 0 : 2).split('.');
  const last = w.slice(-3), rest = w.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${neg ? '−' : ''}${rest ? `${rest},${last}` : last}${f ? `.${f}` : ''}`;
};
const show = (v: number | string | undefined) => (v === undefined ? '—' : typeof v === 'number' ? lakh(v) : v);
const want = (e: Expected) => (typeof e === 'object' ? `${lakh(e.value)} (± ${lakh(e.within)})` : show(e as number | string));
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

/** A JSON value, long lists cut to their first rows, so a sheet stays readable. */
function trim(v: unknown, depth = 0): unknown {
  if (Array.isArray(v)) return v.length > 14 ? [...v.slice(0, 12).map((x) => trim(x, depth + 1)), `… ${v.length - 12} more`] : v.map((x) => trim(x, depth + 1));
  if (v && typeof v === 'object') return depth > 6 ? '…' : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trim(x, depth + 1)]));
  return v;
}

/** The tally line: how many of each verdict. */
export function tally(answers: Answer[]): string {
  const n = (v: Verdict) => answers.filter((a) => a.verdict === v).length;
  return (['matches', 'differs', 'breaks', 'bad', 'asks'] as Verdict[]).filter((v) => n(v)).map((v) => `${MARK[v]}: ${n(v)}`).join(' · ') || 'no cases';
}

/** One case, as a section. */
export function caseSection(a: Answer, full = true): string {
  const c = a.case, out: string[] = [];
  out.push(`<a id="${anchor(a)}"></a>`, '', `## ${MARK[a.verdict]} · \`${c.id}\` · ${c.tool}: ${c.title ?? ''}`, '');
  if (c.aim) out.push(`*Aim:* ${c.aim}`, '');
  out.push(`The engine's outcome: **${a.outcome ?? '—'}**${a.ms !== undefined && a.ms > 1500 ? ` (slow: ${a.ms} ms)` : ''}.`, '');
  if (a.problems.length) out.push('**Problems**', '', ...a.problems.map((p) => `- ${p}`), '');
  if (a.checks.length) {
    out.push('**The case against the engine**', '', '| | reading | the case says | the engine says | note |', '|---|---|---|---|---|');
    for (const k of a.checks) out.push(`| ${k.ok ? '✅' : '⚠️'} | ${cell(k.id === 'outcome' || k.id === 'needs' ? k.words : `${k.words} \`${k.id}\``)} | ${cell(want(k.expected))} | ${cell(show(k.got))} | ${cell(k.note ?? '')} |`);
    out.push('');
  }
  if (a.readings.length) {
    out.push('<details><summary>Every reading the engine gives</summary>', '', '| id | reading | the engine |', '|---|---|---:|');
    for (const r of a.readings) out.push(`| \`${r.id}\` | ${cell(r.words)} | ${cell(show(r.value))} |`);
    out.push('', '</details>', '');
  }
  if (a.said.length) out.push('**What the tool says**', '', ...a.said.slice(0, 20).map((s) => `- ${s}`), ...(a.said.length > 20 ? [`- … ${a.said.length - 20} more`] : []), '');
  if (c.expect?.working) out.push('<details><summary>The case\'s own working</summary>', '', c.expect.working.split('\n').map((l) => `> ${l}`).join('\n'), '', '</details>', '');
  out.push('<details><summary>The case as run</summary>', '', '```json', JSON.stringify(c, null, 2), '```', '', '</details>', '');
  if (full && a.full !== undefined) out.push('<details><summary>The engine\'s whole answer (long lists cut)</summary>', '', '```json', JSON.stringify(trim(a.full), null, 2), '```', '', '</details>', '');
  return out.join('\n');
}

const REVIEW = [
  '## For the reviewer (ChatGPT or Rahul)',
  '',
  'For each case marked ⚠️ or ❌: say who is right, the engine or the case, with the working and the rule (RBI, the Income-tax Act, a scheme\'s guidelines). Where the case was wrong, give the corrected expectation. Where the engine looks wrong, say what it should do, in one line. Then propose the next cases: the edges these results suggest are weakest. Return new cases in the same JSON shape as `cases/PROMPT.md`.',
];

/** The sheet for one file of cases. */
export function sheetOf(file: string, answers: Answer[], at: string): string {
  const head = [
    `# Cases run: \`${file}\``,
    '',
    `Run through the engine on ${at}. ${tally(answers)}.`,
    '',
    'Every figure in **the engine says** is the engine\'s; every figure in **the case says** is the case\'s own working, to be checked. A ⚠️ is a question for both of us, not a verdict on either.',
    '',
    '| | case | tool | title |',
    '|---|---|---|---|',
    ...answers.map((a) => `| ${MARK[a.verdict].split(' ')[0]} | [\`${a.case.id}\`](#${anchor(a)}) | ${a.case.tool} | ${cell(a.case.title ?? '')} |`),
    '',
  ];
  return `${[...head, ...answers.map((a) => caseSection(a)), ...REVIEW].join('\n').trimEnd()}\n`;
}

/** A case's own anchor, set above its section (a heading's own anchor drops its emoji unevenly). */
const anchor = (a: Answer) => `case-${String(a.case.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`;

/** The index of every file's sheet, for the job's summary. */
export function indexOf(files: { file: string; sheet: string; answers: Answer[] }[], at: string): string {
  const all = files.flatMap((f) => f.answers);
  return `${[`# Cases: every file`, '', `Run ${at}. ${tally(all)}.`, '', '| file | cases | result |', '|---|---:|---|', ...files.map((f) => `| [${f.file}](${f.sheet}) | ${f.answers.length} | ${tally(f.answers)} |`)].join('\n')}\n`;
}
