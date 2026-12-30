/**
 * The eligibility's paper (ELIG1, ELIG3): what a borrower hands a lender or a DSA before applying, as PDF, Excel and Word
 * (doc/doc.ts). It words the engine's figures and works out none (rule 12): the largest loan and the limits on it, each
 * tier's months, EMI and whose income pays it (one head row), the loan's ways side by side, what we asked, each income and
 * what counts of it, the room month by month, and every working line, the page's own (`working` in words.ts).
 * DESK-ELIG: where the credit officer has a reading of the case (`eligRead`) the paper takes the DSCR statement's front: a
 * cover with the contents, Eligibility at a glance (glance.ts), then numbered chapters, last the documents to submit. A
 * no-cost EMI, a loan sized on its DSCR and a provisional case have none, and keep the paper they had.
 */
import { briefed } from '../doc/brief';
import { issued, preparedLine } from '../doc/voice';
import { PROOFS_NOTE } from '../doc/doc';
import { dmy } from '../dates';
import type { Block, Cell, Doc, Part, Row } from '../doc/doc';
import { inShort } from '../doc/doc';
import { SITE_NAME } from '../site';
import { lakhCrore, rs } from '../../../engine/util';
import { eligDocuments } from '../../../engine/elig-documents';
import { loanName } from '../../../engine/loan-name';
import { eligRead, eligibleRead, type EligRead } from '../../../engine/elig-officer';
import { ELIG_DATA, WAYS, WAY_RULES, askedPlans, loanRule, questions, wayRows, purposeRule, type EligInput, type Eligibility, type Question, type Way } from '../../../engine/eligibility';
import { D, applicantsOf, shown, stepName } from './ask';
import { CHARGES, GAP, OWN, SPARE, amount, eligGlance, emiName, fundedBy, loanWord, mostWord, priceName, rateOf, rateText, ratioName, share } from './glance';
import { tierRows, loanFacts, PLAN_NAME, planLine, growsShort, growsWords, vsEmiWords, bulletNotes, repayPlan, missingWord, NO_INCOME_LINE, nothingLine, PER, booksYear, interestWords, WAY_NAME, lineWhy, noRoomLine, noTenureLine, pct, span, whose, working, endsLine, tierWhere, costColumns, emiWords, mapLine, rowName } from './words';

/** The fact each way asks, from the data. */
const ASKS = Object.fromEntries(WAY_RULES.map((w) => [w.id, w.asks ?? undefined])) as Partial<Record<string, keyof EligInput>>;
/** The ways the loan allows that add nothing here, named under the ways worked; one that needs a fact not given is not named (DESK-ELIG). */
function missingWays(i: EligInput, e: Eligibility) {
  return WAYS.filter((id) => !e.ways[id] && !(ASKS[id] && i[ASKS[id]!] === undefined) && id !== 'retire' && id !== 'ends' && (!i.loan || (loanRule(i.loan).ways as string[]).includes(id)));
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
  return { kind: 'table', table: { columns: [{ label: '' }, { label: 'Months' }, { label: 'Instalment', wrap: 10 }, { label: 'Basis', wrap: 48 }], rows } };
}

/** The loan asked and its plans (UX-22.10, EL-21; ELIG15): one EMI and the tiers held for the least interest or the
 * lowest first EMI, judged on the first EMI and the interest in all, the one picked under "what matters most" marked, as
 * the page's table (`AskedPlansTable`). Then the picked plan's tiers against their room, what it costs against one EMI,
 * its line on the most interest, and a balance that grows at first. Every figure and mark the engine's (`askedPlans`). */
