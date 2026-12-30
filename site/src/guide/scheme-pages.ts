/**
 * The five loan-route pages (AIO1; docs/AI-OVERVIEW-TEMPLATE.md): /project-report/mudra/, cgtmse/, pmegp/, msme-loan/ and
 * /repayment-schedule/term-loan-emi/. Each gives its answer, its calculator's case and rows, its tables, its questions and
 * its way into the builder. Read only when the site is built. Every amount is engine/scheme-bench.ts's on the guides' own
 * cases (report-cases.ts) and every rule engine/data/scheme-rules.json's; tests/scheme-bench-engine.test.ts works the
 * amounts again and tests/scheme-pages.test.ts reads the pages back.
 */
import { cgtmseCover, coverPct, flatLoan, loanCost, loanRoutes, moratoriumCost, mudraBench, pmegpBench, pmfmeBench, COVER_GROUPS, SCHEME_RULES as R, type CoverGroup, type PmfmeUnit, type Treat } from '../../../engine/scheme-bench';
import { CGTMSE_RULES as G, MUDRA_LEVELS } from '../../../engine/guide-schemes';
import { PMEGP, PMFME } from '../../../engine/report';
import { inr } from '../../../engine/util';
import { parseAmount } from '../../../engine/parse';
import DSCR from '../../../engine/data/dscr.json';
import { ratio } from '../worked/Mend';
import { overOf, reportHref } from '../report/carry';
import { scheduleHref } from '../schedule/carry';
import { BIZ_CASE } from './report-cases';
import { CASES, EMI_CASE, caseReport, type Row } from './report-guides';
import { ROUTES } from './route-words';
import type { RulePage } from './rule-pages';

