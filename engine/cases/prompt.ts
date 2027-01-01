/**
 * The instruction prompt Rahul hands ChatGPT (CASES1, UX-20.19), written from the engine itself: each tool's input as the
 * engine declares it (the source's own interfaces and comments), the values read from the data files written out, the
 * readings a case may expect, and one sample case that runs. `cases/PROMPT.md` is this function's output, kept fresh by
 * tests/cases/cases.test.ts. Also the check that a case names only fields the engine knows. Pure: sources handed in.
 */
import CMA from '../data/cma.json';
import REPORT from '../data/report.json';
import { PAPER_KINDS } from '../security';
import DSCR from '../data/dscr.json';
import TAX from '../data/tax.json';
import ARCH from '../data/architect.json';
import ELIG from '../data/eligibility.json';
import { needed, propertiesOf, type Declaration } from './declarations';
import { PROJECTION_LABELS } from '../dscr';
import { TOOL_IDS, type Answer, type Case, type ToolId } from './run';

const list = (xs: { id: string; label?: string; name?: string }[]) => xs.map((x) => `  | '${x.id}'${x.label || x.name ? ` // ${x.label ?? x.name}` : ''}`).join('\n');
const keys = (o: object) => Object.keys(o).map((k) => `'${k}'`).join(' | ');
const R = REPORT as unknown as { heads: { id: string; label: string }[]; costHeads: { variable: { id: string; label: string }[]; fixed: { id: string; label: string }[] }; schemes: { pmegp: { ownPct: object; subsidyPct: { general: object }; ceiling: object } } };
const C = CMA as unknown as { heads: { id: string; label: string }[]; years: { id: string; kind: string }[] };
const D = DSCR as unknown as { options: Record<string, { choices: object }> };
const BORROWERS = (TAX as unknown as { borrowers: { id: string; label?: string; name?: string }[] }).borrowers;
const KEEP = (ELIG as unknown as { takeHome: { upToYear: number; pct: number; aboveMonth: number } }).takeHome;
const CITIES = (ARCH as unknown as { cities: { list: { id: string; name: string }[] } }).cities.list;

/** Declarations whose values live in a data file, written out for ChatGPT. */
const CMA_SWAP = {
  HeadId: `/** A head of the books, by its id (engine/data/cma.json). Amounts in rupees. */\ntype HeadId =\n${list(C.heads)};`,
  YearId: `/** The CMA's years: three audited (a1 oldest, a3 latest), this year's estimate, next year's projection. */\ntype YearId = ${C.years.map((y) => `'${y.id}'`).join(' | ')};`,
};
const pmegp = R.schemes.pmegp;
export const SPECS: Record<ToolId, { name: string; page: string; root: string; files: string[]; swap?: Record<string, string>; notes: string[] }> = {
  eligibility: {
    name: 'Loan eligibility', page: '/eligibility', root: 'EligInput', files: ['engine/eligibility.ts', 'engine/eligibility-facts.ts'],
    notes: [
      'Give `today` as "YYYY-MM-DD" in every case: ages, retirement and running loans count from it.',
      'An income stream counts only when it is ticked both `verifiable: true` and `continuous: true`.',
      'Amounts are rupees: a salary per month, a business\'s or profession\'s profit per year (the `period` of each kind is in the IncomeLine comments).',
      // ELIG21: the rules ChatGPT's first two batches expected otherwise, said up front.
      'The tenure: `years` left blank takes the longest the loan may run (its own longest, bounded by the exit age), never asked; `years` above that is cut to it and said; `years` of 0 or less is asked again (needs "years").',
      `A pension loan (\`loan: "pension"\`) counts only the first applicant's guaranteed pensions, summed; their ticks are not asked, but one ticked \`false\` counts nothing. The tax: at \`pensionTaxPct\` when typed, else an individual's slabs (new regime, the standard deduction off). The take-home kept: ${KEEP.pct}% of the gross pension while it is ₹${KEEP.upToYear.toLocaleString('en-IN')} per year or less, ₹${KEEP.aboveMonth.toLocaleString('en-IN')} per month above, unless \`takeHome\` is typed. The EMI's room is the pension less its tax, the take-home and the running EMIs.`,
      'The largest loan is rounded down to the ₹1,000. At 0% the loan is the room × the instalments. Income that counts nothing (cash, unticked, ticked false) is said as "no income a bank counts"; no income at all needs "income".',
    ],
  },
  schedule: {
    name: 'Repayment schedule', page: '/repayment-schedule', root: 'Plan', files: ['engine/schedule.ts', 'engine/cash.ts'],
    notes: [
      'A tiered plan with no `amount` asks the engine for the largest loan the tiers\' surpluses repay (reading `largest`).',
      'Lump sums along the way (bullet payments) are `prepay` entries, for every kind of repaying.',
      'Without `exact: true`, instalments are rounded up to the rupee as a bank does.',
    ],
  },
  dscr: {
    name: 'DSCR', page: '/dscr', root: 'DscrCase', files: ['engine/cases/run.ts', 'engine/dscr.ts', 'engine/loan.ts', 'engine/tax.ts'],
    swap: {
      Definition: `/** The DSCR's method: one choice for each, or give a preset's id as a string instead (${DSCR.presets.map((p) => `"${p.id}"`).join(', ')}; absent: "common"). */\ntype Definition = {\n${Object.entries(D.options).map(([k, v]) => `  ${k}: ${keys(v.choices)};`).join('\n')}\n};`,
    },
    notes: [
      '`proj` holds one entry for each financial year the loan runs in, "2027-28" style, from the year the loan is drawn to the year of its last instalment.',
      'Every year in `proj` gives each of these, 0 where there is none, or the engine asks for it (it never takes a blank as 0): ' + Object.keys(PROJECTION_LABELS).filter((k) => k !== 'leaseRentals' && k !== 'taxPct').map((k) => `\`${k}\``).join(', ') + '; and `taxPct` or `taxBy`; `leaseRentals` too when `def.leases` is "yes".',
      '`taxBy` is who runs the business: ' + BORROWERS.map((b) => `"${b.id}"`).join(', ') + '.',
      'Give `target` (e.g. `{ "average": 1.5, "minimum": 1.25 }`) to also get the largest loan that meets it.',
    ],
  },
  report: {
    name: 'Project report', page: '/project-report', root: 'ReportInput', files: ['engine/report.ts', 'engine/dscr.ts', 'engine/loan.ts', 'engine/tax.ts', 'engine/guarantee.ts', 'engine/security.ts'],
    swap: {
      HeadId: `/** A head of the project's cost (engine/data/report.json). */\ntype HeadId =\n${list(R.heads)};`,
      VariableHeadId: `type VariableHeadId =\n${list(R.costHeads.variable)};`,
      FixedHeadId: `type FixedHeadId =\n${list(R.costHeads.fixed)};`,
      PaperSecurities: `/** What is offered beside property, each at its value in rupees (engine/data/security.json). */\ntype PaperSecurities = { ${PAPER_KINDS.map((k) => `${k}?: number`).join('; ')} };`,
      Category: `type Category = ${keys(pmegp.ownPct)};`,
      Area: `type Area = ${keys(pmegp.subsidyPct.general)};`,
      Activity: `type Activity = ${keys(pmegp.ceiling)};`,
    },
    notes: ['`taxBy` is who runs the business: ' + BORROWERS.map((b) => `"${b.id}"`).join(', ') + '.', 'Months are "YYYY-MM".'],
  },
  cma: {
    name: 'CMA', page: '/cma', root: 'CmaCase', files: ['engine/cases/run.ts', 'engine/cma.ts', 'engine/tax.ts'], swap: CMA_SWAP,
    notes: [
      'Give the audited years (a1, a2, a3), each with every head. Leave out `est` and `proj` and the engine works them from the books (with `estSales`, this year\'s sales, if you have it); give them and they are taken as typed.',
      'Every year\'s balance sheet must balance: capital + reserves + promoterLoans + termLoans + bankWc + creditors + otherCl = netBlock + nonCurrent + stock + debtors + cash + otherCa.',
    ],
  },
  projections: {
    name: 'Projections (cash-credit renewal)', page: '/projections', root: 'ProjInput', files: ['engine/projections.ts', 'engine/cma.ts', 'engine/tax.ts'], swap: CMA_SWAP,
    notes: ['`past.last` is the latest year\'s books, `past.before` the year before; the same heads as the CMA.', '`borrower` is who runs the business: ' + BORROWERS.map((b) => `"${b.id}"`).join(', ') + '.'],
  },
  estimate: {
    name: 'Construction estimate', page: '/estimate', root: 'ArchitectInput', files: ['engine/architect.ts'],
    notes: [`\`city\` is one of: ${CITIES.map((c) => `"${c.id}"`).join(', ')}.`, '`area` is the carpet area (or the plot\'s built-up area for a house, as the comments say), in `areaUnit` (sqft when absent).'],
  },
};

/** Each tool's declarations, from the sources. */
export const declsOf = (tool: ToolId, sources: Record<string, string>): Declaration[] => needed([SPECS[tool].root], SPECS[tool].files, sources, SPECS[tool].swap);

/** The fields of a case's input the engine does not know (it would ignore them silently), walked through nested objects
 * and lists whose type is a declared interface. */
export function unknownFields(decls: Declaration[], root: string, input: unknown, path = 'input'): string[] {
  const props = propertiesOf(root, decls);
  if (!props || !input || typeof input !== 'object' || Array.isArray(input)) return [];
  const out: string[] = [];
  for (const [k, v] of Object.entries(input as object)) {
    const t = props.get(k);
    if (t === undefined) { out.push(`${path}.${k}`); continue; }
    const one = /^(\w+)(\[\])?$/.exec(t.replace(/^\((\w+)\)\[\]$/, '$1[]').trim());
    if (!one || !decls.some((d) => d.name === one[1])) continue;
    if (one[2] && Array.isArray(v)) v.forEach((item, i) => out.push(...unknownFields(decls, one[1], item, `${path}.${k}[${i}]`)));
    else if (!one[2]) out.push(...unknownFields(decls, one[1], v, `${path}.${k}`));
  }
  return out;
}

const fence = (lang: string, s: string) => `\`\`\`${lang}\n${s}\n\`\`\``;
/** A reading's id with its year written as a pattern, so a list of years shows once. */
const general = (id: string) => id.replace(/\.\d{4}-\d{2}$/, '.<fy>').replace(/\.(a1|a2|a3|est|proj|p1|p2|p3|before|last)$/, '.<year>');

/** The prompt, from the engine's sources and each tool's sample case as run. */
export function promptOf(sources: Record<string, string>, samples: Record<ToolId, Answer>): string {
  const parts: string[] = [
    '# Cases for the Artha Ganit engine: instructions for ChatGPT',
    '',
    '> Written by `npm run cases -- prompt` from the engine\'s own source (CASES1). Do not edit by hand: change the engine and run it again.',
    '',
    '## Your job',
    '',
    'You write test cases for a deterministic engine that Indian borrowers, DSAs and accountants use for loans: loan eligibility, repayment schedules, DSCR, project reports, CMA data, projections for a cash-credit renewal and construction estimates. Your aim is to **break the engine**: find inputs where it gives a wrong figure, a figure that contradicts another, refuses something it should answer, answers something it should refuse, asks for a fact it does not need, or stops with an error.',
    '',
    'For each case:',
    '',
    '1. Pick one tool. Build the input exactly in the shape below for that tool. Use only the fields declared there; the runner rejects a case with a field the engine does not know.',
    '2. Work out the answer **by hand**, step by step, as an Indian credit officer or chartered accountant would, from first principles and published rules (cite the rule: RBI, the Income-tax Act, a scheme\'s guidelines). Write that working in `expect.working`.',
    '3. Put the figures you worked out in `expect.readings`, by the reading ids listed under each tool. Amounts are matched to ₹1 or 0.01% (whichever is more), ratios to 0.005; to set your own margin, give `{ "value": 1234567, "within": 1000 }`.',
    '4. Say in `aim` what the case tries to break, in one line.',
    '',
    'Vary the cases: ordinary ones first (they show whether the basics hold), then edge cases (zero, nil income, a loss, a very long tenure, a very high rate, a moratorium longer than the loan, retirement before the loan ends, a balloon larger than the loan, rounding at the thousand, a year with no debt service), then inconsistent inputs (the engine should ask or refuse, not answer). A case expecting the tool to ask for more uses `"outcome": "needs"` and lists words of what it should ask in `expect.needs`: each entry one or two words that its request will hold, matched as written (any case), such as "amount", "instalments" or "2029-30", never a sentence.',
    '',
    'Rules: every person and business is made up; no real name, PAN, GSTIN or bank name. Amounts are in rupees as plain numbers (12 lakh is 1200000). Months are "YYYY-MM", financial years "2027-28". A figure left out is never taken as 0: the engine asks for it, so a case meant to be answered writes 0 where there is none.',
    '',
    '## The file you return',
    '',
    'One JSON block per batch, any number of cases (it is pasted into our cases page, or saved under `cases/in/` in the repository as a `.json` file):',
    '',
    fence('json', JSON.stringify({ cases: [{ tool: 'schedule', id: 'sch-01', title: 'A plain EMI loan', aim: 'The basic EMI and its interest', input: { amount: 1000000, ratePct: 10, tenureMonths: 120, kind: 'emi' }, expect: { outcome: 'answer', readings: { first: 13215, interest: 585800 }, working: 'EMI = P·r(1+r)^n/((1+r)^n−1), r = 10%/12, n = 120: 13,215.07, rounded up to 13,215 … (each step)' } }] }, null, 2)),
    '',
    'The figures above only show the shape; work out your own. `tool` is one of ' + TOOL_IDS.map((t) => `\`${t}\``).join(', ') + '. `id` is unique within the file.',
    '',
    '## What comes back',
    '',
    'Every case is run through the engine, and you are handed what came back: for each case the engine\'s outcome, its readings beside yours, each difference, what it asked for, and its own second computation\'s word. Review it: for each difference, say who is right and why (cite the rule), and which cases to write next.',
    '',
  ];
  for (const t of TOOL_IDS) {
    const s = SPECS[t], decls = declsOf(t, sources), sample = samples[t];
    parts.push(`## Tool \`${t}\`: ${s.name}`, '', `The page: arthaganit.com${s.page}. The input is \`${s.root}\`.`, '', ...s.notes.map((n) => `- ${n}`), '');
    parts.push('### The input, as the engine declares it', '', fence('ts', decls.map((d) => d.text).join('\n\n')), '');
    const seen = new Map<string, string>();
    for (const r of sample?.readings ?? []) { const g = general(r.id); if (!seen.has(g)) seen.set(g, g === r.id ? r.words : r.words.replace(/\d{4}-\d{2}/, '<fy>')); }
    parts.push('### Readings you may expect', '', 'Ids ending `.<fy>` or `.<year>` repeat for each year (e.g. `dscr.2027-28`, `currentRatio.a3`). A reading shows only when the case has it.', '', '| id | what it is |', '|---|---|',
      ...[...seen].map(([id, w]) => `| \`${id}\` | ${w} |`), '');
    if (sample) parts.push('### A sample case that runs', '', fence('json', JSON.stringify(sample.case, null, 2)), '');
  }
  return `${parts.join('\n').trimEnd()}\n`;
}

/**
 * The prompt for one tool (API1): the prompt's opening (the job, the file, what comes back) and that tool's own section
 * alone, then the ask for one batch: about a seventh of the whole, so it fits in one message to ChatGPT. `prompt` is
 * cases/PROMPT.md as `promptOf` writes it.
 */
export function toolPrompt(prompt: string, tool: ToolId, count: number): string {
  const at = (t: ToolId) => prompt.indexOf(`\n## Tool \`${t}\``);
  const start = at(tool), first = at(TOOL_IDS[0]);
  if (start < 0 || first < 0) throw new Error(`cases/PROMPT.md has no section for ${tool}`);
  const next = TOOL_IDS.map(at).filter((i) => i > start).sort((x, y) => x - y)[0] ?? prompt.length;
  const head = prompt.slice(0, first).replace(/^> Written by[^\n]*\n\n/m, '').trimEnd();
  const ask = `## This batch\n\nWrite ${count} cases, every one for the tool \`${tool}\`, in one JSON block shaped as above. Start with a few ordinary cases, then the edges, then inconsistent inputs. Every figure you expect is your own working by hand.`;
  return `${head}\n\n${prompt.slice(start + 1, next).trimEnd()}\n\n${ask}\n`;
}

export type { Case };
