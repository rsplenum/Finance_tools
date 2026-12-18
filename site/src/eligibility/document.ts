/**
 * The eligibility's paper (ELIG1, ELIG3): what a borrower hands a lender or a DSA before applying, as PDF, Excel and Word
 * (doc/doc.ts). It words the engine's figures and works out none (rule 12): the largest loan and the limits on it, each
 * tier's months, EMI and whose income pays it (one head row), the loan's ways side by side, what we asked, each income and
 * what counts of it, the room month by month, and every working line, the page's own (`working` in words.ts).
 */
import { briefed } from '../doc/brief';
import { dmy } from '../dates';
import type { Block, Cell, Doc, Part } from '../doc/doc';
import { inShort } from '../doc/doc';
import { SITE_NAME } from '../site';
import { lakhCrore, rs } from '../../../engine/util';
import { ELIG_DATA, WAYS, WAY_RULES, askedPlans, loanRule, questions, wayRows, type EligInput, type Eligibility, type Way } from '../../../engine/eligibility';
import { D, applicantsOf, shown, stepName } from './ask';
import { PLAN_NAME, planLine, growsShort, growsWords, vsEmiWords, bulletNotes, repayPlan, missingWord, NO_INCOME_LINE, nothingLine, PER, WAY_HOW, booksYear, interestWords, WAY_NAME, lineWhy, noRoomLine, noTenureLine, pct, span, whose, working, endsLine, tierWhere, costColumns, emiWords, mapLine, rowName } from './words';

/** The fact each way asks, from the data. */
const ASKS = Object.fromEntries(WAY_RULES.map((w) => [w.id, w.asks ?? undefined])) as Partial<Record<string, keyof EligInput>>;
/** The fact each way needs, named where it was not given (COPY3, P1-13). */
const FACT: Record<string, string> = { step: 'The yearly step-up', down: 'The yearly step-down', balloon: 'The share left to the end', bullet: 'The sum repaid at the end' };
/** The ways the loan allows that need a fact not given, or add nothing here: named on the paper, under the ways worked. */
function missingWays(i: EligInput, e: Eligibility) {
  return WAYS.filter((id) => !e.ways[id] && id !== 'retire' && id !== 'ends' && (!i.loan || (loanRule(i.loan).ways as string[]).includes(id)));
}
/** An income's name and, when given, where it comes from (EL-19, ELIG15): the sheet's "Source", never read by the maths. */
const sourced = (i: EligInput, l: Eligibility['lines'][number]) => { const s = l.line !== undefined ? i.applicants[l.who - 1]?.incomes[l.line]?.source?.trim() : undefined; return s ? `${l.label}: ${s}` : l.label; };
const money = (n: number): Cell => ({ text: rs(n), figure: { value: n, kind: 'amount', decimals: 0 } });

/** What is paid and when, the page's plan (`repayPlan`, EL-15): till possession, each EMI with the income paying it, each
 * lump sum in its month. The figure stays a number for the Excel copy; its words say a month or at once. */
function tierTable(w: Way, e: Eligibility, applicants: number): Block {
  const rows = repayPlan(w, e, applicants).map((p) => ({ cells: [
    { text: p.kind === 'hold' ? 'To possession' : p.kind === 'lump' ? 'Lump sum' : w.retire ? (p.tier ? 'EMI from the pension' : 'EMI to retirement') : w.tiers.length > 1 ? `Tier ${(p.tier ?? 0) + 1}` : 'EMI' },
    { text: p.from === p.to ? `${p.from}` : `${p.from} to ${p.to}` },
    p.amount === undefined ? { text: p.pay } : { text: p.pay, figure: { value: p.amount, kind: 'amount' as const, decimals: 0 } },
    { text: p.note }] as Cell[] }));
  return { kind: 'table', table: { columns: [{ label: '' }, { label: 'Months' }, { label: 'Pays', wrap: 10 }, { label: 'What it is', wrap: 48 }], rows } };
}

/** The loan asked and its plans (UX-22.10, EL-21; ELIG15): one EMI and the tiers held for the least interest or the
 * lowest first EMI, judged on the first EMI and the interest in all, the one picked under "what matters most" marked, as
 * the page's table (`AskedPlansTable`). Then the picked plan's tiers against their room, what it costs against one EMI,
 * its line on the most interest, and a balance that grows at first. Every figure and mark the engine's (`askedPlans`). */