function askedPlansBlocks(i: EligInput, e: Eligibility): Block[] {
  const p = askedPlans(e, i.matters), w = e.wanted;
  if (!p || !w || p.plans.length < 2) return [];
  const { plans, pick } = p, picked = i.matters && i.matters !== 'loan';
  const marks = (x: typeof pick) => [x.key === pick.key ? (picked ? 'Selected' : 'Shown') : '', x.least ? 'Least interest' : '', x.lowest ? 'Lowest first EMI' : '', x.most ? 'Most interest' : '', x.grows ? growsShort(x.grows) : ''].filter(Boolean).join('. ');
  return [
    { kind: 'heading', text: `Loan sought of ${rs(w.amount)}: ${i.matters === 'interest' ? 'least total interest' : i.matters === 'first' ? 'lowest first EMI' : 'repayment options'}` },
    { kind: 'table', table: { columns: [{ label: 'Repayment option', wrap: 26 }, { label: 'Tenure' }, { label: 'First EMI' }, { label: 'Total interest' }, { label: '', wrap: 34 }],
      rows: plans.map((x) => ({ cells: [{ text: PLAN_NAME[x.key] }, { text: span(x.months) }, money(x.first), money(x.interest), { text: marks(x) }] as Cell[] })) } },
    ...(pick.tiers ? [{ kind: 'table' as const, table: { columns: [{ label: `${PLAN_NAME[pick.key]}: months` }, { label: 'EMI' }, { label: 'Surplus' }],
      rows: pick.tiers.map((t) => ({ cells: [{ text: `${t.from} to ${t.to}` }, money(t.emi), money(t.room)] as Cell[] })) } }] : []),
    ...(!pick.tiers && pick.key !== 'emi' ? [{ kind: 'text' as const, text: `${PLAN_NAME[pick.key]}: ${planLine(pick).replace(/^./, (c) => c.toLowerCase())}.` }] : []),
    ...(pick.atRetire !== undefined ? [{ kind: 'text' as const, text: `${rs(pick.atRetire)} repaid from the retirement benefits.` }] : []),
    ...(pick.key !== 'emi' ? [{ kind: 'text' as const, text: `${vsEmiWords(pick.vsEmi, plans[0].months)}.${pick.most ? ' This option has the highest total interest.' : ''}` }] : []),
    ...(pick.grows ? [{ kind: 'text' as const, text: `${growsWords(pick.grows)}.` }] : []),
    ...(plans.some((x) => x.key === 'leastInterest' || x.key === 'firstLow') ? [{ kind: 'text' as const, small: true, text: 'Tiers, early repayment: the earlier tiers apply their whole surplus, so the loan is repaid sooner. Tiers, lowest first EMI: the later tiers apply the whole surplus of their months.' }] : []),
  ];
}

/** The limits on the loan, each a row, the one that holds it named: what the income carries, what the property allows, what is wanted. */
function limits(i: EligInput, e: Eligibility, main: Way, r?: EligRead): Block[] {
  const cap = e.cap, byIncome = r ? r.income : e.limit === 'property' ? e.carries : main.largest, binds = r?.binds ?? (e.limit === 'property' ? 'property' : 'income');
  const least = r && r.ceilings.filter((c) => c.id !== 'own').length > 1;
  const rows: Row[] = [
    ...(byIncome !== undefined ? [{ cells: [{ text: 'Eligibility on income' }, money(byIncome), { text: binds === 'income' ? 'Sets the limit' : '' }] }] : []),
    ...(cap ? [{ cells: [{ text: `Loan-to-value ceiling: ${cap.sets === 'rbi' && cap.rbi ? `RBI’s ${cap.rbi.pct}%` : `${100 - cap.marginPct}%`} of ${rs(cap.cost)}` }, money(cap.amount), { text: binds === 'property' ? 'Sets the limit' : '' }] }] : []),
    ...(r && r.ceilings.some((c) => c.id === 'age') ? [{ cells: [{ text: 'Eligibility on income to the age at maturity' }, money(r.aged), { text: binds === 'age' ? 'Sets the limit' : '' }] }] : []),
    ...(r && least ? [{ kind: 'total' as const, cells: [{ text: 'Maximum eligible loan (lowest of the above)' }, money(r.eligible), { text: '' }] }] : []),
    ...(e.wanted ? [{ cells: [{ text: 'Loan sought' }, money(e.wanted.amount), { text: e.wanted.fits ? 'Within eligibility' : 'Exceeds eligibility' }] }] : []),
  ];
  return rows.length > 1 ? [{ kind: 'heading', text: 'Limits on the loan amount' }, { kind: 'table', table: { columns: [{ label: 'Basis', wrap: 44 }, { label: 'Amount' }, { label: '' }], rows } }] : [];
}

/** What we asked, in the page's words and order (`questions`, `ask.ts`): a row an answer, the step named on its first. */
/** An answer in the applicant's words, as an issued paper states it (Voice 2); a stream's ticks change no count (ELIG23), so the note on them is left out. */
const STATED: [RegExp, string][] = [[/^Just me$/, 'The applicant alone'], [/^(Two|Three|Four) of us$/, '$1 applicants jointly'], [/^You$/, 'Applicant'], [/ · \d+ not counted$/, ''], [/^Loan in mind$/, 'Loan sought'], [/^Renting it out$/, 'Proposed letting'],
  [/^Down payment$/, 'Margin'], [/^My own needs$/, 'Personal needs of the applicant'], [/\ba plot you own$/, 'a plot owned'], [/\byour home$/, 'the home'], [/^Running loans$/, 'Existing loans'], [/^EMIs paid now$/, 'Existing EMIs (monthly)'], [/^All of it$/, 'In full']];