const rs = (n: number) => `₹${inr(Math.round(n))}`;
const fig = (n: number) => inr(Math.round(n));
const lakh = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} crore` : `₹${+(n / 1e5).toFixed(2)} lakh`);
const must = <T>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`loan-route page: ${what} did not work out`); return x; };
const LEVEL = must(DSCR.benchmarks.find((b) => b.target === 'minimum'), 'the minimum DSCR').value;
const two = (n: number) => ratio(n, LEVEL);

/** A report case's own answers as plain figures: what a calculator's button compares with before it carries a change. */
const baseOf = (id: 'mudra' | 'pmegp' | 'msme' | 'cgtmse' | 'pmfme', keys: Parameters<typeof overOf>[1]) =>
  Object.fromEntries(Object.entries(overOf(CASES[id], keys)).map(([k, v]) => [k, ['machinery', 'building', 'loan'].includes(k) ? parseAmount(v ?? '') ?? 0 : v ?? ''])) as { machinery: number; building: number; loan: number; [k: string]: number | string };
const holidayOf = (id: keyof typeof CASES) => Number(overOf(CASES[id], ['tenure']).tenure) - Number(CASES[id].years) * 12;

/* Mudra ------------------------------------------------------------------------------------------------------------- */
const [SHISHU, KISHOR, TARUN, PLUS] = MUDRA_LEVELS;
function mudraStart() {
  const { printed } = caseReport(CASES.mudra), y = must(printed.years.find((x) => x.available > 0 && x.service > 0), 'the shop’s first year of repayment');
  const drawings = parseAmount(CASES.mudra.drawings ?? '') ?? 15000;
  // The year's cash before the guarantee fee, which this calculator counts beside the EMI, and before the drawings.
  return { loan: 550000, tarun: 'no', surplus: Math.round((y.available + y.guaranteeFee) / 12 + drawings), drawings, rate: 11, years: 5 };
}
const mudraCases = () => { const c = mudraStart(); return [
  { level: SHISHU, set: { ...c, loan: 50000, years: 3, surplus: 12000, drawings: 9000 } },
  { level: KISHOR, set: { ...c, loan: 300000, surplus: 11400, drawings: 4500 } },
  { level: TARUN, set: c },
  { level: PLUS, set: { ...c, loan: 1500000, tarun: 'yes', surplus: 75000, drawings: 25000 } }]; };
const mudraOf = (c: ReturnType<typeof mudraStart>) => must(mudraBench({ loan: c.loan, tarunRepaid: c.tarun === 'yes', ratePct: c.rate, years: c.years, surplusMonth: c.surplus, drawingsMonth: c.drawings }), 'a Mudra row');
export const mudraProps = () => ({ start: mudraStart(), level: LEVEL, base: baseOf('mudra', ['machinery', 'loan', 'rate', 'tenure', 'tarun']), holiday: holidayOf('mudra') });

function mudra(): RulePage {
  const cases = mudraCases(), own = mudraOf(cases[2].set), tight = mudraOf(cases[1].set), t = cases[1].set, fee = R.cgfmu;
  return {
    path: '/project-report/mudra/',
    answer: `A Mudra loan gives a micro business up to ${lakh(PLUS.upTo)} without collateral. The amount you need decides the level:\n\n- Shishu: up to ${rs(SHISHU.upTo)}\n- Kishor: above ${rs(SHISHU.upTo)} and up to ${lakh(KISHOR.upTo)}\n- Tarun: above ${lakh(KISHOR.upTo)} and up to ${lakh(TARUN.upTo)}, or up to ${lakh(PLUS.upTo)} as Tarun Plus once you have repaid a Tarun loan\n\nMudra is a loan, not a grant. There is no subsidy, and you repay all of it with interest. In place of collateral, a government fund (CGFMU) guarantees the loan to the bank, and the bank may recover the fund’s annual fee from you. With no property to fall back on, the bank looks closely at your cash: what is left each month must cover both the EMI and this fee.`,
    calc: 'Mudra loan calculator: level, EMI, guarantee fee and cash cover',
    live: 'Change any figure. The level, the EMI and the cash cover update as you type.',
    bench: {
      head: 'Mudra EMI and cash cover at each level', on: 'tarun',
      text: `Cash cover is the month’s surplus divided by the EMI and the guarantee fee. A bank commonly looks for ${two(LEVEL)} or more after household drawings. Tap a row to load it above.`,
      table: { caption: 'EMI and cash cover on a loan at each Mudra level, before and after household drawings', head: ['Level and loan (₹)', 'EMI (₹)', 'Cash cover before drawings (times)', 'Cash cover after drawings (times)'], rows: cases.map(({ level, set }) => {
        const m = mudraOf(set);
        return { cells: [`${level.label}: ${fig(set.loan)}`, fig(m.emi), two(m.coverBefore), two(m.coverAfter)], snap: { key: level.id, set } };
      }) },
    },
    tables: [
      { id: 'levels', head: 'Shishu, Kishor, Tarun and Tarun Plus limits', caption: 'The four Mudra levels compared', words: true,
        text: 'The term loan and the working-capital limit count together. The bank or NBFC sets the interest rate for each level.',
        cols: ['Level', 'Loan size', 'Open to', 'Common use'], rows: [
          { cells: [SHISHU.label, `Up to ${rs(SHISHU.upTo)}`, 'A new or running micro business', 'Tools, a cart, first stock'] },
          { cells: [KISHOR.label, `Above ${rs(SHISHU.upTo)}, up to ${rs(KISHOR.upTo)}`, 'A new or running micro business', 'Machines, shop fittings, stock'] },
          { cells: [TARUN.label, `Above ${rs(KISHOR.upTo)}, up to ${rs(TARUN.upTo)}`, 'A new or running micro business', 'A workshop, a vehicle, a larger shop'] },
          { cells: [PLUS.label, `Above ${rs(TARUN.upTo)}, up to ${rs(PLUS.upTo)}`, 'Only a borrower who took a Tarun loan and repaid it', 'Expansion of a business with a repayment record'] }],
        note: 'Tarun Plus was added in October 2024.' },
      { id: 'drawings', head: 'Household drawings and repayment capacity', caption: 'How household drawings change the cash cover on a ₹3,00,000 Mudra loan', cols: ['On a loan of ₹3,00,000 over 5 years', 'Per month (₹)'],
        text: `If the business also supports the family, household expenses come out of the surplus first. A surplus of ${rs(t.surplus)} per month is ${two(tight.coverBefore)} times the EMI and fee. After household drawings of ${rs(t.drawings)}, the surplus is only ${two(tight.coverAfter)} times the EMI and fee. One slow month may then leave too little for the EMI.`,
        rows: [
          { cells: ['Business surplus', fig(t.surplus)] },
          { cells: ['Less household drawings', fig(t.drawings)] },
          { cells: ['Available for EMI and fee', fig(t.surplus - t.drawings)] },
          { cells: ['EMI', fig(tight.emi)] },
          { cells: [`Guarantee fee, ${fee.ratePct}% p.a.`, fig(tight.feeMonth)] },
          { cells: ['Surplus after EMI and fee', fig(tight.leftMonth)], kind: 'total' }] },
      { id: 'rules', head: 'Collateral, guarantee fee and subsidy under Mudra', caption: 'Mudra’s rules on collateral, the guarantee fee and subsidy', words: true, cols: ['Item', 'Rule', 'Effect on the borrower'], rows: [
        { cells: ['Collateral', `From 01-04-2026 a bank may not take collateral on a loan of up to ${lakh(R.collateralFree.ceiling)} to a micro or small enterprise.`, 'Machines and stock bought with the loan are still charged to the bank.'] },
        { cells: ['Guarantee', `The Credit Guarantee Fund for Micro Units (CGFMU) covers Mudra loans, and the Cabinet has extended it to 31-03-2031 with a corpus of ₹5,000 crore.`, 'It pays the bank if the loan fails. The borrower still owes the money.'] },
        { cells: ['Guarantee fee', `The Cabinet cut it from ${fee.earlierPct}% to ${fee.ratePct}% p.a. on 11-11-2026. The release gives no start date.`, 'A bank may recover it from the borrower, so ask before budgeting the EMI alone.'] },
        { cells: ['Subsidy', 'None. PMEGP is the scheme that pays part of a project’s cost.', 'Repay the loan with interest.'] }],
        see: { text: 'PMEGP subsidy for one unit', href: '/project-report/pmegp/' } },
    ],
    faqs: [
      { q: 'Is there a subsidy on a Mudra loan?', a: `No. A Mudra loan of ${rs(550000)} at 11% over 5 years is repaid in full, at ${rs(own.emi)} per month. For a subsidy, apply under PMEGP, a separate scheme.` },
      { q: 'Can a first-time borrower get a ₹20 lakh Mudra loan?', a: `No. A loan above ${rs(TARUN.upTo)} (Tarun Plus) is only for a borrower who has repaid a Tarun loan.` },
      { q: 'What does the Mudra guarantee fee cost?', a: `At ${fee.ratePct}% per year, a loan of ${rs(550000)} costs ${rs(own.feeYear)} in its first year, or about ${rs(own.feeMonth)} per month beside the EMI. The fee falls as the loan is repaid.` },
      { q: 'Which documents does a bank ask for with a Mudra application?', a: 'Identity and address proof, Udyam registration, quotations for the machines, bank statements for a running business, and, for a larger loan, a project report. It shows the cost, the EMI and the cash left after household drawings.' },
      { q: 'Where is a Mudra application made?', a: 'At a bank, small finance bank, NBFC or microfinance company, or online through the JanSamarth portal. MUDRA itself refinances these institutions and does not lend to a business directly.' },
    ],
    next: { head: 'A Mudra project report for your own business', text: 'Enter the machine costs, sales and loan amount. The report finds the Mudra level and works out each year’s DSCR.', cta: 'Prepare the Mudra project report', href: reportHref('mudra', '') },
    proof: ['Cost and finance', 'Sales, profit and DSCR by year'],
    source: `Collateral: RBI’s Lending to MSME Sector (Amendment) Directions, 2026, dated 09-02-2026, para 4.1. Guarantee and fee: the Cabinet’s release of 11-11-2026 on CGFMU. Both read on 28-12-2026.`,
    cites: [{ text: 'RBI: Lending to MSME Sector (Amendment) Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13290' }, { text: 'PIB: Cabinet release on CGFMU, 11-11-2026', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2334976' }],
  };
}

/* CGTMSE ------------------------------------------------------------------------------------------------------------ */
const CG_START = { loan: 4000000, group: 'women', rate: 10.25, years: 7 };
export const cgtmseProps = () => ({ start: CG_START, base: baseOf('cgtmse', ['machinery', 'building', 'loan', 'rate', 'tenure']), holiday: holidayOf('cgtmse') });
const TOP = G.slabs[G.slabs.length - 1];
const L = R.cgtmseLenders, capOf = (id: string) => must(L.rows.find((x) => x.id === id), 'a bank').cap;
const slabKey = (loan: number) => String(must(G.slabs.find((s) => loan <= s.upTo), 'the slab').upTo);

function cgtmse(): RulePage {
  const own = must(cgtmseCover(CG_START.loan, 'women', CG_START.rate, CG_START.years), 'the CGTMSE case'), plain = must(cgtmseCover(CG_START.loan, 'general', CG_START.rate, CG_START.years), 'the general case');
  const pct = (g: CoverGroup, n: number) => String(must(coverPct(n, g), 'a cover').pct), [a, b, c] = R.cgtmseCover.upTo;
  return {
    path: '/project-report/cgtmse/',
    answer: `CGTMSE is a government-backed trust whose guarantee lets a micro or small enterprise borrow without collateral, up to ${lakh(TOP.upTo)} from a commercial bank and less from other institutions. If the loan is not repaid, the trust pays the bank ${pct('general', b)}% to ${pct('women', b)}% of the amount in default, with the highest share for women-owned businesses. The bank can lend without property because it stands to lose only the rest.\n\nThe guarantee protects the bank, not you: after the trust pays, you still owe the full amount. The trust also charges an annual fee, ${G.slabs[0].ratePct}% on the smallest loans and rising with the loan to ${TOP.ratePct.toFixed(2)}% on the largest. Some banks pay it themselves and others add it to your cost, so ask before you sign.`,
    calc: 'CGTMSE calculator: guarantee cover, annual fee and the loan’s real cost',
    live: 'Change any figure. The guarantee, the fee and the EMI update as you type.',
    bench: {
      head: 'CGTMSE fee by loan size', on: slabKey(CG_START.loan),
      text: `One rate, set by the loan’s slab, applies to the whole loan. Moving to a higher slab raises the fee on the full amount. These are the standard rates; the borrowers listed under fee concessions pay ${G.concessionPct}% less. Tap a row to load that size above.`,
      table: { caption: 'CGTMSE’s standard annual fee at the top of each loan slab', head: ['Loan up to (₹)', 'Annual fee (%)', 'First-year fee (₹)'], rows: G.slabs.map((s) => ({
        cells: [fig(s.upTo), s.ratePct.toFixed(2), fig(must(cgtmseCover(s.upTo, 'general', CG_START.rate, CG_START.years), 'a slab').fee.fee)], snap: { key: String(s.upTo), set: { loan: s.upTo } } })) },
    },
    tables: [
      { id: 'lenders', head: `Who gets ${lakh(TOP.upTo)}: caps by institution and enterprise size`, caption: 'The largest loan CGTMSE guarantees, by kind of lending institution',
        text: 'The business must be a micro or small enterprise registered on Udyam. Shops, wholesalers and training institutes are included. A medium enterprise is not eligible. The largest loan CGTMSE guarantees then depends on the kind of lending institution.',
        cols: ['Lending institution', 'Cap for one borrower (₹)'], rows: L.rows.map((x) => ({ cells: [x.label, fig(x.cap)] })),
        note: `A small enterprise has up to ${lakh(R.smallEnterprise.investment)} in plant, machinery or equipment and a turnover of up to ${lakh(R.smallEnterprise.turnover)}. NBFCs lend under a separate CGTMSE scheme, CGS-II.` },
      { id: 'cover', head: 'Guarantee cover by borrower', caption: 'The share of a loan CGTMSE covers, by borrower and loan size',
        text: `If the loan fails, CGTMSE first pays the bank ${R.cgtmseCover.firstClaimPct}% of the guaranteed amount. It pays the balance after recovery ends. On a loan of ${rs(CG_START.loan)} to a woman owner, ${rs(own.covered)} is covered and the bank carries ${rs(own.uncovered)}.`,
        cols: ['Share of the loan covered (%)', 'Up to ₹5 lakh', 'To ₹50 lakh', 'To ₹10 crore'], rows: COVER_GROUPS.map((g) => ({ cells: [R.cgtmseCover.groups[g].label, pct(g, a), pct(g, b), pct(g, c)] })),
        note: `A micro enterprise in the North-East, Jammu and Kashmir or Ladakh gets ${pct('micro', a)}% cover up to ₹5 lakh, the rate for any micro enterprise. It gets ${pct('northeast', b)}% above ₹5 lakh up to ₹50 lakh, and ${pct('northeast', c)}% above ₹50 lakh. In a district RBI lists as credit-deficient, cover is ${R.cgtmseCover.deficitAddPct} percentage points higher.` },
      { id: 'women', head: 'Cover for women and Agniveers', caption: 'CGTMSE cover, fee and conditions for a woman or an Agniveer', words: true, cols: ['Item', 'Rule'], rows: [
        { cells: ['Cover', `${pct('women', c)}% at every loan size up to ${lakh(TOP.upTo)}, for guarantees approved from 01-04-2025.`] },
        { cells: ['Women’s share', `Women hold at least ${R.womenOwned.sharePct}% of the business and manage it.`] },
        { cells: ['Above ₹50 lakh', 'The bank must rate the borrower investment grade on its internal rating.'] },
        { cells: ['Annual fee', `${G.concessionPct}% less than the standard rate for the loan’s size.`] },
        { cells: ['Sanction letter', 'It should state the share covered and the fee. Check both before signing.'] }] },
      { id: 'mudra-or-cgtmse', head: 'CGTMSE and Mudra compared', caption: 'CGTMSE and Mudra loans compared', words: true, cols: ['Item', 'CGTMSE', 'Mudra'], rows: [
        { cells: ['Largest loan', `${rs(TOP.upTo)} at a commercial bank, less at other institutions`, `${rs(PLUS.upTo)}, and ${rs(TARUN.upTo)} for a first loan`] },
        { cells: ['Borrower', 'Micro and small enterprises, traders included', 'Micro businesses outside farming, and allied activities such as dairy'] },
        { cells: ['What it is', 'A guarantee behind an ordinary bank loan', 'A loan scheme with its own guarantee, CGFMU'] },
        { cells: ['Annual fee', `${G.slabs[0].ratePct}% to ${TOP.ratePct.toFixed(2)}% by loan size`, `${R.cgfmu.ratePct}%, cut from ${R.cgfmu.earlierPct}% in November 2026`] },
        { cells: ['Subsidy', 'None', 'None'] }],
        see: { text: 'Mudra’s levels, EMI and fee', href: '/project-report/mudra/' } },
      { id: 'limits', head: 'Borrower’s obligations under the guarantee', caption: 'What the borrower still owes and provides under CGTMSE', words: true, cols: ['Item', 'In practice'], rows: [
        { cells: ['Machines and stock', 'What the loan buys is hypothecated to the bank as primary security. Only collateral and a third-party guarantee are waived.'] },
        { cells: ['The debt', 'After CGTMSE pays a claim, the borrower still owes the full amount and the bank must continue recovery.'] },
        { cells: ['The bank’s appraisal', 'The project’s cash flow must cover repayment. Above ₹50 lakh, the borrower must also be investment grade on the bank’s internal rating.'] },
        { cells: ['Fee paid by', 'The scheme leaves it to the bank: it may absorb the fee or add it to the borrower’s cost. Ask for this in the sanction letter.'] }] },
    ],
    faqs: [
      { q: 'What is the CGTMSE limit in 2026?', a: `${lakh(TOP.upTo)} for each borrower at a scheduled commercial bank, for guarantees approved from 01-04-2025. It was ₹5 crore before. An NBFC’s cap is ${lakh(capOf('nbfc'))}. For a small finance bank, a regional rural bank or a co-operative bank it is ${lakh(capOf('small'))}.` },
      { q: 'How much is the CGTMSE fee on a ₹40 lakh loan?', a: `The standard rate is ${plain.fee.ratePct.toFixed(2)}%, or ${rs(plain.fee.fee)} in the first year. A woman owner pays ${own.fee.ratePct.toFixed(2)}%, or ${rs(own.fee.fee)}. It falls each year with the loan outstanding.` },
      { q: 'Is GST added to the CGTMSE fee?', a: 'The scheme document of 01-04-2026 says the fee CGTMSE demands from the bank includes GST. A bank that passes the fee on should show the amount it recovers, so compare that line with the slab.' },
      { q: 'Does a bank have to give a loan under CGTMSE?', a: 'No. The guarantee lowers the bank’s loss on a failed loan, but the bank decides whether the business can repay. A project with a weak DSCR can still be refused.' },
      { q: 'Can part of a loan be backed by property and the rest by CGTMSE?', a: 'Yes. The scheme calls it hybrid security: the bank takes collateral for one part and the guarantee covers the rest, within the same ceiling.' },
    ],
    next: { head: 'A project report with the guarantee fee counted', text: 'The project report adds the fee to each year’s costs and shows the DSCR after it.', cta: 'Prepare the project report', href: reportHref('cgtmse', '') },
    proof: ['The fee each year', 'Fee concessions'],
    source: 'Ceiling and slabs: CGTMSE Circular 251/2024-25 of 18-03-2025, in force from 01-04-2025. Bank caps, cover, claims and GST: the Credit Guarantee Scheme for banks (CGS-I) as updated on 01-04-2026, paras 4, 8 and 9. NBFC cap: CGTMSE’s scheme for NBFCs (CGS-II). Small enterprise: Ministry of MSME notification S.O. 1364(E) of 21-03-2025. Read on 29-12-2026. The bank decides on each loan.',
    cites: [{ text: 'CGTMSE: schemes, circulars and fee structure', href: 'https://www.cgtmse.in/' }],
  };
}

/* PMEGP ------------------------------------------------------------------------------------------------------------- */
const pmegpStart = () => ({ cost: Math.round(caseReport(CASES.pmegp).exact.scheme!.cost), activity: 'manufacturing', category: 'special', area: 'rural', rate: 10.5, years: 6 });
export const pmegpProps = () => ({ start: pmegpStart(), base: baseOf('pmegp', ['machinery', 'building', 'loan', 'rate', 'tenure', 'category', 'area', 'activity']), holiday: holidayOf('pmegp') });

function pmegp(): RulePage {
  const c = pmegpStart(), at = (category: 'general' | 'special', area: 'urban' | 'rural') => must(pmegpBench(c.cost, category, area, 'manufacturing', c.rate, c.years), 'a PMEGP row');
  const own = at('special', 'rural'), s = R.pmegp.second, { exact } = caseReport(CASES.pmegp), asked = Math.round(exact.scheme!.sanctioned),
    line = (id: string) => Math.round(must(exact.cost.find((x) => x.id === id), `the unit’s ${id}`).amount), most = PMEGP.ceiling, old = { manufacturing: 2500000, service: 1000000 };
  const rows = ([['general', 'urban', 'General, urban'], ['general', 'rural', 'General, rural'], ['special', 'urban', 'Special, urban'], ['special', 'rural', 'Special, rural']] as const).map(([category, area, name]): Row => {
    const x = at(category, area).split;
    return { cells: [name, fig(x.own), fig(x.margin), fig(x.repaid)], snap: { key: `${category}-${area}`, set: { category, area } } };
  });
  return {
    path: '/project-report/pmegp/',
    answer: `PMEGP gives a new unit set up with a bank loan a subsidy of 15% to 35% of the project cost, higher in villages and for women, SC, ST, OBC and other special categories. You bring 10% of the cost, or 5% in a special category, and the bank lends the rest, including the subsidy amount. The eligible cost is limited to ${lakh(most.manufacturing)} in manufacturing and ${lakh(most.service)} in the business or service sector.\n\nThe subsidy never reaches you as cash. The bank holds the subsidy for ${R.pmegp.lockYears} years, charges no interest on an equal part of the loan, and then sets it against what you owe if the unit is running. Your sales must pay the EMIs before and after that. New applications were paused in late December 2026, so check the PMEGP portal before you count on the subsidy.`,
    calc: 'PMEGP calculator: subsidy, own contribution, bank loan and EMI',
    live: 'Change any figure, or the category and area. The subsidy, the loan and the EMI update as you type.',
    bench: {
      head: 'PMEGP subsidy by category and area', on: 'special-rural',
      text: `One project of ${rs(c.cost)}, split four ways. Rural means outside town limits, as the scheme defines them. Tap a row to load it above.`,
      table: { caption: `A project cost of ${rs(c.cost)} under PMEGP, by category and area`, head: ['Applicant and area', 'Own contribution (₹)', 'Subsidy (₹)', 'Loan left after subsidy (₹)'], rows },
    },
    tables: [
      { id: 'case', head: 'Project cost, bank loan and subsidy', caption: 'A leaf-plate unit under PMEGP, from its cost to the loan it repays', cols: ['Item', 'Amount (₹)'],
        text: `The owner puts in ${rs(c.cost - asked)}, more than the ${PMEGP.ownPct.special}% minimum. So the bank sanctions ${rs(asked)}, less than ${100 - PMEGP.ownPct.special}% of the cost. The subsidy is calculated on the cost, not the loan. The calculator above assumes the minimum ${PMEGP.ownPct.special}%.`,
        rows: [
          { cells: ['Building', fig(line('building'))] },
          { cells: ['Machinery', fig(line('machinery'))] },
          { cells: ['Working capital', fig(line('wc'))] },
          { cells: ['Project cost, without land', fig(c.cost)], kind: 'total' },
          { cells: ['Less own contribution', fig(c.cost - asked)] },
          { cells: ['Bank loan sanctioned', fig(asked)], kind: 'total' },
          { cells: ['Less subsidy, 35% of the cost', fig(own.split.margin)] },
          { cells: ['Loan left after subsidy', fig(asked - Math.round(own.split.margin))], kind: 'total' }],
        note: `The bank holds the subsidy as a deposit for ${R.pmegp.lockYears} years. The deposit earns no interest, and the bank charges none on that part of the loan.` },
      { id: 'second', head: 'New unit and expansion compared', caption: 'PMEGP for a new unit and for the expansion of an existing one', words: true,
        text: 'A unit set up under PMEGP, REGP or Mudra that has repaid its first loan and earns a profit can apply once more, to expand.',
        cols: ['Item', 'New unit', 'Expansion of an existing unit'], rows: [
          { cells: ['Project cost, manufacturing', `Up to ${rs(most.manufacturing)}`, `Up to ${rs(s.ceiling.manufacturing)}`] },
          { cells: ['Project cost, business or service', `Up to ${rs(most.service)}`, `Up to ${rs(s.ceiling.service)}`] },
          { cells: ['Own contribution', '10%, or 5% in a special category', `${s.ownPct}% for everyone`] },
          { cells: ['Subsidy', '15% or 25% urban, 25% or 35% rural', `${s.subsidyPct}%, or ${s.hillSubsidyPct}% in the North-East and hill States`] }],
        note: `Older pages still show ceilings of ${lakh(old.manufacturing)} and ${lakh(old.service)}. Those applied before the present guidelines.` },
      { id: 'checks', head: 'PMEGP eligibility limits', caption: 'Common reasons a PMEGP loan is reduced or returned', words: true, cols: ['Check', 'Rule'], rows: [
        { cells: ['Fixed capital per worker', `At most ${rs(R.pmegp.perWorker.plains)} for each full-time job, or ${rs(R.pmegp.perWorker.hills)} in the hills. A plant of ₹24,00,000 in the plains needs eight jobs.`] },
        { cells: ['Working capital', `At most ${R.pmegp.wcMostPct.manufacturing}% of the cost in manufacturing and ${R.pmegp.wcMostPct.service}% in the business or service sector. A project with no fixed assets is not eligible.`] },
        { cells: ['Trading', `A sales outlet may be allowed in the North-East, districts affected by left-wing extremism, and the Andaman and Nicobar Islands. Anywhere in India, a shop may be allowed if it is backed by manufacturing or service facilities, or if it sells only khadi and village-industry products from KVIC-certified institutions, or products made by PMEGP units and SFURTI clusters.`] },
        { cells: ['Land', 'Its price is left out of the project cost, so it earns no subsidy.'] },
        { cells: ['Education', `Class VIII is needed above ${rs(R.pmegp.classEightAbove.manufacturing)} in manufacturing and ${rs(R.pmegp.classEightAbove.service)} in service.`] },
        { cells: ['One applicant per family', 'A husband and wife count as one family, and only one of them can apply.'] },
        { cells: ['Udyam registration', 'The subsidy is adjusted against the loan only once the unit is registered and verified.'] }],
        see: { text: '35 businesses checked against the PMEGP list', href: '/project-report/pmegp/list/' } },
    ],
    faqs: [
      { q: 'Is PMEGP open for new applications in December 2026?', a: 'No. New applications were paused when checked in late December 2026. Check pmegp.msme.gov.in, the PMEGP 2.0 portal launched in June 2026, and kviconline.gov.in before you budget for the subsidy.' },
      { q: 'How much subsidy does a woman in a village get?', a: `35% of the project cost. On ${rs(c.cost)} that is ${rs(own.split.margin)}, against ${rs(at('general', 'urban').split.margin)} for a general applicant in a town.` },
      { q: 'When is the PMEGP subsidy paid?', a: `It goes to the bank, not the owner. The bank keeps it as a deposit for ${R.pmegp.lockYears} years and then sets it against the loan, if the unit is running.` },
      { q: 'What is the EMI after the PMEGP subsidy?', a: `On ${rs(c.cost)} for a special category unit in a village, the EMI over 6 years at 10.5% is ${rs(own.emi)}. Without the subsidy it would be ${rs(own.emiWithout)}.` },
      { q: 'Can a project cost more than the PMEGP ceiling?', a: `Yes. A plant of ₹60,00,000 can go ahead, but the subsidy is calculated on ${rs(most.manufacturing)}. The bank decides whether to lend the rest.` },
    ],
    next: { head: 'A PMEGP project report for your own unit', text: 'The project report works out the subsidy, the loan and each year’s DSCR from your machines and sales.', cta: 'Prepare the PMEGP project report', href: reportHref('pmegp', '') },
    proof: ['Sales, profit and DSCR by year'],
    source: 'Rates, ceilings and conditions: the PMEGP guidelines for 2021-22 to 2025-26, Ministry of MSME, as revised by the Office Memorandum of 07-12-2023, read on 28-12-2026. Applications: pmegp.msme.gov.in, the PMEGP 2.0 portal, and KVIC’s kviconline.gov.in.',
    cites: [{ text: 'Ministry of MSME: PMEGP 2.0 portal', href: 'https://pmegp.msme.gov.in/' }, { text: 'KVIC: PMEGP portal', href: 'https://www.kviconline.gov.in/pmegpeportal/' }],
  };
}

/* MSME loan routes -------------------------------------------------------------------------------------------------- */
const msmeStart = () => { const r = caseReport(CASES.msme).printed; return { outlay: Math.round(r.projectCost), own: Math.round(r.projectCost) - 3000000, sector: 'manufacturing', collateral: 'no', rate: 10.25, years: 7 }; };
export const msmeProps = () => ({ start: msmeStart(), base: baseOf('msme', ['machinery', 'building', 'loan', 'rate', 'tenure']), holiday: holidayOf('msme') });

function msme(): RulePage {
  const c = msmeStart(), of = (x: typeof c) => must(loanRoutes(x.outlay, x.own, x.sector as 'manufacturing', x.collateral === 'yes', x.rate, x.years), 'a route row'), own = of(c);
  const cases: [string, string, typeof c][] = [
    ['salon', 'Salon', { ...c, outlay: 800000, own: 200000, sector: 'service' }],
    ['store', 'Hardware store', { ...c, outlay: 2200000, own: 400000, sector: 'trading' }],
    ['box', 'Box plant', c],
    ['mill', 'Mill, on property', { ...c, outlay: 15000000, own: 4000000, collateral: 'yes' }],
    ['plant', 'Large plant', { ...c, outlay: 120000000, own: 30000000 }]];
  const SHORT: Record<string, string> = { mudra: 'Mudra', bankfree: 'Bank’s own', cgtmse: 'CGTMSE', secured: 'Collateral', pmegp: 'PMEGP' };
  return {
    path: '/project-report/msme-loan/',
    answer: `A bank uses a project report to check whether the project can repay its loan. The report therefore sets out the project cost, how much of it is your own money and how much is the loan (the means of finance), and each year’s cash against the instalments due (the DSCR). A DSCR of ${LEVEL.toFixed(2)} means ₹${LEVEL.toFixed(2)} of cash for every ₹1 due, so the instalments can still be paid if sales fall a little.\n\nFor a micro or small enterprise, the loan amount decides the security. Up to ${lakh(R.collateralFree.ceiling)}, RBI does not let banks take collateral. Above that, a CGTMSE guarantee can take its place, up to ${lakh(TOP.upTo)} at a commercial bank, for an annual fee. A loan without that guarantee is usually secured on property.`,
    calc: 'MSME loan calculator: loan needed, route and EMI',
    live: 'Change any figure. The loan, the routes open to it and the EMI update as you type.',
    bench: {
      head: 'Loan route by project size', on: 'box',
      text: 'Five projects, each at 10.25% over 7 years. The loan amount decides the route. Paying more margin money can bring a project under a simpler one. Tap a row to load it above.',
      table: { caption: 'The loan, the EMI and the route for five projects', head: ['Project', 'Loan (₹)', 'EMI (₹)', 'Route'], rows: cases.map(([key, name, x]) => { const r = of(x); return { cells: [name, fig(r.loan), fig(r.emi), SHORT[r.first]], snap: { key, set: x } }; }) },
    },
    tables: [
      { id: 'routes', head: 'Loan limit, security and cost by route', caption: 'Five ways an MSME borrows for a project', words: true, cols: ['Route', 'Largest loan', 'Security', 'Cost beyond interest'], rows: [
        { cells: [ROUTES.mudra.name, `${rs(PLUS.upTo)}; a first loan ${rs(TARUN.upTo)}`, 'Assets bought with the loan', `CGFMU’s fee, ${R.cgfmu.ratePct}% p.a.`] },
        { cells: [ROUTES.bankfree.name, `${rs(R.collateralFree.ceiling)}; a bank may go to ${rs(R.collateralFree.raisedTo)} on a good record`, 'Assets bought with the loan', 'The bank’s processing charge'] },
        { cells: [ROUTES.cgtmse.name, `${rs(TOP.upTo)} at a commercial bank, less at other institutions`, 'Assets bought with the loan, and the guarantee', `${G.slabs[0].ratePct}% to ${TOP.ratePct.toFixed(2)}% p.a.`] },
        { cells: [ROUTES.secured.name, 'Set by the property’s value and the cash flow', 'A mortgage on a house, land or a factory', 'Valuation, legal and stamp charges'] },
        { cells: [ROUTES.pmegp.name, `Project cost of ${rs(PMEGP.ceiling.manufacturing)}, or ${rs(PMEGP.ceiling.service)} in service`, 'Assets bought with the loan', 'None; 15% to 35% of the cost is subsidy'] }],
        note: `RBI bars banks from taking collateral on loans of up to ${lakh(R.collateralFree.ceiling)} to micro and small enterprises, sanctioned or renewed from 01-04-2026.`,
        links: [{ text: 'Mudra levels and EMI', href: '/project-report/mudra/' }, { text: 'CGTMSE cover and fee', href: '/project-report/cgtmse/' }, { text: 'PMEGP subsidy split', href: '/project-report/pmegp/' }] },
      { id: 'file', head: 'Project report, DSCR statement and CMA data', caption: 'The documents a bank asks for, by kind of loan', words: true, cols: ['Document', 'Needed for', 'What it shows'], rows: [
        { cells: ['Project report', 'Every new project', 'Cost, means of finance, sales, profit and cash for each year of the loan'] },
        { cells: ['DSCR statement', 'A term loan', 'Each year’s cash against that year’s interest and principal'] },
        { cells: ['CMA data', 'A working-capital limit, or a running business’s larger loan', 'Past and projected balance sheets, and the limit they support'] }],
        links: [{ text: 'A sample project report, page by page', href: '/project-report/specimen/' }, { text: 'A dairy farm project report', href: '/project-report/dairy-farm/' }, { text: 'DSCR calculator', href: '/dscr/' }, { text: 'CMA data', href: '/cma/' }] },
      { id: 'gaps', head: 'Common reasons a bank returns a project report', caption: 'Mistakes in a project report and how to correct them', words: true, cols: ['Mistake', 'Problem', 'How to fix it'], rows: [
        { cells: ['Margin money not shown', 'Margin money not seen in any bank account', 'Statements or deposits for the whole margin before the first drawal'] },
        { cells: ['No working capital in the cost', 'Machines ready and no cash for stock', 'The first cycle’s stock and wages in the project cost, or a separate limit'] },
        { cells: ['Full sales from the first month', 'A DSCR that no new unit reaches', 'Show capacity use rising over the first years'] },
        { cells: ['Quotations that do not add up', 'Costs that do not match the quotations', 'Dated quotations, with GST, that match the cost table'] }] },
    ],
    faqs: [
      { q: 'What does a project report for a bank loan contain?', a: 'The borrower and the business, the cost of the project and its means of finance, sales and costs by year, profit and loss, balance sheet and cash flow, the DSCR and the repayment schedule.' },
      { q: 'How much margin money does a business loan need?', a: `Banks commonly look for about a quarter of the project cost. For example, a corrugated box unit puts ${rs(c.own)} into a ${rs(c.outlay)} project, which is ${own.ownPct.toFixed(1)}%. PMEGP needs less: 5% or 10%.` },
      { q: 'Can a business get a loan without collateral above ₹20 lakh?', a: `Yes, if the bank takes CGTMSE’s guarantee. For example, a corrugated box unit’s loan of ${rs(own.loan)} is above the ${lakh(R.collateralFree.ceiling)} collateral-free limit, so it needs either collateral or the guarantee.` },
      { q: 'Can a trader get an MSME loan?', a: `Yes. Retail and wholesale traders can borrow under Mudra and under CGTMSE. A trader mainly needs money for stock, so the bank usually gives a cash credit limit and asks for CMA data.` },
      { q: 'What is the EMI on a ₹30 lakh business loan?', a: `At 10.25% over 7 years it is ${rs(own.emi)} per month. Over 5 years it is ${rs(must(loanRoutes(c.outlay, c.own, 'manufacturing', false, 10.25, 5), 'the 5-year EMI').emi)}.` },
    ],
    next: { head: 'A project report for your own loan', text: 'Enter the cost, the loan and the sales. The report prepares the statements a bank asks for.', cta: 'Prepare the project report', href: reportHref('msme', '') },
    proof: ['Cost and finance', 'Sales, profit and DSCR by year'],
    source: 'Collateral: RBI’s Lending to MSME Sector (Amendment) Directions, 2026, dated 09-02-2026, para 4.1. CGTMSE: its scheme for banks as updated on 01-04-2026. PMEGP: the guidelines as revised on 07-12-2023. Read on 28-12-2026. Each bank sets its own margin and may ask for more.',
    cites: [{ text: 'RBI: Lending to MSME Sector (Amendment) Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13290' }],
  };
}

/* Term loan --------------------------------------------------------------------------------------------------------- */
const TL_START = { amount: EMI_CASE.amount, rate: EMI_CASE.ratePct, years: EMI_CASE.years, holiday: 6, treat: 'paid' };
/** The year's cash for the loan in the case, the same in every row, so that only the moratorium moves the DSCR. */
export const TL_CASH = 690000;
export const termProps = () => ({ start: TL_START });

/** The rules both loan pages quote: the Key Facts Statement and early repayment. */
const KFS = R.termLoan.keyFacts;
const LOAN_SOURCE = 'Key Facts Statement: RBI’s circular of 15-04-2024 (RBI/2024-25/18). Prepayment: RBI’s Pre-payment Charges on Loans Directions, 2025, of 02-07-2025 (RBI/2025-26/64). Both are now paras 348 and 353 of RBI’s Responsible Business Conduct Directions, 2025, for commercial banks (RBI/2025-26/170), as updated on 01-10-2026. Read on 29-12-2026.';
const LOAN_CITES = [
  { text: 'RBI: Key Facts Statement for loans and advances', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663' },
  { text: 'RBI: Pre-payment Charges on Loans Directions, 2025', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12878' },
  { text: 'RBI: Commercial Banks – Responsible Business Conduct Directions, 2025', href: 'https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13140' },
];
function termLoan(): RulePage {
  const at = (holiday: number, treat: Treat) => must(moratoriumCost({ amount: TL_START.amount, ratePct: TL_START.rate, months: TL_START.years * 12, holiday, treat }), 'a moratorium row');
  const cases: [string, string, number, Treat][] = [['none', 'None', 0, 'paid'], ['6-paid', '6, interest paid', 6, 'paid'], ['6-added', '6, interest added', 6, 'added'], ['12-paid', '12, interest paid', 12, 'paid'], ['12-added', '12, interest added', 12, 'added']];
  const none = at(0, 'paid'), six = at(6, 'paid'), added = at(6, 'added'), year = at(12, 'added'), dscr = (due: number) => (due ? two(TL_CASH / due) : 'None due');
  return {
    path: '/repayment-schedule/term-loan-emi/',
    answer: 'The EMI on a term loan depends on the amount, the interest rate and the number of months left to repay. A larger loan or a higher rate raises it. More months lower it, because the principal is spread over more instalments, but you pay interest for longer.\n\nA moratorium is a period when you repay no principal. Interest still runs: you either pay it every month or it is added to the loan. If the final due date does not move, fewer months are left to repay the loan and each EMI is higher. Banks therefore look closely at the first full year after the moratorium, when the full EMIs begin and the business may still be building its sales.',
    calc: 'Term loan calculator: EMI, moratorium and yearly schedule',
    live: 'Change any figure, or move the moratorium. The EMI, the extra interest and the yearly split update as you type.',
    bench: {
      head: 'EMI and interest by length of moratorium', on: '6-paid',
      text: `The same ${rs(TL_START.amount)} at ${TL_START.rate}%, repaid within ${TL_START.years} years in every row. Tap a row to load it above.`,
      table: { caption: 'EMI and total interest in five moratorium cases', head: ['Moratorium (months)', 'EMI (₹)', 'Total interest (₹)', 'Extra interest (₹)'], rows: cases.map(([key, name, holiday, treat]) => { const m = at(holiday, treat); return { cells: [name, fig(m.emi), fig(m.interest), m.extraInterest ? fig(m.extraInterest) : '0'], snap: { key, set: { holiday, treat } } }; }) },
    },
    tables: [
      { id: 'first-year', head: 'DSCR in the moratorium year and the year after', caption: 'Debt service and DSCR in the first two years, by moratorium',
        text: `A moratorium makes repayment look easier in the first year than in later years. The business has ${rs(TL_CASH)} per year available for repayment. DSCR is that cash divided by the year’s payments. With 6 months’ interest added to the loan, the DSCR is ${dscr(added.firstYear)} in the first year and ${dscr(added.secondYear)} in the second, when all twelve EMIs fall due. So a bank checks the second year too.`,
        cols: ['Moratorium (months)', 'Due in year 1 (₹)', 'DSCR, year 1', 'Due in year 2 (₹)', 'DSCR, year 2'], rows: cases.map(([, name, holiday, treat]) => { const m = at(holiday, treat); return { cells: [name, fig(m.firstYear), dscr(m.firstYear), fig(m.secondYear), dscr(m.secondYear)] }; }),
        note: `Banks commonly ask for at least ${two(LEVEL)} in the weakest year.` },
      { id: 'treatment', head: 'Interest paid monthly or added to the loan', caption: 'Two ways a bank treats interest in the moratorium', words: true, cols: ['Item', 'Paid monthly', 'Added to the loan'], rows: [
        { cells: ['Cash paid during the moratorium', 'The interest leaves the bank account each month, before sales begin.', 'Nothing is paid.'] },
        { cells: ['Loan balance at the first EMI', `Still ${rs(TL_START.amount)}`, `${rs(added.base)} after 6 months, with interest charged on interest`] },
        { cells: ['Project report', 'Include this interest in the cost of project and show how it will be paid.', 'It joins the project cost as interest during construction, and the sanctioned amount must include it.'] }] },
      { id: 'sanction', head: 'Sanction letter conditions that change the schedule', caption: 'Conditions to check in a term loan’s sanction letter', words: true, cols: ['Condition', 'What to look for'], rows: [
        { cells: ['Tenure', `Whether the tenure includes the moratorium. A 7-year tenure that includes 6 months has ${six.instalments} EMIs; if the 6 months are extra, ${none.instalments}.`] },
        { cells: ['Key Facts Statement', `RBI requires one for every MSME term loan from 01-10-2024. It gives the yearly cost with charges and the full repayment schedule. Its terms stay open to you for at least ${KFS.validDays} working days.`] },
        { cells: ['Prepayment', 'On floating-rate loans to micro and small enterprises from 01-01-2026, most commercial banks are barred from charging for early repayment.'] },
        { cells: ['Rate reset', 'When a floating rate moves, the bank changes the EMI or the number of EMIs. Ask which, and ask for a fresh schedule.'] }],
        links: [{ text: 'Business loan EMI at five rates', href: '/repayment-schedule/business-loan-emi/' }, { text: 'DSCR calculator', href: '/dscr/' }] },
    ],
    faqs: [
      { q: 'How is a loan repayment schedule calculated?', a: `Each month’s interest is the balance multiplied by the yearly rate and divided by 12; the rest of the EMI repays principal. In the first month of ${rs(TL_START.amount)} at ${TL_START.rate}%, interest is ${rs(TL_START.amount * TL_START.rate / 1200)} of the ${rs(none.emi)}.` },
      { q: 'Does a moratorium reduce the cost of a loan?', a: `No. Six months with interest paid adds ${rs(six.extraInterest)} to the total, and six months with interest added to the loan adds ${rs(added.extraInterest)}.` },
      { q: 'How much does the EMI rise after a 12-month moratorium?', a: `On this loan it goes from ${rs(none.emi)} to ${rs(year.emi)} if a year’s interest is added, because the loan grows to ${rs(year.base)} and is repaid in ${year.instalments} months.` },
      { q: 'What is the total interest on a ₹25 lakh loan for 7 years?', a: `At ${TL_START.rate}% it is ${rs(none.interest)} with no moratorium. Most of it falls in the early years, when the balance is highest.` },
      { q: 'Is a repayment schedule needed for a bank loan application?', a: 'Yes, for a term loan. The yearly interest goes into the projected profit and loss, and the principal goes into the DSCR, so the schedule, the profit and loss and the DSCR must match.' },
    ],
    next: { head: 'A repayment schedule for your own loan', text: 'Month by month, with a moratorium, a step-up, a rate change or a prepayment, as a PDF or Excel file.', cta: 'Open the full repayment schedule', href: scheduleHref({ amount: TL_START.amount, rate: TL_START.rate, tenure: TL_START.years * 12, holiday: TL_START.holiday, treat: 'paid' }) },
    proof: ['EMI and interest by tenure'],
    source: LOAN_SOURCE,
    cites: LOAN_CITES,
  };
}

/* Business loan EMI ------------------------------------------------------------------------------------------------- */
const BL_START = { amount: BIZ_CASE.amount, rate: BIZ_CASE.ratePct, years: BIZ_CASE.years, fee: 2, type: 'floating' };
export const bizProps = () => ({ start: BL_START });
const blOf = (rate: number, years: number, fee = BL_START.fee) => must(loanCost(BL_START.amount, rate, years * 12, fee), 'a business loan row');
const pc = (n: number) => n.toFixed(2);
const span = (years: number) => (years === 1 ? '1 year' : `${years} years`);

function bizEmi(): RulePage {
  const c = BL_START, own = blOf(c.rate, c.years), five = blOf(c.rate, 5), one = blOf(c.rate, 1), bare = blOf(c.rate, c.years, 0), ex = KFS.example, cap = R.termLoan.prepayment.smallLenderCap;
  const cases: [number, number][] = [[12, 3], [c.rate, 1], [c.rate, 2], [c.rate, c.years], [c.rate, 5], [20, 3]];
  const after = must(own.afterYear, 'the balance after a year'), left = own.interest - own.years[0].interest, flat = must(flatLoan(c.amount, 10, c.years * 12), 'the flat-rate loan');
  return {
    path: '/repayment-schedule/business-loan-emi/',
    h1: 'Business loan EMI calculator',
    answer: 'A business loan EMI depends on the loan amount, the interest rate and the tenure. A larger loan or a higher rate raises the EMI. A longer tenure lowers it, but you pay interest for more months, so the loan costs more in total.\n\nThe processing fee is usually deducted before the loan reaches your account, so you receive less cash. You still repay the full sanctioned amount, with interest on all of it. Paying the same EMIs for less cash makes the true yearly cost, the annual percentage rate (APR), higher than the stated interest rate. Compare banks by the APR in each bank’s Key Facts Statement.',
    calc: 'Business loan calculator: EMI, APR and total interest',
    live: 'Change any figure. The EMI, the APR and the yearly split update as you type.',
    bench: {
      head: 'Business loan EMI, interest and APR compared', on: `${c.rate}-${c.years}`,
      text: `Every row is a loan of ${rs(c.amount)} with a ${c.fee}% fee. Tap a row to load it above.`,
      table: { caption: `EMI, total interest and APR on ${rs(c.amount)} at six pairs of rate and tenure`, head: ['Rate and tenure', 'EMI (₹)', 'Total interest (₹)', 'APR (%)'], rows: cases.map(([rate, years]) => { const m = blOf(rate, years); return { cells: [`${rate}%, ${span(years)}`, fig(m.emi), fig(m.interest), pc(m.aprPct)], snap: { key: `${rate}-${years}`, set: { rate, years } } }; }) },
    },
    tables: [
      { id: 'apr', head: 'APR with the processing fee', caption: `APR on a ${c.rate}% loan by processing fee and tenure`,
        text: `Example: a ${c.fee}% processing fee. Of every ${lakh(100000)} sanctioned, the bank keeps ${rs((100000 * c.fee) / 100)} and ${rs(100000 - (100000 * c.fee) / 100)} reaches you, but the EMI is worked out on the full ${lakh(100000)}. So on a loan of ${rs(c.amount)} you receive ${rs(own.received)} and repay ${rs(c.amount)} with interest. A short loan spreads the fee over fewer months, so the fee adds more to its yearly cost.`,
        cols: ['Fee (% of loan)', 'Fee (₹)', 'APR over 1 year (%)', 'APR over 3 years (%)', 'APR over 5 years (%)'], rows: [0, 1, 2, 3].map((f): Row => ({ cells: [String(f), fig(blOf(c.rate, 3, f).fee), ...[1, 3, 5].map((y) => pc(blOf(c.rate, y, f).aprPct))], ...(f === c.fee ? { kind: 'mark' as const } : {}) })),
        note: `Checked against RBI’s own illustration: ${rs(ex.loan)} at ${ex.ratePct}% over ${ex.months} months with ${rs(ex.fees)} of charges has an EMI of ${rs(ex.emi)} and an APR of ${pc(ex.aprPct)}%.` },
      { id: 'kfs', head: 'Key Facts Statement', caption: 'What a bank’s Key Facts Statement must give before a business loan is signed', words: true,
        text: 'Since 01-10-2024 a bank or NBFC must give this statement with every new term loan to a micro, small or medium enterprise. Ask for it before you compare two offers.',
        cols: ['Part', 'Contents'], rows: [
          { cells: ['APR', 'The yearly cost with every charge the bank collects, including insurance and legal charges it passes on.'] },
          { cells: ['Schedule of charges', 'Each fee by name. A charge that is not listed cannot be collected later without your consent.'] },
          { cells: ['Repayment schedule', 'Every instalment, split into interest and principal. It should match the yearly table above.'] },
          { cells: ['Validity', `At least ${KFS.validDays} working days for a loan of 7 days or longer. The bank must honour the terms if you accept in that time.`] }] },
      { id: 'prepay', head: 'Cost of closing the loan early', caption: `Closing the ${rs(c.amount)} loan after one year or two`,
        text: `After a year, ${rs(after.balance)} of the ${rs(c.amount)} is still owed. Repaying it then saves ${rs(left)} of interest. If the agreement allows a prepayment charge, each 1% costs ${rs(after.onePct)}.`,
        cols: ['Closed after (years)', 'Balance to repay (₹)', 'Interest saved (₹)', 'Cost of a 1% charge (₹)'], rows: [1, 2].map((k): Row => ({ cells: [String(k), fig(own.years[k - 1].closing), fig(own.years.slice(k).reduce((t, y) => t + y.interest, 0)), fig(own.years[k - 1].closing / 100)] })) },
      { id: 'charge', head: 'Prepayment charges by type of bank or NBFC', caption: 'Who may charge a micro or small enterprise for early repayment', words: true,
        text: 'RBI’s rule covers floating-rate loans to individuals and to micro and small enterprises for business, sanctioned or renewed from 01-01-2026. It applies whatever money you repay from, and there is no lock-in period.',
        cols: ['Bank, NBFC or loan', 'Prepayment charge'], rows: [
          { cells: ['Commercial banks and the largest NBFCs (Upper Layer)', 'None, whatever the loan amount.'] },
          { cells: ['Small finance banks, regional rural banks, larger co-operative banks and Middle Layer NBFCs', `None on a sanctioned loan of up to ${lakh(cap)}.`] },
          { cells: ['Fixed-rate loans', 'As set out in your loan agreement. The charge must appear in the sanction letter and the Key Facts Statement, or it cannot be collected.'] }],
        links: [{ text: 'Term loan EMI with a moratorium', href: '/repayment-schedule/term-loan-emi/' }, { text: 'MSME loan routes', href: '/project-report/msme-loan/' }] },
    ],
    faqs: [
      { q: 'What is the EMI on a ₹10 lakh business loan for 3 years?', a: `At ${c.rate}% it is ${rs(own.emi)}. At 12% it is ${rs(blOf(12, 3).emi)}, and at 20% it is ${rs(blOf(20, 3).emi)}. The rate depends on the bank, your credit record and the security offered.` },
      { q: 'Is a longer tenure cheaper for a business loan?', a: `The EMI is lower but the loan costs more. Over 5 years the EMI falls from ${rs(own.emi)} to ${rs(five.emi)}, while total interest rises from ${rs(own.interest)} to ${rs(five.interest)}.` },
      { q: 'What is the difference between the interest rate and the APR?', a: `The interest rate sets the EMI. The APR adds the charges and shows them as a yearly rate. With no fee the two are equal, at ${pc(bare.aprPct)}% here; a ${c.fee}% fee makes the APR ${pc(own.aprPct)}% over 3 years and ${pc(one.aprPct)}% over 1 year.` },
      { q: 'What is a flat interest rate on a business loan?', a: `Interest charged on the full loan for the whole tenure, even as you repay it. ${lakh(c.amount)} at a 10% flat rate over 3 years has an EMI of ${rs(flat.emi)}, the same as a loan at ${pc(flat.ratePct)}% on the reducing balance.` },
      { q: 'Can a business loan be taken without collateral?', a: `Yes. From 01-04-2026 a bank may not take collateral on a loan of up to ${lakh(R.collateralFree.ceiling)} to a micro or small enterprise. The bank still checks that the business can pay the EMI.` },
    ],
    next: { head: 'A repayment schedule for your own loan', text: 'Open this loan in the full repayment schedule to add a moratorium, a stepped EMI, a rate change or a prepayment, and download each instalment as a PDF or Excel file.', cta: 'Open the full repayment schedule', href: scheduleHref({ amount: c.amount, rate: c.rate, tenure: c.years * 12, holiday: 0, treat: 'paid' }) },
    proof: ['The EMI at other rates and tenures'],
    source: `${LOAN_SOURCE} Collateral: RBI’s Lending to MSME Sector (Amendment) Directions, 2026, of 09-02-2026 (RBI/2025-26/206), para 4.1.`,
    cites: [...LOAN_CITES, { text: 'RBI: Key Facts Statement and prepayment charges at NBFCs', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12942' }, { text: 'RBI: Lending to MSME Sector (Amendment) Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13290' }],
  };
}

/* PMFME ------------------------------------------------------------------------------------------------------------- */
/** The mango pulp unit's eligible cost: its machinery and the part of the building the scheme counts. */
const pfStart = () => ({ unit: 'unit', cost: Math.round(caseReport(CASES.pmfme).exact.scheme!.base), rate: 10.5, years: 7 });
export const pmfmeProps = () => ({ start: pfStart(), base: baseOf('pmfme', ['machinery', 'building', 'loan', 'rate', 'tenure']), holiday: holidayOf('pmfme') });

function pmfme(): RulePage {
  const c = pfStart(), g = R.pmfmeGroup, at = (unit: PmfmeUnit, cost: number) => must(pmfmeBench(cost, unit, c.rate, c.years), 'a PMFME row'), own = at('unit', c.cost), n = PMFME.intake;
  const start = Math.round(PMFME.ceiling / (PMFME.subsidyPct / 100)), rows: [string, PmfmeUnit, number][] = [['Papad and pickles', 'unit', 600000], ['Flour and spice mill', 'unit', 1200000], ['Bakery', 'unit', 2000000], ['Mango pulp', 'unit', c.cost], ['Group facility', 'group', 20000000]];
  return {
    path: '/project-report/pmfme/',
    h1: 'PMFME subsidy calculator and project report',
    answer: `PMFME is a government scheme that gives an individual micro food processing unit a grant of ${PMFME.subsidyPct}% of its eligible project cost, up to ${lakh(PMFME.ceiling)}. Eligible cost means the machinery and the building work for it. The grant is credit-linked, which means it comes only with a bank loan. The owner brings at least ${PMFME.ownPct}% of the cost, and the bank lends the rest, including the amount the grant will later repay.\n\nThe grant does not reach the owner as cash. The bank keeps it in a separate account for ${PMFME.lockInYears} years and charges no interest on an equal amount of the loan. After ${PMFME.lockInYears} years, if the unit is running and the loan is regular, the grant is set off against the loan. The unit’s sales must pay the EMIs on the remaining loan, so the bank still checks its repayment capacity.`,
    calc: 'PMFME calculator: grant, own contribution, bank loan and EMI',
    live: 'Change any figure, or choose a group facility. The grant, the loan and the EMI update as you type.',
    bench: {
      head: 'PMFME grant for five food businesses', on: 'mango-pulp',
      text: `Each loan is at ${c.rate}% repaid over ${c.years} years. The costs are illustrative for 2026, so use your own quotations. The grant for one unit stops growing once the eligible cost passes ${rs(start)}. Tap a row to load it above.`,
      table: { caption: 'Own contribution, grant and EMI for four food units and one group facility', head: ['Business', 'Eligible cost (₹)', 'Own share (₹)', 'Grant (₹)', 'EMI after grant (₹)'], rows: rows.map(([name, unit, cost]) => { const x = at(unit, cost); return { cells: [name, fig(cost), fig(x.own), fig(x.grant), fig(x.emi)], snap: { key: name.toLowerCase().replace(/ /g, '-'), set: { unit, cost } } }; }) },
    },
    tables: [
      { id: 'loan', head: 'Bank loan and EMI after the grant', caption: 'The mango pulp unit’s loan, before and after the grant', cols: ['Mango pulp unit', 'Amount (₹)'],
        text: `The bank first sanctions a loan that includes the grant amount. When the grant arrives, the bank keeps it in a separate account in the borrower’s name and stops charging interest on that part of the loan. After ${PMFME.lockInYears} years, if the unit is running and the loan is regular, the grant is set off against the loan.`,
        rows: [
          { cells: ['Eligible project cost', fig(c.cost)], kind: 'total' },
          { cells: [`Less own contribution, ${own.ownPct}%`, fig(own.own)] },
          { cells: ['Bank loan sanctioned', fig(own.loan)], kind: 'total' },
          { cells: ['Less grant', fig(own.grant)] },
          { cells: ['Loan left after the grant', fig(own.repaid)], kind: 'total' },
          { cells: ['EMI after the grant', fig(own.emi)] },
          { cells: ['EMI without the grant', fig(own.emiWithout)] }],
        note: 'If the loan turns into an NPA (a bad loan) before then, the bank adjusts the grant against the outstanding amount.' },
      { id: 'group', head: 'Individual units and group facilities', caption: 'PMFME for one food unit and for a group’s shared facility', words: true, cols: ['Item', 'One food unit', 'Group facility'], rows: [
        { cells: ['Who applies', 'A proprietor, firm, company or other owner of a micro food unit; one person per family', 'A farmer producer organisation, self-help group, co-operative or government agency'] },
        { cells: ['Grant', `${PMFME.subsidyPct}%, up to ${rs(PMFME.ceiling)}`, `${g.subsidyPct}%, up to ${lakh(g.ceiling)}`] },
        { cells: ['Own contribution', `At least ${PMFME.ownPct}%`, `At least ${g.ownPct}%`] },
        { cells: ['Items covered', 'The unit’s own machinery and technical civil work', 'Shared processing, storage, packing or testing that other units can also hire'] },
        { cells: ['Seed capital', 'Not available', `${rs(g.seed.member)} for each self-help group member in food processing, up to ${rs(g.seed.federation)} per federation`] }],
        links: [{ text: 'One District One Product', href: '/project-report/odop/' }, { text: 'PMEGP subsidy', href: '/project-report/pmegp/' }] },
    ],
    faqs: [
      { q: 'How much subsidy does PMFME give?', a: `${PMFME.subsidyPct}% of the eligible project cost, up to ${rs(PMFME.ceiling)} for one unit. A cost of ${lakh(1200000)} gets ${rs(at('unit', 1200000).grant)}. Above ${rs(start)} the grant stays at ${rs(PMFME.ceiling)}, however large the project.` },
      { q: 'Is PMFME open for applications now?', a: `The ministry extended it to 31-03-2027, or until the next scheme is approved if that comes first. PMFME can spend only this year’s budget. On 14-12-2026 the portal showed ${inr(n.proposals)} proposals and ${inr(n.sanctioned)} sanctions. Check pmfme.mofpi.gov.in and your bank before you count on the grant.` },
      { q: 'Does PMFME cover land or working capital?', a: `No. The grant counts machinery and technical civil work, with the building limited to ${PMFME.civilMaxPct}% of the eligible cost. Land, a rented shed and working capital are left out, though a bank can lend for working capital separately.` },
      { q: 'Can a new food business apply for PMFME?', a: 'The ministry’s answers of 09-09-2025 say new and existing units can both apply, with any food product. The 2020 guidelines limited new units to the district’s chosen product, so confirm with the district resource person before you prepare the report.' },
      { q: 'Is collateral needed for a PMFME loan?', a: `Not on a loan of up to ${lakh(R.collateralFree.ceiling)} to a micro or small enterprise, under RBI’s rule from 01-04-2026. A larger loan can be covered by a CGTMSE guarantee for an annual fee, if the bank agrees.` },
    ],
    next: { head: 'A PMFME project report for your own unit', text: 'The grant, the loan, five or more years of profit and the DSCR, worked out from your machinery, building and sales.', cta: 'Build the full project report', href: reportHref('pmfme', '') },
    proof: ['The grant', 'The conditions'],
    source: 'PMFME: the scheme guidelines of the Ministry of Food Processing Industries, paras 4.1 (grant), 6.1 and 6.2 (group facilities) and 13.4 (how the bank holds the grant); its FAQ of 09-09-2025; its release of 29-01-2026 (PIB PRID 2220061) for the group limit and the seed capital; and its O.M. of 30-09-2026 for the closing date. Collateral: RBI/2025-26/206 of 09-02-2026, para 4.1. Read on 29-12-2026.',
    cites: [{ text: 'PMFME portal: apply and check the scheme’s status', href: 'https://pmfme.mofpi.gov.in/' }, { text: 'Ministry of Food Processing Industries: PMFME guidelines', href: 'https://pmfme.mofpi.gov.in/pmfme/newsletters/docs/SchemeGuidelines.pdf' }, { text: 'PIB, 29-01-2026: PMFME grant, group facility and seed capital', href: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2220061' }, { text: 'RBI: Lending to MSME Sector (Amendment) Directions, 2026', href: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13290' }],
  };
}

export const schemePages = (): RulePage[] => [mudra(), cgtmse(), pmegp(), msme(), termLoan(), bizEmi(), pmfme()];
