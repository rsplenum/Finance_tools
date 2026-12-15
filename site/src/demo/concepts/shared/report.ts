/**
 * The report for the lender, shared by the three concepts on v1's PDF writer (site/src/demo/kit/report/pdf.ts). Page 1
 * carries the concept's own picture (the letter's strip, the filled picture, or the lifeline), so screen and paper match;
 * pages 2 and 3 are the years and the basis. Figures the borrower gave print in ballpoint on a dotted line; the engine's
 * in black print. Every figure is the engine's (engine.ts FIGURES).
 */
import { INK, MUTED, PEN, RED, LINE, Page, PAGE_W, pdfBytes, width, download, type RGB } from '../../kit/report/pdf';
import { benchText, monthText, periodText, ratioText, rs } from './format';
import { borrowerLabel, statedFor, TARGET, type Facts, type FactId, type Result } from './engine';
import { emiLine, findings, headline, loanLine } from './words';

export type Style = 'letter' | 'picture' | 'lifeline';
const M = 52, COL = PAGE_W - 2 * M;
const GREY: RGB = [0.8, 0.82, 0.85], DARK: RGB = [0.13, 0.14, 0.16], WASH: RGB = [0.95, 0.96, 0.97];

/** The facts as the borrower named them, for the basis page. */
export const FACT_NAMES: Record<FactId, string> = {
  borrower: 'Who borrows', profit: 'Profit before interest, tax and depreciation, this year', depreciation: 'Depreciation this year',
  cc: 'Cash credit interest this year', growth: 'Sales growth a year', emi: 'EMIs a month on loans already running',
  drawings: 'Take-home a month', amount: 'Loan amount', rate: 'Interest rate a year', years: 'Repayment period',
};
export function factText(f: Facts, id: FactId): string {
  const v = f[id];
  if (v === undefined) return 'Not given';
  if (id === 'borrower') return borrowerLabel(f.borrower);
  if (id === 'growth' || id === 'rate') return `${v}%`;
  if (id === 'years') return periodText(Math.round((v as number) * 12));
  return v === 0 ? 'None' : rs(v as number);
}

function wrap(p: Page, t: string, x: number, y: number, w: number, o: { size?: number; color?: RGB; bold?: boolean; lead?: number } = {}): number {
  const size = o.size ?? 10, lead = o.lead ?? 1.45;
  let line = '';
  for (const word of t.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (width(next, size, o.bold) > w && line) { p.text(line, x, y, { size, color: o.color, bold: o.bold }); y += size * lead; line = word; }
    else line = next;
  }
  if (line) { p.text(line, x, y, { size, color: o.color, bold: o.bold }); y += size * lead; }
  return y;
}
function head(p: Page, title: string, name: string, n: number, of: number): number {
  p.text(name ? `${name}: for the lender` : 'For the lender', M, 46, { size: 9, color: MUTED });
  p.text(`Page ${n} of ${of}`, PAGE_W - M, 46, { size: 9, color: MUTED, align: 'right' });
  p.text(title, M, 84, { size: 21, bold: true });
  p.line(M, 96, PAGE_W - M, 96, INK, 1);
  return 124;
}
function table(p: Page, cols: string[], rows: { t: string; bold?: boolean; red?: boolean }[][], y: number, widths: number[]): number {
  let x = M;
  cols.forEach((c, i) => { p.text(c, i ? x + widths[i] : x, y, { size: 8.5, color: MUTED, align: i ? 'right' : 'left' }); x += widths[i]; });
  y += 7; p.line(M, y, PAGE_W - M, y, INK, 0.8); y += 15;
  for (const r of rows) {
    x = M;
    r.forEach((c, i) => { p.text(c.t, i ? x + widths[i] : x, y, { size: 9.5, bold: c.bold, color: c.red ? RED : INK, align: i ? 'right' : 'left' }); x += widths[i]; });
    y += 6; p.line(M, y, PAGE_W - M, y, LINE, 0.4); y += 14;
  }
  return y;
}