const stated = (s: string) => STATED.reduce((t, [re, to]) => t.replace(re, to), s);
function asked(i: EligInput, e: Eligibility, today: string): string[][] {
  const look = structuredClone(i), many = applicantsOf(i);
  return questions(i).flatMap((st) => { const qs = st.questions.filter((q) => q.answered), text = (q: Question) => { const d = D(q, look, today); return shown(d, d.get()); };
    // An existing loan is one row under its own name (ELIG-BOOST): its EMI, its end and its balance read together.
    return qs.filter((q, n) => (q.id === 'emis' && !!i.loans?.length ? false : q.loan === undefined || qs.findIndex((x) => x.loan === q.loan) === n)).map((q, k) => {
    if (q.loan !== undefined) return [k ? '' : stated(stepName(st, many)), loanName(i.loans, q.loan), loanFacts(i, q.loan, (id) => { const x = qs.find((y) => y.loan === q.loan && y.id === id); return x && text(x); }, e.loans?.some((l) => l.k === q.loan && l.soon), true)];
    const d = D(q, look, today);
    // A figure for a named year ("…, FY 2025-26") is that year's: its "a year" said again on each would be noise (REP1).
    const said = shown(d, d.get());
    return [k ? '' : stated(stepName(st, many)), q.id === 'own' ? OWN : stated(d.short), stated(/\bFY \d{4}-\d{2}$/.test(d.short) ? said.replace(/ (?:a|per) year$/, '') : said)];
  }); }).filter((c) => c[2]);
}

/** The income of the first month to the surplus the EMI is worked on, a line a step (the FOIR's own working). */
function foirWorking(i: EligInput, e: Eligibility, r: EligRead): Block[] {
  if (e.counted === undefined || e.keep === undefined || e.room === undefined) return [];
  const rent = i.loan === 'lrd';
  return [{ kind: 'heading', text: rent ? 'Rent available for the EMI' : 'Income available for the EMI (FOIR)' }, { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Monthly' }], rows: [
    { cells: [{ text: rent ? 'Net rent counted' : 'Net income counted' }, money(e.counted)] },
    { cells: [{ text: `Less: retained${rent ? '' : ' for living expenses'} (${ratioName(i)} norm ${share(r.norm)})` }, money(e.keep)] },
    ...(e.running ? [{ cells: [{ text: 'Less: existing EMIs' }, money(e.running)] }] : []),
    { kind: 'total', cells: [{ text: 'Surplus available for the EMI' }, money(e.room)] },
  ] } }];
}

/** What a home's price allows, by the lender's margin and by RBI's ceiling for the size of loan: the lower of the two. */
function ltvWorking(i: EligInput, e: Eligibility): Block[] {
  const c = e.cap;
  if (!c?.rbi) return [];
  return [{ kind: 'heading', text: 'Loan permitted on the property (LTV)' }, { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Amount' }], rows: [
    { cells: [{ text: `At a margin of ${pct(c.marginPct)} on ${rs(c.cost)}` }, money(c.byMargin)] },
    { cells: [{ text: `By RBI’s ceiling of ${pct(c.rbi.pct)} for this size of loan` }, money(c.rbi.amount)] },
    { kind: 'total', cells: [{ text: 'Loan permitted on the property (lowest of the above)' }, money(c.amount)] },
  ] } }];
}

/** Each existing loan closed before the sanction: its EMI, what closing takes, and the loan the freed EMI then supports. */
function closureBlocks(i: EligInput, r: EligRead): Block[] {
  if (!r.closures.length) return [];
  const paid = r.closures.some((c) => c.balance !== undefined), all = r.closeAll;
  const cells = (name: string, c: { emi: number; balance?: number; eligible: number; unlocks: number }): Cell[] => [{ text: name }, amount(c.emi), ...(paid ? [c.balance === undefined ? { text: 'Not furnished' } : amount(c.balance)] : []), amount(c.eligible), amount(c.unlocks)];
  return [
    { kind: 'text', text: `The ${mostWord(r).toLowerCase()} is ${rs(r.eligible)} with the existing EMIs running. Closure of an existing loan before sanction increases the surplus available for the EMI.` },
    { kind: 'table', table: { unit: 'Amount in rupees', columns: [{ label: 'Loan closed' }, { label: 'EMI (monthly)' }, ...(paid ? [{ label: 'Balance to be repaid' }] : []), { label: 'Eligible loan after closure' }, { label: 'Increase' }], rows: [
      ...r.closures.map((c) => ({ cells: cells(loanName(i.loans, c.k), c) })),
      ...(all && r.closures.length > 1 ? [{ kind: 'total' as const, cells: cells('All existing loans', all) }] : []),
    ] } },
    ...(all?.property ? [{ kind: 'text' as const, small: true, text: 'After closure of every existing loan, the value of the property sets the limit.' }] : []),
  ];
}

