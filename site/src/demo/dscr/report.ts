/** The DSCR report, four pages: repayment capacity, year by year, repayment schedule, facts and basis. Every figure is the
 * engine's (case.ts FIGURES); typed facts print in ballpoint on a dotted baseline, the engine's in black. */
import { drawStrip, drawTable, fact, head, M, COL, para } from '../kit/report/draw';
import { Page, pdfBytes, INK, MUTED, PEN, RED, PAGE_W } from '../kit/report/pdf';
import { benchText, monthText, periodText, ratioText, rs } from '../kit/format';
import { readOf } from '../kit/Walk';
import { statedText, type StepView } from '../kit/types';
import { scheduleOf, type DscrResult } from './case';
import { DSCR_SAYS, specOf, stripHead, stripSub, verdictText, wordOf } from './view';

export function dscrReport(r: DscrResult, steps: StepView[], name: string, typed: { amount: string; rate: string; years: string; moved?: boolean }): Uint8Array<ArrayBuffer> {
  const N = 4, pages: Page[] = [];

  // 1. Repayment capacity
  let p = new Page(), y = head(p, 'Repayment capacity', name, 1, N);
  p.text(typed.moved ? 'The loan, as adjusted' : 'The loan', M, y, { size: 9, color: MUTED }); y += 16;
  let x = M;
  // Once a lever or a plan has moved the loan, its amount and period are the engine's: print, not ballpoint (rule 2).
  const lp = typed.moved ? { size: 13, color: INK, bold: true } : { size: 13, color: PEN, dotted: true };
  x += p.text(typed.amount, x, y, lp) + 6;
  x += p.text('at', x, y, { size: 13, color: MUTED }) + 6;
  x += p.text(typed.rate, x, y, { size: 13, color: PEN, dotted: true }) + 6;
  x += p.text('over', x, y, { size: 13, color: MUTED }) + 6;
  p.text(typed.years, x, y, lp);
  y += 18;
  p.text(`EMI ${rs(r.emi)} a month, ${monthText(r.first)} to ${monthText(r.last)}. Interest over the loan ${rs(r.totalInterest)}.`, M, y, { size: 10 });
  y += 34;
  p.text(verdictText(r), M, y, { size: 16, bold: true, color: r.verdict === 'meets' ? INK : RED }); y += 16;
  p.text(DSCR_SAYS, M, y, { size: 9, color: MUTED }); y += 26;
  const specs = r.strips.map(specOf);
  r.strips.forEach((s, i) => {
    p.text(stripHead(s), M, y, { size: 13, bold: true });
    p.text(wordOf(s), PAGE_W - M, y, { size: 11, bold: true, color: s.meets ? INK : RED, align: 'right' });
    y += 14; p.text(stripSub(s), M, y, { size: 9, color: MUTED }); y += 10;
    y = drawStrip(p, specs[i], [specs[i]], M, y, COL) + 12;
  });
  para(p, 'Each strip has its own rupee scale. The dark bar is the loan payments; the dashed box runs to the benchmark; the grey bar is the cash for the loans. Where the cash stops short of the benchmark, the red is the cash short, in rupees.', M, y, COL, { size: 8.5, color: MUTED });
  pages.push(p);

  // 2. Year by year
  p = new Page(); y = head(p, 'Year by year', name, 2, N);
  const pat = new Map(r.plan.profit.map((q) => [q.fy, q.pat]));
  const low = r.statement.minimum?.fy, t = r.strips.find((s) => s.key === 'lowest')?.target;
  const rows = r.statement.rows.filter((q) => q.counted).map((q) => [
    { t: `FY ${q.fy}` }, { t: rs(pat.get(q.fy)) }, { t: rs(q.available) }, { t: rs(q.service) },
    { t: q.dscr === undefined ? '' : ratioText(q.dscr, t), bold: q.fy === low, red: q.fy === low && t !== undefined && (q.dscr ?? 0) < t },
  ]);
  y = drawTable(p, ['Year', 'Profit after tax', 'Cash for the loans', 'Loan payments', 'DSCR'], rows, M, y, [100, 110, 110, 100, 79]);
  y += 8;
  const all = r.strips.find((s) => s.key === 'all');
  if (all) p.text(`Over all years: ${rs(all.available)} of cash for ${rs(all.service)} of payments, DSCR ${ratioText(all.dscr, all.target)} against ${benchText(all.target)}.`, M, y, { size: 9.5 });
  y += 18;
  for (const n of r.statement.notes.slice(0, 4)) y = para(p, n, M, y, COL, { size: 8.5, color: MUTED });
  pages.push(p);

  // 3. Repayment schedule
  p = new Page(); y = head(p, 'Repayment schedule', name, 3, N);
  p.text(`EMI ${rs(r.emi)} a month for ${periodText(r.loan.instalments)}, first at the end of ${monthText(r.first)}.`, M, y, { size: 10 }); y += 22;
  y = drawTable(p, ['Year', 'Interest', 'Principal', 'Balance at year end'], scheduleOf(r.loan).map((d) => [{ t: `FY ${d.fy}` }, { t: rs(d.interest) }, { t: rs(d.principal) }, { t: rs(d.closing) }]), M, y, [130, 120, 120, 129]);
  p.text(`Interest over the loan ${rs(r.totalInterest)}`, M, y + 8, { size: 10, bold: true });
  pages.push(p);

  // 4. Facts and basis
  p = new Page(); y = head(p, 'Facts and basis', name, 4, N);
  p.text('What the borrower gave', M, y, { size: 12, bold: true }); y += 18;
  for (const s of steps) for (const f of s.fields) y = fact(p, f.label.replace(/\?$/, ''), readOf(f), true, y);
  if (typed.moved) y = fact(p, 'The loan as adjusted on the screen, worked by the engine', `${typed.amount} over ${typed.years}`, false, y);
  y += 10; p.text('What the answer takes, where nothing was given', M, y, { size: 12, bold: true }); y += 18;
  for (const s of steps) for (const st of s.stated) { if (y > 790) break; y = para(p, statedText(st), M, y, COL, { size: 9.5, bold: true }); y = para(p, st.why, M, y, COL, { size: 8, color: MUTED }) + 4; }
  pages.push(p);

  return pdfBytes(pages, name ? `Repayment capacity: ${name}` : 'Repayment capacity');
}