/** The weakest year as two bars on one scale: its cash against its loan payments, the benchmark marked, the gap hatched. */
function weakestBars(p: Page, r: Result, y: number): number {
  const lo = r.lowest, t = TARGET.minimum;
  if (!lo || t === undefined) return y;
  const needed = lo.service * t, top = Math.max(lo.available, needed), k = COL / top, h = 16;
  p.text(`FY ${lo.fy}, the weakest year`, M, y, { size: 9, color: MUTED }); y += 10;
  p.rect(M, y, lo.available * k, h, GREY);
  if (lo.available < needed) p.hatch(M + lo.available * k, y, (needed - lo.available) * k, h, RED);
  p.text(`Cash for the loan payments ${rs(lo.available)}`, M, y + h + 12, { size: 9 });
  y += h + 22;
  p.rect(M, y, lo.service * k, h, DARK);
  p.frame(M + lo.service * k, y, (needed - lo.service) * k, h, MUTED, 0.8, [3, 2]);
  p.text(`Loan payments ${rs(lo.service)}`, M, y + h + 12, { size: 9 });
  p.line(M + needed * k, y - h - 30, M + needed * k, y + h + 2, INK, 1.4);
  p.text(`${benchText(t)} times the payments`, M + needed * k, y + h + 12, { size: 9, align: 'right', bold: true });
  return y + h + 34;
}

/** The lifeline: one row a year, each year's cover against one benchmark line at the same place in every row. */
function lifeline(p: Page, r: Result, y: number): number {
  const t = TARGET.minimum as number, x0 = M + 70, w = COL - 130, line = x0 + w / 2, h = 13;
  p.text(`One row a year. The line marks ${benchText(t)} times the year's loan payments.`, M, y, { size: 9, color: MUTED }); y += 16;
  for (const yr of r.years) {
    const reach = Math.min((yr.dscr ?? 0) / t, 2) * (w / 2);
    p.text(`FY ${yr.fy}`, M, y + 10, { size: 9.5, bold: yr.lowest });
    p.rect(x0, y, w, h, WASH);
    p.rect(x0, y, Math.max(reach, 0), h, yr.short ? GREY : DARK);
    if (yr.short) p.hatch(x0 + Math.max(reach, 0), y, line - x0 - Math.max(reach, 0), h, RED);
    p.text(yr.dscr === undefined ? '' : ratioText(yr.dscr, t), PAGE_W - M, y + 10, { size: 9.5, bold: true, color: yr.short ? RED : INK, align: 'right' });
    y += h + 7;
  }
  p.line(line, y - (h + 7) * r.years.length - 4, line, y - 4, INK, 1.4);
  return y + 14;
}

/** The facts in the letter's sentence, the borrower's figures in ballpoint. */
function letterFacts(p: Page, f: Facts, name: string, y: number): number {
  const parts: [string, boolean][] = [
    [`${name || 'The business'} is a ${borrowerLabel(f.borrower).toLowerCase()}. This year it made`, false], [rs(f.profit), true],
    ['before interest, tax and depreciation, with', false], [f.depreciation ? rs(f.depreciation) : 'no', true], ['of depreciation and', false],
    [f.cc ? rs(f.cc) : 'no', true], ['of cash credit interest. Sales grow', false], [`${f.growth}%`, true], ['a year. It pays', false],
    [f.emi ? rs(f.emi) : 'no', true], ['a month in EMIs on loans already running', false],
    ...(f.borrower === 'proprietor' ? [['and the owner takes home', false], [rs(f.drawings), true], ['a month', false]] as [string, boolean][] : []),
    ['.', false],
  ];
  const size = 11.5, lead = size * 1.6;
  let x = M;
  for (const [t, typed] of parts) {
    for (const word of typed ? [t] : t.split(' ')) {
      const glue = word === '.' ? 0 : 3.2, ww = width(word, size);
      if (x + glue + ww > M + COL && x > M) { x = M; y += lead; }
      x += (x > M ? glue : 0);
      p.text(word, x, y, { size, color: typed ? PEN : INK, dotted: typed });
      x += ww;
    }
  }
  return y + lead + 6;
}