/** The rate at present and after each rise: the EMI, its share of the income, the loan then eligible, and the time to
 * repay when the present EMI is held. */
function stressBlocks(i: EligInput, r: EligRead): Block[] {
  const limit = i.loan === 'lrd' ? 'lease' : 'age limit', two = r.loan !== r.eligible, word = loanWord(r);
  const most: Block = { kind: 'table', table: { columns: [{ label: 'Interest rate' }, { label: mostWord(r) }], rows: r.stress.map((s) => ({ cells: [{ text: rateText(s) }, money(s.largest)] })) } };
  return [
    { kind: 'text', text: `Computed on the ${word.toLowerCase()}${two && !r.asked ? ', ' : ' of '}${rs(r.loan)}, repayable over ${span(r.instalments)}${r.stepped ? ', all instalments increased in the same proportion' : ''}.` },
    { kind: 'table', table: { columns: [{ label: 'Interest rate' }, { label: r.stepped ? 'First EMI' : 'EMI' }, { label: `${ratioName(i)} (norm ${share(r.norm)})` }, ...(two ? [] : [{ label: 'Maximum eligible loan' }]), ...(r.stepped ? [] : [{ label: r.months > r.instalments ? 'Tenure at the present EMI, moratorium included' : 'Tenure at the present EMI', wrap: 30 }])], rows: r.stress.map((s) => ({ cells: [
      { text: rateText(s) }, money(s.emi), { text: share(s.foir), ...(Number.isFinite(s.foir) ? { figure: { value: s.foir, kind: 'ratio' as const, decimals: 1 } } : {}) }, ...(two ? [] : [money(s.largest)]),
      ...(r.stepped ? [] : [{ text: s.months === undefined ? 'EMI does not cover interest' : `${span(s.months)}${s.points && s.pastAge ? `, beyond the ${limit}` : ''}` }]),
    ] })) } },
    // The largest loan at each rate is another loan than the one above, so it has a table of its own (UX-115.1).
    ...(two ? [{ kind: 'heading' as const, text: 'Eligible loan at each rate' }, most] : []),
  ];
}

/** The cost and what meets it, each side to its total, the two totals the same figure. */
function fundingBlocks(i: EligInput, r: EligRead): Block[] {
  const f = r.funding;
  if (!f) return [];
  const row = (text: string, n: number): Row => ({ cells: [{ text }, money(n)] });
  return [
    { kind: 'table', table: { columns: [{ label: 'Particulars' }, { label: 'Amount' }], rows: [
      { kind: 'head', cells: [{ text: 'Cost' }] }, row(priceName(i), f.price), ...(f.charges ? [row(CHARGES, f.charges)] : []), { ...row('Total cost to be financed', f.cost), kind: 'total' },
      { kind: 'head', cells: [{ text: 'Means of finance' }] }, row(fundedBy(r, f), f.loan), row(OWN, f.own), ...(f.spare > 0 ? [row(`Less: ${SPARE.replace(/^./, (c) => c.toLowerCase())}`, f.spare)] : []), ...(f.gap > 0 ? [row(GAP, f.gap)] : []),
      { ...row('Total means of finance', f.cost), kind: 'total' },
    ] } },
    ...(f.charges === undefined ? [{ kind: 'text' as const, text: `${CHARGES} are not stated and are not included in the cost.` }] : []),
    ...(r.ownCap !== undefined && r.ownCap < r.loan && f.gap > 0 ? [{ kind: 'text' as const, text: `${f.charges ? 'Net of charges, the' : 'The'} borrower’s contribution of ${rs(f.own)} supports a loan of ${rs(r.ownCap)} at the required margin.` }] : []),
  ];
}

/** The last chapter: the documents each fact of the case calls for, then the signature. */
function papersBlocks(i: EligInput, e: Eligibility, name: string): Block[] {
  return [
    { kind: 'table', table: { columns: [{ label: 'Document', wrap: 40 }, { label: 'Purpose', wrap: 40 }],
      rows: eligDocuments(i, e).groups.flatMap((g): Row[] => [{ kind: 'head', cells: [{ text: g.id === 'identity' && !i.own ? 'Identity' : g.title }] }, ...g.rows.map((r) => ({ cells: [{ text: r.what }, { text: r.why }] }))]) } },
    { kind: 'signature', lines: ['The particulars above are furnished by the applicant; the computation is based on them.', `For ${name || 'the applicant'}`, '', 'Signature', 'Date:', 'Place:'] },
  ];
}

/** What is typed for the cover: whose paper it is, the lender it goes to and who prepared it. All optional. */
export interface EligCover { name?: string; address?: string; bank?: string; by?: string }

