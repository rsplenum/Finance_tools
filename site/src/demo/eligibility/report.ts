/** The eligibility report, three pages: eligibility, repayment schedule, facts and basis. Every figure is the engine's
 * (case.ts FIGURES); typed facts print in ballpoint on a dotted baseline, the engine's in black. */
import { drawStrip, drawTable, fact, head, M, COL, para } from '../kit/report/draw';
import { Page, pdfBytes, INK, MUTED, RED } from '../kit/report/pdf';
import { periodText, rs } from '../kit/format';
import { readOf } from '../kit/Walk';
import { statedText, type StepView } from '../kit/types';
import type { EligResult } from './case';
import { limitText, monthSpec, wantedText } from './view';

export function eligReport(r: EligResult, steps: StepView[], name: string): Uint8Array<ArrayBuffer> {
  const N = 3, pages: Page[] = [];

  // 1. Eligibility
  let p = new Page(), y = head(p, 'Loan eligibility', name, 1, N);
  p.text('The largest loan', M, y, { size: 9, color: MUTED }); y += 26;
  p.text(rs(r.largest ?? 0), M, y, { size: 28, bold: true }); y += 20;
  p.text(`EMI ${rs(r.firstEmi ?? 0)} a month over ${periodText(r.months ?? 0)}${r.main !== 'emi' && r.mainLabel ? ` (${r.mainLabel})` : ''}. Interest over the loan ${rs(r.interest ?? 0)}.`, M, y, { size: 10 }); y += 15;
  p.text(limitText(r), M, y, { size: 9.5, color: MUTED }); y += 22;
  const wt = wantedText(r);
  if (wt) { p.text(wt, M, y, { size: 13, bold: true, color: r.wanted?.fits ? INK : RED }); y += 26; }
  const specs = r.strips.map(monthSpec);
  r.strips.forEach((m, i) => {
    p.text(m.title, M, y, { size: 12, bold: true }); y += 10;
    y = drawStrip(p, specs[i], specs, M, y, COL) + 10;
  });
  para(p, 'Every bar shares one rupee scale. The top bar is the income a month; each bar under it is one part of that month, laid end to end, up to the line at the income. Where the loan asked needs more than the month holds, the part past the line is hatched red.', M, y, COL, { size: 8.5, color: MUTED });
  pages.push(p);

  // 2. Repayment schedule
  p = new Page(); y = head(p, 'Repayment schedule', name, 2, N);
  p.text(`The largest loan, ${rs(r.largest ?? 0)}, over ${periodText(r.months ?? 0)}.`, M, y, { size: 10 }); y += 22;
  y = drawTable(p, ['Year', 'Paid', 'Interest', 'Principal', 'Balance at year end'],
    r.schedule.map((d) => [{ t: String(d.year) }, { t: rs(d.paid) }, { t: rs(d.interest) }, { t: rs(d.principal) }, { t: rs(d.closing) }]), M, y, [90, 100, 100, 100, 109], 8.5);
  p.text(`Interest over the loan ${rs(r.interest ?? 0)}`, M, y + 8, { size: 10, bold: true });
  pages.push(p);

  // 3. Facts and basis
  p = new Page(); y = head(p, 'Facts and basis', name, 3, N);
  p.text('What the borrower gave', M, y, { size: 12, bold: true }); y += 18;
  for (const s of steps) for (const f of s.fields) { if (y > 760) break; y = fact(p, f.label.replace(/\?$/, ''), readOf(f), Boolean(f.value) || Boolean(f.isNone), y); }
  const stated = r.stated.length ? r.stated : steps.flatMap((s) => s.stated);
  if (stated.length) {
    y += 10; p.text('What the answer takes, where nothing was given', M, y, { size: 12, bold: true }); y += 18;
    for (const st of stated) { if (y > 790) break; y = para(p, statedText(st), M, y, COL, { size: 9.5, bold: true }); y = para(p, st.why, M, y, COL, { size: 8, color: MUTED }) + 4; }
  }
  para(p, 'A home loan to buy a ready home, one applicant. Worked as lenders in India commonly do; a lender applies its own rules.', M, Math.min(y + 10, 800), COL, { size: 8.5, color: MUTED });
  pages.push(p);

  return pdfBytes(pages, name ? `Loan eligibility: ${name}` : 'Loan eligibility');
}
