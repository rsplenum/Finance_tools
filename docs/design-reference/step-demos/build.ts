/**
 * Builds index.html, the step-by-step demos (Rahul, 09-12-2026: "How will step by step flow work for other modules, I need
 * demos before changing anything"). Run: npx tsx docs/design-reference/step-demos/build.ts
 *
 * It writes nothing on the site. It reads three things and pours them into page.html:
 * - our fonts, from site/public/fonts, inlined so the page opens on its own;
 * - the sample inputs a borrower would type, from the tools' own fictional worked examples (case K, case Q);
 * - the figures of the two answers the demo shows whole, worked by the real engine on the tool's own worked example
 *   (the DSCR's Kiran Precision Works, worked a second time by hand in tests/dscr-examples.test.ts; the schedule's
 *   ₹25 lakh example, checked by engine/schedule-check.ts). No figure is written by hand (CLAUDE.md 12).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DSCR_EXAMPLES } from '../../../site/src/dscr/examples';
import { previewOf } from '../../../site/src/dscr/worked';
import { answerOf, example as scheduleExample } from '../../../site/src/schedule/model';
import { EXAMPLE as CASE_K } from '../../../site/src/cma/example';
import { Q_BEFORE, Q_LAST } from '../../../tests/proj-cases';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../..');
const font = (f: string) => readFileSync(join(root, 'site/public/fonts', f)).toString('base64');

// The DSCR: Kiran Precision Works, the new loan drawn in November 2026, as tests/dscr-examples.test.ts works it.
const kiran = DSCR_EXAMPLES.find((e) => e.case.id === 'machine')!;
const p = previewOf(kiran.make('2026-11').s) as any;
const dscr = {
  verdict: p.verdict.head as string,
  average: p.average as string, lowest: p.lowest as string, lowestYear: p.lowestYear as string,
  targets: Object.fromEntries(p.verdict.rows.map((r: any) => [r.id, r.targetText])) as Record<string, string>,
  without: p.verdict.rows.find((r: any) => r.id === 'average')?.without as { fy: string; text: string } | undefined,
  years: p.marks.map((m: any) => ({ fy: m.fy, text: m.dscr, n: m.n, counted: m.counted })),
  emi: p.loanLine.instalment as string, interest: p.loanLine.totalInterest as string,
  largest: p.largest?.text as string,
};
if (!dscr.average || dscr.years.length === 0) throw new Error('The engine gave no DSCR for the worked example.');

// The schedule: its own worked example, ₹25 lakh at 10.5% over 84 months with a 6-month holiday, interest paid.
const a = answerOf(scheduleExample()) as any;
if (!a.view) throw new Error('The engine withheld the schedule.');
const schedule = {
  hero: a.hero, level: a.view.level as string, loan: a.view.loan as string, interest: a.view.interest as string,
  holiday: a.view.years[0].months.filter((m: any) => m.holiday).map((m: any) => m.paid as string),
  years: a.view.years.map((y: any) => ({ fy: y.fy, interest: y.interest, principal: y.principal, closing: y.closing })),
};

// Sample inputs, as a borrower types them: case K's latest audited year in lakh, case Q's two years in rupees.
const inr = (n: number) => n.toLocaleString('en-IN');
const cmaBooks = Object.fromEntries(Object.entries(CASE_K.rows).map(([k, v]) => [k, `${v[2]} L`]));
const projBooks = { before: Object.fromEntries(Object.entries(Q_BEFORE).map(([k, v]) => [k, inr(v)])), last: Object.fromEntries(Object.entries(Q_LAST).map(([k, v]) => [k, inr(v)])) };
const samples = { cmaBooks, cmaToday: inr(CASE_K.existingLimit), cmaSales: `${CASE_K.rows.sales[4]} L`, projBooks };

const page = readFileSync(join(here, 'page.html'), 'utf8')
  .replace('__FIGTREE__', () => font('figtree-latin.woff2')).replace('__ANEK__', () => font('anek-latin.woff2'))
  .replace('__RUPEE_REG__', () => font('rupee-regular.woff2')).replace('__RUPEE_SEMI__', () => font('rupee-semibold.woff2'))
  .replace('__ENGINE__', () => JSON.stringify({ dscr, schedule })).replace('__SAMPLES__', () => JSON.stringify(samples));
writeFileSync(join(here, 'index.html'), page);
console.log(`index.html: ${(page.length / 1024).toFixed(0)} KB; DSCR ${dscr.average} average, ${dscr.lowest} lowest; schedule ${schedule.hero.figure}`);