function eligibilityDocWhole(i: EligInput, e: Eligibility, today: string, on: EligCover = {}): Doc | undefined {
  if (e.counted === undefined) return undefined;
  const loan = i.loan ? loanRule(i.loan).label : 'Loan', name = loan.toLowerCase(), many = i.applicants.length;
  // ELIG15: a plan picked under "what matters most" leads page 1, as it leads the page; the largest loan stays beside it.
  const plans = askedPlans(e, i.matters), pk = plans && plans.plans.length > 1 && i.matters && i.matters !== 'loan' ? plans.pick : undefined;
  const main = e.main ? e.ways[e.main] : undefined, one = e.ways.emi, tiers = e.ways.tiered, rows = main ? wayRows(e).filter((r) => r.id !== 'ends' || r.main) : [], cost = costColumns(rows);
  const r = eligRead(i, e), glance = eligGlance(i, e);
  const head: Part = { name: 'Eligibility', blocks: [
    { kind: 'title', text: `${loan}: eligibility on income`, sub: `Prepared on ${dmy(today)}${many > 1 ? ` for ${many} applicants` : ''}` },
    ...(e.missing.length ? [{ kind: 'box' as const, title: 'Provisional: particulars awaited', items: e.missing.map((m) => missingWord(m, i.loan)) }] : []),
    { kind: 'figures', items: [
      ...(pk ? [{ label: 'Loan sought', value: rs(e.wanted!.amount), note: `${i.matters === 'interest' ? 'least total interest' : 'lowest first EMI'}: first EMI ${rs(pk.first)} per month, total interest ${rs(pk.interest)}` }] : []),
      ...(main ? [{ label: 'Maximum eligible loan', value: rs(main.largest), note: `${lakhCrore(main.largest)}, ${main.id === 'tiered' || main.id === 'ends' ? `repayable in ${main.tiers.length} tiers` : main.retire ? 'part repayable at retirement' : 'single EMI'}` }] : []),
      ...(main && !pk ? [{ label: main.id === 'tiered' || main.id === 'ends' ? 'First EMI (monthly)' : main.retire ? 'EMI to retirement (monthly)' : 'EMI (monthly)', value: rs(main.first), note: `${span(main.instalments)} at ${i.ratePct}%` }] : []),
      ...(main?.retire ? [{ label: 'Repayable at retirement', value: rs(main.retire.prepaid), note: `${pct(main.retire.sharePct)} of the balance, from the retirement benefits` },
        { label: 'EMI from pension (monthly)', value: rs(main.tiers[1].first), note: `for ${span(main.tiers[1].to - main.tiers[1].from + 1)}` }] : []),
      { label: 'Income counted (monthly)', value: rs(e.counted), note: e.hold ? 'after possession' : 'in the first month' },
      ...(e.room !== undefined ? [{ label: 'Surplus available for the EMI (monthly)', value: rs(e.room), note: `after ${rs(e.keep!)} retained${e.running ? ` and existing EMIs of ${rs(e.running)}` : ''}` }] : []),
    ] },
    ...(e.nothingCounts ? [{ kind: 'text' as const, text: nothingLine(e) }] : e.noIncome ? [{ kind: 'text' as const, text: NO_INCOME_LINE }] : e.noTenure ? [{ kind: 'text' as const, text: noTenureLine(e) }] : !main && e.noRoom ? [{ kind: 'text' as const, text: noRoomLine(e) }] : []),
    ...(r ? [...foirWorking(i, e, r), ...ltvWorking(i, e)] : []),
    ...(main ? limits(i, e, main, r) : []),
    ...(main ? [{ kind: 'heading' as const, text: 'Repayment plan' }, tierTable(main, e, many)] : []),
    ...(main?.grows ? [{ kind: 'text' as const, text: `${growsWords(main.grows)}.` }] : []),
    ...(main?.retire ? [{ kind: 'text' as const, text: `At retirement, month ${main.retire.month}, the balance is ${rs(main.retire.balance)}. Repayable then: ${rs(main.retire.prepaid)}${main.retire.lump > 0 ? ` = ${rs(main.retire.fromBenefits)} from the retirement benefits + ${rs(main.retire.lump)}, the lump sum of the pension commuted` : ' from the retirement benefits'}${i.benefits ? '' : ', provided the gratuity, provident fund and leave encashment expected are sufficient to cover it'}; the EMI is then reset on the balance, ${rs(main.tiers[1].first)} per month from the pension, to month ${main.tiers[1].to}.` }] : []),
    // Lump sums (ELIG7) are rows of the table above; what they leave out is said, as on the page.
    ...bulletNotes(main, e).map((t) => ({ kind: 'text' as const, text: `${t}.` })),
    ...(main?.id === 'tiered' && one ? [{ kind: 'text' as const, text: `A single EMI over the whole tenure supports ${rs(one.largest)}. Tiered repayment supports ${rs(e.more!)} more, ${pct(e.morePct!)}, and carries ${interestWords(e.moreInterest!)} over the tenure. Total interest: ${rs(one.interest)} on a single EMI → ${rs(main.interest)} in tiers.` }] : []),
    ...(main?.id === 'emi' && tiers && e.more && !e.chosen ? [{ kind: 'heading' as const, text: `Tiered repayment: additional eligibility of ${rs(e.more)}` },
      { kind: 'text' as const, text: `Tiered repayment supports ${rs(tiers.largest)}, ${pct(e.morePct!)} more than a single EMI, over ${span(tiers.months)} in ${tiers.tiers.length} tiers. A new tier begins where ${tierWhere(tiers)}. Each tier’s EMI is the lowest surplus in its months. Total interest: ${rs(one!.interest)} on a single EMI → ${rs(tiers.interest)} in tiers, ${interestWords(e.moreInterest!)}.` },
      tierTable(tiers, e, many)] : []),
    // The tiers at a running loan’s end go on the paper only when picked (EL-13, Rahul 01-12-2026: "The tiers with running
    // emi ending dates should go in to report if user chooses it in the options"); their table is then the answer's, above.
    ...(main?.id === 'ends' && e.ends ? [{ kind: 'text' as const, text: endsLine(e)! }] : []),
    // Each way to repay (ELIG8, EL-14), as the page lists them: one table, what each gives and costs against one EMI; the
    // loan and the interest of each drawn on one scale, the answer marked; and the ways another beats on both, named.
    ...(rows.length > 1 ? [{ kind: 'heading' as const, text: 'Repayment options compared' },
      { kind: 'chart' as const, chart: inShort({ title: 'Maximum eligible loan and total interest, by repayment option', unit: '', names: ['Maximum eligible loan', 'Total interest'] as [string, string], tightName: 'selected',
        rows: rows.map((r) => ({ label: rowName(r), values: [r.way.largest, r.way.interest] as [number, number], texts: [rs(r.way.largest), rs(r.way.interest)] as [string, string], tight: r.main })) }) },
      // The ways' names and EMIs share the words' room 30 to 44, so the eight columns fit one page across even with the answer marked;
      // what each gives and costs against one EMI in two signed columns, the scale said once in their heads (INK1b).
      { kind: 'table' as const, table: { key: 0.2,
        columns: [{ label: 'Option', wrap: 30 }, { label: 'Maximum eligible loan' }, { label: 'EMI', wrap: 44 }, { label: 'Instalments' }, { label: 'Total interest' }, { label: 'Total repayment' }, ...cost.heads],
        rows: [...rows.map((r) => ({ cells: [{ text: `${rowName(r)}${r.main ? ` (selected${e.chosen ? ' by the applicant' : ''})` : ''}${r.way.grows && !r.main ? `. ${growsShort(r.way.grows)}` : ''}` }, money(r.way.largest),
          { text: emiWords(r.way) }, { text: String(r.way.instalments), figure: { value: r.way.instalments, kind: 'count', decimals: 0 } }, money(r.way.interest), money(r.repaid), ...cost.cells(r)] as Cell[] })),
          ...missingWays(i, e).map((id) => ({ cells: [{ text: WAY_NAME[id] }, { text: '' }, { text: id === 'step' || id === 'down' ? 'No surplus at that change' : 'No additional eligibility' }, ...Array.from({ length: 5 }, () => ({ text: '' }))] as Cell[] }))],
      } },
      ...(rows.length > 2 ? [{ kind: 'text' as const, text: mapLine(rows) }] : [])] : []),
    ...(e.wanted ? [{ kind: 'text' as const, text: e.wanted.fits
      ? `The loan sought, ${rs(e.wanted.amount)}, is within the ${rs(main!.largest)} ${e.limit === 'property' ? 'permitted on the property' : 'supported by the income'}${main!.id === 'tiered' ? ', repayable in tiers' : ''}.`
      : `The loan sought, ${rs(e.wanted.amount)}, requires an EMI of ${rs(e.wanted.emi)} over ${span(e.wanted.months - e.hold)}. Minimum monthly income required: ${rs(e.wanted.incomeNeeded)}. Income counted in the month with the lowest surplus: ${rs(e.wanted.income)}. ${e.wanted.more > 0 ? `Additional monthly income required: ${rs(e.wanted.more)}` : 'The requirement is met'}.${e.wanted.overCap && e.cap ? ` It also exceeds the ${rs(e.cap.amount)} permitted on the property.` : ""}` }] : []),
    ...askedPlansBlocks(i, e),
  ] };
  const owes = e.stretches.some((x) => x.running > 0);
  const income: Part = { name: 'Income', flow: true, blocks: [
    { kind: 'heading', text: 'Income counted for eligibility' },
    // ELIG10: who each applicant is, as they said it (both optional), and the rule the ticks keep.
    ...i.applicants.flatMap((a, k) => { const who = [a.name?.trim(), a.does?.trim()].filter(Boolean).join(', '); return who ? [{ kind: 'text' as const, text: `${many > 1 ? `Applicant ${k + 1}` : 'The applicant'}: ${who}.` }] : []; }),
    { kind: 'table', table: { columns: [...(many > 1 ? [{ label: 'Applicant' }] : []), { label: 'Source of income', wrap: 12 }, { label: 'As stated' }, { label: 'Monthly' }, { label: 'Counted (monthly)' }, { label: 'Basis', wrap: 40 }],
      rows: e.lines.map((l) => ({ cells: [...(many > 1 ? [{ text: String(l.who) }] : []), { text: sourced(i, l) }, { text: `${rs(l.amount)} ${PER[l.period]}`, figure: { value: l.amount, kind: 'amount' as const, decimals: 0 } },
        money(l.monthly), money(l.counted), { text: lineWhy(l, booksYear(i)) }] })) } },
    // ELIG23 point 4: a tick only adds this line; an income counts the same without it.
    ...e.lines.filter((l) => l.vouched?.length).map((l) => ({ kind: 'text' as const, small: true, text: `${many > 1 ? `Applicant ${l.who}` : 'The applicant'} states that ${sourced(i, l).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} is ${l.vouched!.join(' and ')}.` })),
    ...(e.stretches.length ? [{ kind: 'heading' as const, text: 'Surplus available for the EMI, month-wise' }, { kind: 'table' as const, table: {
      columns: [{ label: 'Months' }, { label: 'Net income' }, { label: 'Retained' }, ...(owes ? [{ label: 'Existing EMIs' }] : []), { label: 'Surplus' }, ...(many > 1 ? [{ label: 'Applicants counted', wrap: 24 }] : [])],
      rows: e.stretches.map((x) => ({ cells: [{ text: `${Math.max(x.from, e.hold + 1)} to ${x.to}` }, money(x.income), money(x.keep), ...(owes ? [money(x.running)] : []), money(x.room), ...(many > 1 ? [{ text: whose(x.who, many) }] : [])] })),
    } }] : []),
    { kind: 'heading', text: 'Basis of computation' },
    { kind: 'list', items: working(i, e, name) },
    ...tierRows(e).flatMap((w) => [{ kind: 'heading' as const, text: `${w.name}: working by tier` }, { kind: 'table' as const, table: {
      columns: [{ label: 'Tier' }, { label: 'Months' }, { label: 'Repayment capacity' }, { label: 'Loan repaid by the tier' }],
      rows: w.rows.map((x) => ({ cells: [{ text: `Tier ${x.tier}` }, { text: `${x.from} to ${x.to}` }, money(x.room), x.value === undefined ? { text: 'Not assessed' } : money(x.value)] })),
    } }]),
    ...(i.ratePct !== undefined ? [{ kind: 'text' as const, small: true, text: `Interest at ${i.ratePct}% p.a. on the reducing balance, computed monthly and rounded to the rupee; each EMI rounded up to the rupee, the last adjusted to close the loan.` }] : []),
    { kind: 'text', small: true, text: `Norms as on ${dmy(ELIG_DATA.date)}.` },
  ] };
  const answered = asked(i, e, i.today ?? today);
  const answers: Part | undefined = answered.length ? { name: 'Asked', flow: true, blocks: [
    { kind: 'heading', text: 'Particulars stated by the applicant' },
    { kind: 'table', table: { columns: [{ label: 'Section', wrap: 20 }, { label: 'Particular', wrap: 34 }, { label: 'As stated', wrap: 34 }], rows: answered.map((c) => ({ cells: c.map((text) => ({ text })) })) } },
  ] } : undefined;
  if (r && glance) return officerDoc(i, e, r, glance, { head, answers, income, ...(main && main.id !== 'emi' ? { emi: { label: 'First EMI (monthly)', value: rs(main.first) } } : {}) }, loan, today, on);
  return {
    title: `${loan} eligibility`, header: `${loan} eligibility`, ...(e.provisional ? { mark: 'Provisional' } : {}),
    footer: preparedLine(today),
    creator: SITE_NAME, parts: answers ? [head, answers, income] : [head, income],
  };
}

