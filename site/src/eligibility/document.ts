/**
 * The eligibility's paper (ELIG1): what a borrower hands a lender or a DSA before applying, as PDF, Excel and Word
 * (doc/doc.ts). It words the engine's figures and works out none (rule 12).
 */
import type { Doc, Part } from '../doc/doc';
import { SITE_NAME } from '../site';
import { lakhCrore, rs } from '../../../engine/util';
import { ELIG_DATA, loanRule, type EligInput, type Eligibility } from '../../../engine/eligibility';
import { MISSING, PER, noRoomLine, noTenureLine, pct, tenureWhy } from './words';

const dmy = (iso: string) => iso.split('-').reverse().join('-');

export function eligibilityDoc(i: EligInput, e: Eligibility, today: string): Doc | undefined {
  if (e.counted === undefined) return undefined;
  const loan = i.loan ? loanRule(i.loan).label : 'Loan';
  const head: Part = { name: 'Eligibility', blocks: [
    { kind: 'title', text: `${loan}: eligibility from income`, sub: `Prepared on ${dmy(today)}` },
    ...(e.missing.length ? [{ kind: 'box' as const, title: 'Provisional: still to give', items: e.missing.map((m) => MISSING[m]) }] : []),
    { kind: 'figures', items: [
      ...(e.largest !== undefined ? [{ label: 'The largest loan', value: rs(e.largest), note: lakhCrore(e.largest) }] : []),
      ...(e.largestEmi !== undefined ? [{ label: 'Its EMI a month', value: rs(e.largestEmi), note: `${e.tenure!.years} years at ${i.ratePct}%` }] : []),
      { label: 'Income a lender counts, a month', value: rs(e.counted) },
      { label: 'Room for the new EMI, a month', value: rs(e.room!), note: `${pct(e.foirPct!)} of the income counted${e.running ? `, less ${rs(e.running)} of running EMIs` : ''}` },
    ] },
    ...(e.noTenure ? [{ kind: 'text' as const, text: noTenureLine(e, loan.toLowerCase()) }] : e.noRoom ? [{ kind: 'text' as const, text: noRoomLine(e) }] : []),
    ...(e.wanted ? [{ kind: 'text' as const, text: e.wanted.fits
      ? `The loan wanted, ${rs(e.wanted.amount)}, fits: its EMI of ${rs(e.wanted.emi)} leaves ${rs(e.wanted.spare)} a month of the room.`
      : `The loan wanted, ${rs(e.wanted.amount)}, needs an EMI of ${rs(e.wanted.emi)}: a lender would need to count ${rs(e.wanted.incomeNeeded)} of income a month, ${rs(e.wanted.more)} more than now.` }] : []),
  ] };
  const income: Part = { name: 'Income', flow: true, blocks: [
    { kind: 'heading', text: 'The income, and how much of each a lender counts' },
    { kind: 'table', table: { columns: [{ label: 'Income', wrap: 28 }, { label: 'As given' }, { label: 'A month' }, { label: 'Counted' }, { label: 'Counted a month' }],
      rows: [...e.lines.map((l) => ({ cells: [{ text: l.label }, { text: `${rs(l.amount)} ${PER[l.period]}`, figure: { value: l.amount, kind: 'amount' as const, decimals: 0 } },
        { text: rs(l.monthly), figure: { value: l.monthly, kind: 'amount' as const, decimals: 0 } }, { text: pct(l.share) },
        { text: rs(l.counted), figure: { value: l.counted, kind: 'amount' as const, decimals: 0 } }] })),
      { kind: 'total' as const, cells: [{ text: 'Income counted' }, { text: '' }, { text: '' }, { text: '' }, { text: rs(e.counted), figure: { value: e.counted, kind: 'amount' as const, decimals: 0 } }] }] } },
    { kind: 'heading', text: 'How the loan is worked out' },
    { kind: 'pairs', pairs: [
      ['Share of income for all EMIs (FOIR)', `${pct(e.foirPct!)}: ${rs(e.cap!)} a month`],
      ['Running EMIs', e.running === undefined ? 'Not given yet' : rs(e.running)],
      ['Room for the new EMI', rs(e.room!)],
      ...(e.tenure ? [['Tenure', `${e.tenure.years} years: ${tenureWhy(e)}`] as [string, string]] : []),
      ...(i.ratePct !== undefined ? [['Rate of interest', `${i.ratePct}% a year, reducing balance, monthly rests`] as [string, string]] : []),
      ...(e.largest !== undefined ? [['The largest loan', `The loan whose EMI fits the room over the tenure, rounded down to the thousand: ${rs(e.largest)}`] as [string, string]] : []),
    ] },
    { kind: 'text', small: true, text: `The levels (the FOIR, the share of each income counted, the age at the loan's end) are planning levels as of ${dmy(ELIG_DATA.date)}, not any lender's policy; each lender sets its own and reads the documents behind each income. Every figure is worked out twice. An estimate, not an offer of a loan.` },
  ] };
  return {
    title: `${loan} eligibility`, header: `${loan} eligibility`, ...(e.provisional ? { mark: 'Provisional' } : {}),
    footer: `Made with ${SITE_NAME} on ${dmy(today)} from the figures entered; every figure worked out twice.`,
    creator: SITE_NAME, parts: [head, income],
  };
}