export function reportBytes(style: Style, r: Result, now: Facts, typed: Facts, name: string): Uint8Array<ArrayBuffer> {
  const N = 3, pages: Page[] = [];
  const moved = now.amount !== typed.amount || now.years !== typed.years;

  // 1. The answer and its picture.
  let p = new Page(), y = head(p, 'Can the business repay this loan?', name, 1, N);
  p.text(moved ? 'The loan, as adjusted' : 'The loan asked for', M, y, { size: 9, color: MUTED }); y += 18;
  p.text(loanLine(now), M, y, { size: 15, bold: moved, color: moved ? INK : PEN, dotted: !moved }); y += 18;
  p.text(`${emiLine(r, monthText)}. Interest over the loan ${rs(r.totalInterest)}.`, M, y, { size: 10 }); y += 30;
  p.text(headline(r), M, y, { size: 17, bold: true, color: r.meetsLowest && r.meetsAverage ? INK : RED }); y += 22;
  for (const s of findings(r, now)) y = wrap(p, s, M, y, COL, { size: 10.5, lead: 1.5 }) + 5;
  y += 12;
  if (style === 'letter') { y = letterFacts(p, now, name, y); y = weakestBars(p, r, y + 8); }
  else if (style === 'picture') y = weakestBars(p, r, y);
  else y = lifeline(p, r, y);
  wrap(p, 'Figures in blue on a dotted line are the borrower\'s own. Figures in black are worked out from them by the Arthaganit engine.', M, Math.max(y + 8, 780), COL, { size: 8.5, color: MUTED });
  pages.push(p);

  // 2. Year by year, and the repayment schedule.
  p = new Page(); y = head(p, 'Year by year', name, 2, N);
  const t = TARGET.minimum;
  y = table(p, ['Year', 'Profit after tax', 'Cash for the loans', 'Loan payments', 'DSCR'], r.years.map((q) => [
    { t: `FY ${q.fy}`, bold: q.lowest }, { t: rs(q.pat) }, { t: rs(q.available) }, { t: rs(q.service) },
    { t: q.dscr === undefined ? '' : ratioText(q.dscr, t), bold: q.lowest, red: q.short },
  ]), y, [95, 105, 105, 105, 81]);
  y = wrap(p, 'DSCR: how many times the year\'s cash covers its loan payments. Lenders look for at least ' + `${benchText(TARGET.minimum as number)} in every year and ${benchText(TARGET.average as number)} on average.`, M, y + 4, COL, { size: 9, color: MUTED }) + 18;
  p.text('Repayment schedule of the new loan', M, y, { size: 12, bold: true }); y += 20;
  y = table(p, ['Year', 'Interest', 'Principal', 'Balance at year end'], r.schedule.map((d) => [{ t: `FY ${d.fy}` }, { t: rs(d.interest) }, { t: rs(d.principal) }, { t: rs(d.closing) }]), y, [125, 120, 120, 126]);
  pages.push(p);

  // 3. What the borrower gave, and what the engine takes where nothing was asked.
  p = new Page(); y = head(p, 'Facts and basis', name, 3, N);
  p.text('Given by the borrower', M, y, { size: 12, bold: true }); y += 20;
  const ids: FactId[] = ['borrower', 'profit', 'depreciation', 'cc', 'growth', 'emi', ...(typed.borrower === 'proprietor' ? ['drawings' as FactId] : []), 'amount', 'rate', 'years'];
  for (const id of ids) {
    p.text(FACT_NAMES[id], M, y, { size: 9.5, color: MUTED });
    p.text(factText(typed, id), PAGE_W - M, y, { size: 10, color: PEN, align: 'right', dotted: true });
    y += 8; p.line(M, y, PAGE_W - M, y, LINE, 0.4); y += 14;
  }
  if (moved) { y = wrap(p, `The loan as adjusted on screen: ${loanLine(now)}. The engine worked every figure in this report on it.`, M, y + 2, COL, { size: 9.5, bold: true }) + 6; }
  y += 8; p.text('Taken by the engine where nothing was asked', M, y, { size: 12, bold: true }); y += 18;
  for (const s of statedFor(typed)) {
    if (y > 800) break;
    y = wrap(p, s.what ? `${s.what}: ${s.shown}` : s.shown, M, y, COL, { size: 9.5, bold: true });
    if (s.why) y = wrap(p, s.why, M, y, COL, { size: 8.5, color: MUTED });
    y += 5;
  }
  pages.push(p);
  return pdfBytes(pages, name ? `Repayment capacity: ${name}` : 'Repayment capacity');
}

/** Make the report and hand it to the browser. */
export function downloadReport(style: Style, r: Result, now: Facts, typed: Facts, name: string) {
  const file = `${(name.trim() || 'repayment-capacity').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase()}-for-the-lender.pdf`;
  download(reportBytes(style, r, now, typed, name.trim()), file);
}