/** The paper with its front and its numbered chapters (DESK-ELIG, the DSCR statement's order): only what the case holds is a chapter. */
function officerDoc(i: EligInput, e: Eligibility, r: EligRead, glance: Part, own: { head: Part; answers?: Part; income: Part; emi?: { label: string; value: string } }, loan: string, today: string, on: EligCover): Doc {
  const ok = (x?: string) => (x ?? '').trim().replace(/\s+/g, ' '), name = ok(on.name) || i.applicants.map((a) => ok(a.name)).filter(Boolean).join(' and '), by = ok(on.by), title = `${loan} eligibility`, best = eligibleRead(i, r);
  const cover: Block[] = [
    { kind: 'cover', kicker: 'Loan eligibility statement', title: name || title, sub: `${name ? `${loan}, assessed` : 'Assessed'} on ${i.loan === 'lrd' ? 'the net rent' : i.loan === 'pension' ? 'the pension' : 'income'}${e.cap ? ' and the value of the property' : ''}`, lines: on.bank && ok(on.bank) ? [`Bank: ${ok(on.bank)}`] : [], facts: [],
      // Each loan with its own EMI under it, never one loan beside the other's (UX-115.1).
      figures: best ? [{ label: mostWord(r), value: rs(r.eligible), note: `${best.stepped ? 'First EMI' : 'EMI'} ${rs(best.emi)} per month` }, { label: loanWord(r), value: rs(r.loan), note: `${r.stepped ? 'First EMI' : 'EMI'} ${rs(r.emi)} per month` }] : [{ label: mostWord(r), value: rs(r.eligible) }, own.emi ?? { label: emiName(r), value: rs(r.emi) }],
      meta: [['Terms', `${span(r.instalments)} at ${rateOf(r.ratePct)} p.a.`], ...(i.loan === 'home' && i.purpose ? [['Purpose', purposeRule(i.purpose).label] as [string, string]] : []),
        ...(ok(on.address) ? [['Address', ok(on.address)] as [string, string]] : []), ...(by ? [['Prepared by', by] as [string, string]] : []), ['Prepared on', dmy(today)]],
      contents: 'Contents', notes: [] },
    { kind: 'contents', title: 'Contents', again: true },
  ];
  // The part names are the page's own (its rows are found by them); each chapter's number follows from what is printed.
  const past = (p?: Part) => (p ? p.blocks.slice(1) : []), chapters: [string, string, Block[]][] = [
    ['Eligibility', 'Eligibility computation', past(own.head)],
    ['Existing loans', 'Existing loans closed before sanction', closureBlocks(i, r)],
    ['Rate stress', 'Rise in the interest rate', stressBlocks(i, r)],
    ['Funding', 'Cost and means of finance', fundingBlocks(i, r)],
    ['Income', 'Income and basis of computation', own.income.blocks],
    ['Asked', 'Particulars stated by the applicant', past(own.answers)],
    ['Documents to submit', eligDocuments(i, e).title, papersBlocks(i, e, name)],
  ];
  const printed = chapters.filter(([, , b]) => b.length);
  return {
    title: `${title}${name ? `, ${name}` : ''}`, header: `${title}${name ? ` · ${name}` : ''}`, footer: preparedLine(today),
    workbookNote: `Each cell holds the exact figure, shown in whole rupees. ${PROOFS_NOTE}`, ...(by || name ? { author: by || name } : {}), creator: SITE_NAME, compact: true,
    parts: [{ name: 'Cover', blocks: cover }, glance, ...printed.map(([part, t, blocks], k): Part => {
      const text = `${k + 1}. ${t}`;
      return { name: part, section: text, ...(k ? { flow: true } : {}), ...(k === printed.length - 1 ? { ends: true } : {}), blocks: [{ kind: 'title', text, small: true }, ...blocks] };
    })],
  };
}

/** The paper as it goes out: no assumptions, the method its equations (D-DOC-36). */
/** The basis of computation left with one equation, once the method is cut: the line alone under its table, for a heading over a single line only closes a page. */
const oneLine = (d: Doc | undefined): Doc | undefined => d && (d.compact ? { ...d, parts: d.parts.map((p) => ({ ...p, blocks: p.blocks.flatMap((b, k): Block[] => {
  const next = p.blocks[k + 1], was = p.blocks[k - 1], alone = (x?: Block, h?: Block) => x?.kind === 'list' && x.items.length === 1 && h?.kind === 'heading';
  return alone(next, b) ? [] : alone(b, was) && b.kind === 'list' ? [{ kind: 'text', text: b.items[0] }] : [b];
}) })) } : d);
export const eligibilityDoc = issued((...a: Parameters<typeof eligibilityDocWhole>) => oneLine(briefed(eligibilityDocWhole)(...a)));