function askedPlansBlocks(i: EligInput, e: Eligibility): Block[] {
  const p = askedPlans(e, i.matters), w = e.wanted;
  if (!p || !w || p.plans.length < 2) return [];
  const { plans, pick } = p, picked = i.matters && i.matters !== 'loan';
  const marks = (x: typeof pick) => [x.key === pick.key ? (picked ? 'Picked' : 'Shown') : '', x.least ? 'Least interest' : '', x.lowest ? 'Lowest first EMI' : '', x.most ? 'Most interest' : '', x.grows ? growsShort(x.grows) : ''].filter(Boolean).join('. ');
  return [
    { kind: 'heading', text: `The ${rs(w.amount)} wanted: ${i.matters === 'interest' ? 'at the least interest' : i.matters === 'first' ? 'at the lowest first EMI' : 'its plans'}` },
    { kind: 'table', table: { columns: [{ label: 'Plan', wrap: 26 }, { label: 'Over' }, { label: 'First EMI' }, { label: 'Interest in all' }, { label: '', wrap: 34 }],
      rows: plans.map((x) => ({ cells: [{ text: PLAN_NAME[x.key] }, { text: span(x.months) }, money(x.first), money(x.interest), { text: marks(x) }] as Cell[] })) } },
    ...(pick.tiers ? [{ kind: 'table' as const, table: { columns: [{ label: `${PLAN_NAME[pick.key]}: months` }, { label: 'EMI' }, { label: 'Room' }],
      rows: pick.tiers.map((t) => ({ cells: [{ text: `${t.from} to ${t.to}` }, money(t.emi), money(t.room)] as Cell[] })) } }] : []),
    ...(!pick.tiers && pick.key !== 'emi' ? [{ kind: 'text' as const, text: `${PLAN_NAME[pick.key]}: ${planLine(pick).replace(/^./, (c) => c.toLowerCase())}.` }] : []),
    ...(pick.atRetire !== undefined ? [{ kind: 'text' as const, text: `${rs(pick.atRetire)} repaid at retirement from the benefits.` }] : []),
    ...(pick.key !== 'emi' ? [{ kind: 'text' as const, text: `${vsEmiWords(pick.vsEmi, plans[0].months)}.${pick.most ? ' This plan costs the most interest.' : ''}` }] : []),
    ...(pick.grows ? [{ kind: 'text' as const, text: `${growsWords(pick.grows)}.` }] : []),
    ...(plans.some((x) => x.key === 'leastInterest' || x.key === 'firstLow') ? [{ kind: 'text' as const, small: true, text: 'Tiers, repaid early: the earlier tiers pay all their surplus, so it is repaid sooner. Tiers, lowest first EMI: the later tiers pay all the surplus the income leaves them. Each tier’s EMI within its surplus.' }] : []),
    ...(plans.some((x) => !['emi', 'leastInterest', 'firstLow'].includes(x.key)) ? [{ kind: 'text' as const, small: true, text: 'Each other way repays the same loan by its own rule, as in the ways above.' }] : []),
  ];
}

/** The limits on the loan, each a row, the one that holds it named: what the income carries, what the property allows, what is wanted. */
function limits(i: EligInput, e: Eligibility, main: Way): Block[] {
  const cap = e.cap, byIncome = e.limit === 'property' ? e.carries : main.largest;
  const rows = [
    ...(byIncome !== undefined ? [{ cells: [{ text: 'What the income supports' }, money(byIncome), { text: e.limit === 'property' ? '' : 'Sets the limit' }] }] : []),
    ...(cap ? [{ cells: [{ text: `What the property allows: ${cap.sets === 'rbi' && cap.rbi ? `RBI’s ${cap.rbi.pct}%` : `${100 - cap.marginPct}%`} of ${rs(cap.cost)}` }, money(cap.amount), { text: e.limit === 'property' ? 'Sets the limit' : '' }] }] : []),
    ...(e.wanted ? [{ cells: [{ text: 'The loan wanted' }, money(e.wanted.amount), { text: e.wanted.fits ? 'Fits' : 'Does not fit' }] }] : []),
  ];
  return rows.length > 1 ? [{ kind: 'heading', text: 'The limits on the loan' }, { kind: 'table', table: { columns: [{ label: 'Limit', wrap: 44 }, { label: 'Amount' }, { label: '' }], rows } }] : [];
}

/** What we asked, in the page's words and order (`questions`, `ask.ts`): a row an answer, the step named on its first. */
function asked(i: EligInput, today: string): string[][] {
  const look = structuredClone(i), many = applicantsOf(i);
  return questions(i).flatMap((st) => st.questions.filter((q) => q.answered).map((q, k) => {
    const d = D(q, look, today);
    // A figure for a named year ("…, FY 2025-26") is that year's: its "a year" said again on each would be noise (REP1).
    const said = shown(d, d.get());
    return [k ? '' : stepName(st, many), d.short, /\bFY \d{4}-\d{2}$/.test(d.short) ? said.replace(/ a year$/, '') : said];
  }));
}

function eligibilityDocWhole(i: EligInput, e: Eligibility, today: string): Doc | undefined {
  if (e.counted === undefined) return undefined;
  const loan = i.loan ? loanRule(i.loan).label : 'Loan', name = loan.toLowerCase(), many = i.applicants.length;
  // ELIG15: a plan picked under "what matters most" leads page 1, as it leads the page; the largest loan stays beside it.
  const plans = askedPlans(e, i.matters), pk = plans && plans.plans.length > 1 && i.matters && i.matters !== 'loan' ? plans.pick : undefined;
  const main = e.main ? e.ways[e.main] : undefined, one = e.ways.emi, tiers = e.ways.tiered, rows = main ? wayRows(e).filter((r) => r.id !== 'ends' || r.main) : [], cost = costColumns(rows);
  const head: Part = { name: 'Eligibility', blocks: [
    { kind: 'title', text: `${loan}: eligibility from income`, sub: `Prepared on ${dmy(today)}${many > 1 ? ` for ${many} applicants` : ''}` },
    ...(e.missing.length ? [{ kind: 'box' as const, title: 'Provisional: still to give', items: e.missing.map((m) => missingWord(m, i.loan)) }] : []),
    { kind: 'figures', items: [
      ...(pk ? [{ label: 'The loan wanted', value: rs(e.wanted!.amount), note: `${i.matters === 'interest' ? 'at the least interest' : 'at the lowest first EMI'}: ${rs(pk.first)} a month first, ${rs(pk.interest)} interest in all` }] : []),
      ...(main ? [{ label: 'The largest loan', value: rs(main.largest), note: `${lakhCrore(main.largest)}, ${main.id === 'tiered' || main.id === 'ends' ? `repaid in ${main.tiers.length} tiers` : main.retire ? 'part repaid at retirement' : 'one EMI'}` }] : []),
      ...(main && !pk ? [{ label: main.id === 'tiered' || main.id === 'ends' ? 'First EMI a month' : main.retire ? 'EMI a month to retirement' : 'Its EMI a month', value: rs(main.first), note: `${span(main.instalments)} at ${i.ratePct}%` }] : []),
      ...(main?.retire ? [{ label: 'Repaid at retirement', value: rs(main.retire.prepaid), note: `${pct(main.retire.sharePct)} of the balance, from the benefits` },
        { label: 'EMI a month from the pension', value: rs(main.tiers[1].first), note: `for ${span(main.tiers[1].to - main.tiers[1].from + 1)}` }] : []),
      { label: 'Income a lender counts, a month', value: rs(e.counted), note: e.hold ? 'after possession' : 'in the first month' },
      ...(e.room !== undefined ? [{ label: 'Surplus for the new EMI, a month', value: rs(e.room), note: `after ${rs(e.keep!)} kept${e.running ? ` and ${rs(e.running)} of running EMIs` : ''}` }] : []),
    ] },
    ...(e.nothingCounts ? [{ kind: 'text' as const, text: nothingLine(e) }] : e.noIncome ? [{ kind: 'text' as const, text: NO_INCOME_LINE }] : e.noTenure ? [{ kind: 'text' as const, text: noTenureLine(e) }] : !main && e.noRoom ? [{ kind: 'text' as const, text: noRoomLine(e) }] : []),
    ...(main ? limits(i, e, main) : []),
    ...(main ? [{ kind: 'heading' as const, text: 'What is paid, and when' }, tierTable(main, e, many)] : []),
    ...(main?.grows ? [{ kind: 'text' as const, text: `${growsWords(main.grows)}.` }] : []),
    ...(main?.retire ? [{ kind: 'text' as const, text: `At retirement, month ${main.retire.month}, ${rs(main.retire.balance)} is left. Repaid then: ${rs(main.retire.prepaid)}${main.retire.lump > 0 ? ` = ${rs(main.retire.fromBenefits)} from the retirement benefits + ${rs(main.retire.lump)}, the lump sum of the pension commuted` : ' from the retirement benefits'}${i.benefits ? '' : ': check that the gratuity, provident fund and leave pay expected cover it'}; the EMI is then reset on the rest, ${rs(main.tiers[1].first)} a month from the pension, to month ${main.tiers[1].to}.` }] : []),
    // Lump sums (ELIG7) are rows of the table above; what they leave out is said, as on the page.
    ...bulletNotes(main, e).map((t) => ({ kind: 'text' as const, text: `${t}.` })),
    ...(main?.id === 'tiered' && one ? [{ kind: 'text' as const, text: `One EMI for the whole loan supports ${rs(one.largest)}. Tiers support ${rs(e.more!)} more, ${pct(e.morePct!)}, and cost ${interestWords(e.moreInterest!)} over the loan. Interest: ${rs(one.interest)} with one EMI → ${rs(main.interest)} in tiers.` }] : []),
    ...(main?.id === 'emi' && tiers && e.more && !e.chosen ? [{ kind: 'heading' as const, text: `With tiered repayment you could borrow ${rs(e.more)} more` },
      { kind: 'text' as const, text: `${rs(tiers.largest)} in all, ${pct(e.morePct!)} more than one EMI, over ${span(tiers.months)} in ${tiers.tiers.length} tiers, a new one where ${tierWhere(tiers)}. Each tier’s EMI is the lowest surplus in its months. The interest over the loan: ${rs(one!.interest)} with one EMI → ${rs(tiers.interest)} in tiers, ${interestWords(e.moreInterest!)}.` },
      tierTable(tiers, e, many)] : []),
    // The tiers at a running loan’s end go on the paper only when picked (EL-13, Rahul 01-12-2026: "The tiers with running
    // emi ending dates should go in to report if user chooses it in the options"); their table is then the answer's, above.
    ...(main?.id === 'ends' && e.ends ? [{ kind: 'text' as const, text: endsLine(e)! }] : []),
    // Each way to repay (ELIG8, EL-14), as the page lists them: one table, what each gives and costs against one EMI; the
    // loan and the interest of each drawn on one scale, the answer marked; and the ways another beats on both, named.
    ...(rows.length > 1 ? [{ kind: 'heading' as const, text: 'Each way to repay: what it gives, and what it costs' },
      { kind: 'chart' as const, chart: inShort({ title: 'The largest loan and the interest in all, each way', unit: '', names: ['Largest loan', 'Interest in all'] as [string, string], tightName: 'The answer',
        rows: rows.map((r) => ({ label: rowName(r), values: [r.way.largest, r.way.interest] as [number, number], texts: [rs(r.way.largest), rs(r.way.interest)] as [string, string], tight: r.main })) }) },
      // The ways' names and EMIs share the words' room 30 to 44, so the eight columns fit one page across even with the answer marked;
      // what each gives and costs against one EMI in two signed columns, the scale said once in their heads (INK1b).
      { kind: 'table' as const, table: { key: 0.2,
        columns: [{ label: 'Way', wrap: 30 }, { label: 'Largest loan' }, { label: 'EMI', wrap: 44 }, { label: 'Instalments' }, { label: 'Interest in all' }, { label: 'Repaid in all' }, ...cost.heads],
        rows: [...rows.map((r) => ({ cells: [{ text: `${rowName(r)}${r.main ? ` (the answer${e.chosen ? ', as picked' : ''})` : ''}${r.way.grows && !r.main ? `. ${growsShort(r.way.grows)}` : ''}` }, money(r.way.largest),
          { text: emiWords(r.way) }, { text: String(r.way.instalments), figure: { value: r.way.instalments, kind: 'count', decimals: 0 } }, money(r.way.interest), money(r.repaid), ...cost.cells(r)] as Cell[] })),
          ...missingWays(i, e).map((id) => ({ cells: [{ text: WAY_NAME[id] }, { text: ASKS[id] && i[ASKS[id]!] === undefined ? `${FACT[id] ?? 'Its figure'}: not given` : id === 'step' || id === 'down' ? 'No surplus at that change' : 'Adds nothing here' }, { text: WAY_HOW[id] }, ...Array.from({ length: 5 }, () => ({ text: '' }))] as Cell[] }))],
      } },
      ...(rows.length > 2 ? [{ kind: 'text' as const, text: mapLine(rows) }] : [])] : []),
    ...(e.wanted ? [{ kind: 'text' as const, text: e.wanted.fits
      ? `The loan wanted, ${rs(e.wanted.amount)}, fits inside the ${rs(main!.largest)} ${e.limit === 'property' ? 'the property allows' : 'the income supports'}${main!.id === 'tiered' ? ', repaid in tiers' : ''}.`
      : `The loan wanted, ${rs(e.wanted.amount)}, needs an EMI of ${rs(e.wanted.emi)} over ${span(e.wanted.months - e.hold)}. Income a lender would need to count: ${rs(e.wanted.incomeNeeded)} a month ${e.wanted.more > 0 ? `− ${rs(e.wanted.income)} counted in the month with the lowest surplus = ${rs(e.wanted.more)} more` : `≤ ${rs(e.wanted.income)} counted in the month with the lowest surplus`}.${e.wanted.overCap && e.cap ? ` It is also over the ${rs(e.cap.amount)} the property allows.` : ""}` }] : []),
    ...askedPlansBlocks(i, e),
  ] };
  const income: Part = { name: 'Income', flow: true, blocks: [
    { kind: 'heading', text: 'The income, and how much of each a lender counts' },
    // ELIG10: who each applicant is, as they said it (both optional), and the rule the ticks keep.
    ...i.applicants.flatMap((a, k) => { const who = [a.name?.trim(), a.does?.trim()].filter(Boolean).join(', '); return who ? [{ kind: 'text' as const, text: `${many > 1 ? `Applicant ${k + 1}` : 'The applicant'}: ${who}.` }] : []; }),
    { kind: 'table', table: { columns: [...(many > 1 ? [{ label: 'Applicant' }] : []), { label: 'Income', wrap: 12 }, { label: 'As entered' }, { label: 'A month' }, { label: 'Counted a month' }, { label: 'Why', wrap: 40 }],
      rows: e.lines.map((l) => ({ cells: [...(many > 1 ? [{ text: String(l.who) }] : []), { text: sourced(i, l) }, { text: `${rs(l.amount)} ${PER[l.period]}`, figure: { value: l.amount, kind: 'amount' as const, decimals: 0 } },
        money(l.monthly), money(l.counted), { text: lineWhy(l, booksYear(i)) }] })) } },
    // ELIG23 point 4: a tick only adds this line; an income counts the same without it.
    ...e.lines.filter((l) => l.vouched?.length).map((l) => ({ kind: 'text' as const, small: true, text: `${many > 1 ? `Applicant ${l.who}` : 'The applicant'} states that ${sourced(i, l)} is ${l.vouched!.join(' and ')}.` })),
    ...(e.stretches.length ? [{ kind: 'heading' as const, text: 'The surplus for the new EMI, month by month' }, { kind: 'table' as const, table: {
      columns: [{ label: 'Months' }, { label: 'In hand income' }, { label: 'Kept' }, { label: 'Running EMIs' }, { label: 'Room' }, ...(many > 1 ? [{ label: 'Whose income', wrap: 24 }] : [])],
      rows: e.stretches.map((x) => ({ cells: [{ text: `${Math.max(x.from, e.hold + 1)} to ${x.to}` }, money(x.income), money(x.keep), money(x.running), money(x.room), ...(many > 1 ? [{ text: whose(x.who, many) }] : [])] })),
    } }] : []),
    { kind: 'heading', text: 'How the loan is worked out' },
    { kind: 'list', items: working(i, e, name) },
    ...(i.ratePct !== undefined ? [{ kind: 'text' as const, small: true, text: `Interest at ${i.ratePct}% a year on the reducing balance, worked each month and rounded to the rupee; each EMI rounded up to the rupee, the last one closing the loan.` }] : []),
    { kind: 'text', small: true, text: `The norms are as of ${dmy(ELIG_DATA.date)}. Every figure is worked out twice.` },
  ] };
  const answered = asked(i, i.today ?? today);
  const answers: Part | undefined = answered.length ? { name: 'Asked', flow: true, blocks: [
    { kind: 'heading', text: 'Facts stated by the applicant' },
    { kind: 'table', table: { columns: [{ label: 'Step', wrap: 20 }, { label: 'Asked', wrap: 34 }, { label: 'Answer', wrap: 34 }], rows: answered.map((c) => ({ cells: c.map((text) => ({ text })) })) } },
  ] } : undefined;
  return {
    title: `${loan} eligibility`, header: `${loan} eligibility`, ...(e.provisional ? { mark: 'Provisional' } : {}),
    footer: `Made with ${SITE_NAME} on ${dmy(today)} from the figures entered; every figure worked out twice.`,
    creator: SITE_NAME, parts: answers ? [head, answers, income] : [head, income],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
export const eligibilityDoc = briefed(eligibilityDocWhole);
